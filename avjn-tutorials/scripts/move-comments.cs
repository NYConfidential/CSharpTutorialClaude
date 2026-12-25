#:package Microsoft.CodeAnalysis.CSharp@5.0.0

// Moves explanatory end-of-line comments onto their own line above the code they explain, at the same indent.
// Output comments, such as "// Output 1: Hello", stay at the end of their line.
// Run by scripts/format-csharp.mjs before CSharpier: dotnet run scripts/move-comments.cs -- <folder of .cs files>
// Rewrites each .cs file in the folder and prints a report of the end-of-line comments it found, one per line.
//
// An end-of-line comment is an output comment when:
//   - it starts with "Output", or
//   - its line prints something (Console.Write, Debug.WriteLine, a Print or Show call, ...) and the comment reads like
//     what it prints: a value ("// 15", "// \"an hour ago\"", "// True"), or "expect ...", "should print ...",
//     "prints ...", "prediction:", "never printed", "never reached", "skipped" and the like.
// Every other end-of-line comment explains the code, and moves up. The report flags the cases worth a second look.

using System.Text.RegularExpressions;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;
using Microsoft.CodeAnalysis.Text;

if (args.Length != 1 || !Directory.Exists(args[0]))
{
    Console.Error.WriteLine("Usage: dotnet run scripts/move-comments.cs -- <folder of .cs files>");
    return 2;
}

var options = CSharpParseOptions.Default.WithLanguageVersion(LanguageVersion.Preview);
var report = new List<Found>();

foreach (var file in Directory.GetFiles(args[0], "*.cs"))
{
    var source = File.ReadAllText(file);
    var tree = CSharpSyntaxTree.ParseText(source, options);
    var name = Path.GetFileName(file);

    // A snippet that does not parse (XML, a shell command, a fragment) is left as it is, like CSharpier does.
    if (tree.GetDiagnostics().Any(d => d.Severity == DiagnosticSeverity.Error))
    {
        continue;
    }

    var root = tree.GetRoot();
    var text = tree.GetText();
    var edits = new List<TextChange>();

    foreach (var trivia in root.DescendantTrivia(descendIntoTrivia: true))
    {
        if (!trivia.IsKind(SyntaxKind.SingleLineCommentTrivia))
        {
            continue;
        }
        var line = text.Lines.GetLineFromPosition(trivia.SpanStart);
        var lineText = line.ToString();
        var column = trivia.SpanStart - line.Start;
        var before = lineText[..column];
        var code = before.TrimEnd();
        // A comment already on a line of its own.
        if (code.Trim().Length == 0)
        {
            continue;
        }
        var comment = trivia.ToString();
        var found = new Found(name, line.LineNumber + 1, code.Trim(), comment);
        var kind = Classify(code, comment, PrintsOnLine(root, text, line));
        found.Reason = kind.Reason;

        if (kind.IsOutput && code.Trim() == "}" && line.LineNumber > 0)
        {
            // "Console.WriteLine(x);\n} // Output 2: x": CSharpier split a one-line block and left the output comment
            // on the closing brace. It goes back to the end of the line that prints, with any "// Output" lines that
            // continue it.
            var printer = text.Lines[line.LineNumber - 1];
            var printerText = printer.ToString();
            var hasComment = root.FindToken(printer.End - 1).TrailingTrivia.Any(t => t.IsKind(SyntaxKind.SingleLineCommentTrivia))
                || printerText.TrimStart().StartsWith("//");
            if (!hasComment && printerText.Trim().Length > 0 && PrintsOnLine(root, text, printer))
            {
                var printerIndent = LeadingWhitespace(printerText);
                var moved = $" {comment.TrimEnd()}";
                var next = line.LineNumber + 1;
                while (next < text.Lines.Count && Patterns.OutputLine.IsMatch(text.Lines[next].ToString()))
                {
                    var more = text.Lines[next];
                    moved += $"\n{printerIndent}{more.ToString().Trim()}";
                    edits.Add(new TextChange(more.SpanIncludingLineBreak, ""));
                    next++;
                }
                var braceCodeEnd = line.Start + code.Length;
                edits.Add(new TextChange(new TextSpan(braceCodeEnd, trivia.Span.End - braceCodeEnd), ""));
                edits.Add(new TextChange(new TextSpan(printer.End, 0), moved));
                found.Action = "moved";
                found.Reason = "an output comment on a closing brace goes back to the line that prints";
                report.Add(found);
                continue;
            }
        }

        if (kind.IsOutput)
        {
            found.Action = "kept";
            report.Add(found);
            continue;
        }

        if (Patterns.ClosesCall.IsMatch(code))
        {
            // "}, // one subtotal per worker" or "); // combine once per worker": the comment is about an argument or
            // the whole call, which started lines above. Where it should go takes a person, so it stays for now.
            found.Action = "left";
            found.Reason = "the line closes a call or an initializer: move this comment by hand";
            report.Add(found);
            continue;
        }

        // "} // Dispose runs here" becomes the block's last line, which CSharpier indents with the block.
        var indent = before[..(before.Length - before.TrimStart().Length)];
        var first = line.Start + indent.Length;
        if (!StartsWithToken(root, first))
        {
            // The line starts inside a string or a comment that began on an earlier line: putting the comment above it
            // would change that string, so it stays where it is.
            found.Action = "left";
            found.Reason = "the line continues a string or comment from the line above";
            report.Add(found);
            continue;
        }

        var codeEnd = line.Start + code.Length;
        edits.Add(new TextChange(new TextSpan(codeEnd, trivia.Span.End - codeEnd), ""));
        var above = AboveLine(root, text, line, first);
        var aboveIndent = above == line ? indent : LeadingWhitespace(above.ToString());
        edits.Add(new TextChange(new TextSpan(above.Start, 0), $"{aboveIndent}{comment.TrimEnd()}\n"));
        found.Action = "moved";
        report.Add(found);
    }

    if (edits.Count > 0)
    {
        File.WriteAllText(file, text.WithChanges(edits).ToString());
    }
}

foreach (var found in report)
{
    // One line per comment, tab-separated: "comment", action, file, line, reason, code, comment. None holds a tab.
    // The first field tells these lines apart from anything dotnet run prints while it builds this file.
    Console.WriteLine(
        string.Join('\t', "comment", found.Action, found.File, found.Line, found.Reason ?? "", found.Code, found.Comment));
}
return 0;

// The line the comment goes above: its own; for a constructor initializer, a base list or a where clause on a line of
// its own, the line where the declaration starts; and for the second or later variable of a declaration CSharpier
// split over lines ("int lo = 0,\n    hi = values.Length; // ..."), the line where that declaration starts.
static TextLine AboveLine(SyntaxNode root, SourceText text, TextLine line, int first)
{
    var parent = root.FindToken(first).Parent;

    // ": this(0, 0, 0) { } // black" or "where T : struct // ...": the comment is about the whole declaration.
    if (parent?.AncestorsAndSelf().FirstOrDefault(node =>
            node is ConstructorInitializerSyntax or TypeParameterConstraintClauseSyntax or BaseListSyntax) is { } header)
    {
        return text.Lines.GetLineFromPosition(header.Parent!.SpanStart);
    }

    var declarator = parent?.AncestorsAndSelf().OfType<VariableDeclaratorSyntax>().FirstOrDefault();
    if (declarator?.Parent is VariableDeclarationSyntax declaration && declaration.Variables[0] != declarator)
    {
        var start = declaration.Parent ?? declaration;
        return text.Lines.GetLineFromPosition(start.SpanStart);
    }
    return line;
}

static string LeadingWhitespace(string line) => line[..(line.Length - line.TrimStart().Length)];

// Whether a token or a directive such as #pragma, not the middle of a multi-line string or comment, starts here.
static bool StartsWithToken(SyntaxNode root, int position)
{
    var trivia = root.FindTrivia(position);
    if (trivia.IsDirective && trivia.SpanStart == position)
    {
        return true;
    }
    var token = root.FindToken(position);
    if (token.SpanStart != position)
    {
        return false;
    }
    return !token.Parent!.AncestorsAndSelf().Any(node =>
        node is InterpolatedStringExpressionSyntax && node.SpanStart < position);
}

// Whether the line calls Console.Write, Console.WriteLine, Debug.WriteLine, Print, Show and the like: a call, not
// the declaration of such a method.
static bool PrintsOnLine(SyntaxNode root, SourceText text, TextLine line) =>
    root.DescendantNodes(line.Span)
        .OfType<InvocationExpressionSyntax>()
        .Any(call =>
            text.Lines.GetLineFromPosition(call.ArgumentList.SpanStart).LineNumber == line.LineNumber &&
            Patterns.PrintName.IsMatch(call.Expression switch
            {
                MemberAccessExpressionSyntax member => member.Name.Identifier.Text,
                SimpleNameSyntax simple => simple.Identifier.Text,
                _ => "",
            }));

static Kind Classify(string code, string comment, bool prints)
{
    var body = comment.TrimStart('/').Trim();
    if (Patterns.Output.IsMatch(body))
    {
        return new Kind(true, null);
    }
    var looksLikeOutput = Patterns.Value.IsMatch(body) || Patterns.OutputPhrase.IsMatch(body);
    if (prints && looksLikeOutput)
    {
        return new Kind(true, "reads like what the line prints");
    }
    if (prints)
    {
        return new Kind(false, "the line prints, but the comment explains it");
    }
    if (looksLikeOutput)
    {
        return new Kind(false, "reads like a value or a result, but the line prints nothing");
    }
    if (code.Trim() == "}")
    {
        return new Kind(false, "the line only closes a block: the comment becomes the block's last line");
    }
    return new Kind(false, null);
}

record Kind(bool IsOutput, string? Reason);

class Found(string file, int line, string code, string comment)
{
    public string File { get; } = file;
    public int Line { get; } = line;
    public string Code { get; } = code;
    public string Comment { get; } = comment;
    public string Action { get; set; } = "";
    public string? Reason { get; set; }
}

static class Patterns
{
    public static readonly Regex Output = new(@"^Output\b", RegexOptions.IgnoreCase);

    // A line that holds only an output comment, or the "// ...and 2 more lines" that stands for several.
    public static readonly Regex OutputLine = new(@"^\s*//\s*(Output\b|\.\.\.)", RegexOptions.IgnoreCase);

    // The name of a method that prints: Write, WriteLine, WriteAsync, Print, PrintAll, Show, ShowTotal, Dump, ...
    public static readonly Regex PrintName = new(@"^(Write(Line)?(Async)?|Print\w*|Show\w*|Dump)$");

    // A value: a number ("15", "-1", "3.5") but not a numbered step ("1. read"), a string or char, or a literal.
    public static readonly Regex Value = new(
        @"^(-?\d+([_,.]\d+)*(?!\.)(\s|$|[;(:,])|[""'$]|(true|false|null|True|False|NaN|Infinity)\b|\[|\{)");

    public static readonly Regex OutputPhrase = new(
        @"^(expect(ed|s)?\b|should (print|show|write|be)\b|prints?\b|printed\b|shows?\b|writes?\b|prediction\b|" +
        @"never (printed|reached|happens|runs|shown|written)\b|not (printed|reached|shown)\b|skipped\b|no output\b|" +
        @"nothing (printed|is printed)\b|->|=>)",
        RegexOptions.IgnoreCase);

    // A line that only closes a call, an argument or an initializer, such as "}," "});" ");" "];" or "};".
    public static readonly Regex ClosesCall = new(@"^\s*[}\])][\s}\])]*[;,]?$(?<!^\s*}$)");
}
