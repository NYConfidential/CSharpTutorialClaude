// Brings the content tables of the database up to date with the tutorials' JSON files. It only reads the files.
//
// Run from the repository's root folder:
//     dotnet run database/sync/Sync.cs
//     dotnet run database/sync/Sync.cs -- "localhost"          (another server)
//     dotnet run database/sync/Sync.cs -- --check              (only tests the files; no database)
//
// It first lists what would change, and writes only when you type "yes". Only modules whose content differs are
// written, all or nothing, and each gets the next ContentVersion. The reader tables are never touched.

#:package Microsoft.Data.SqlClient@7.1.2
#:package Azure.Identity@1.21.0
#:property PublishAot=false

using System.Data;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Azure.Core;
using Azure.Identity;
using Microsoft.Data.SqlClient;

/// <summary>A column of a content table, as its .sql file declares it.</summary>
record Column(string Name, string Type, int? Length, bool Nullable, bool CaseSensitive);

/// <summary>A link from some columns of one table to the key of another.</summary>
record Link(string[] Columns, string Table, string[] Targets);

/// <summary>A content table, read from database/content, so the check needs no database.</summary>
class Design
{
    /// <summary>Filled by the database itself, never from the files.</summary>
    public static readonly string[] DatabaseOnly = ["ContentVersion", "ChangedAt"];

    public List<Column> Columns { get; } = [];
    public string[] Key { get; private set; } = [];
    public List<Link> Links { get; } = [];
    public Dictionary<string, string[]> Allowed { get; } = [];

    public static Design Load(string table)
    {
        string sql = File.ReadAllText(Path.Combine("database", "content", $"{table}.sql"));
        int open = sql.IndexOf('(', sql.IndexOf("CREATE TABLE", StringComparison.Ordinal));
        string body = sql[(open + 1)..sql.IndexOf("\n);", open, StringComparison.Ordinal)];
        var design = new Design();

        foreach (string line in body.Split('\n').Select(l => l.Trim()))
        {
            if (line.Length == 0 || line.StartsWith("--"))
            {
                continue;
            }

            if (line.StartsWith("CONSTRAINT"))
            {
                design.ReadConstraint(line);
                continue;
            }

            Match column = Regex.Match(line, @"^(\w+)\s+(varchar|nvarchar|int|tinyint|bit|date|datetime2)\b(\((\w+)[^)]*\))?(.*)$");

            if (!column.Success)
            {
                throw new InvalidDataException($"{table}.sql has a line this script can't read: {line}");
            }

            string name = column.Groups[1].Value;

            if (!DatabaseOnly.Contains(name))
            {
                design.Columns.Add(new Column(
                    name,
                    column.Groups[2].Value,
                    int.TryParse(column.Groups[4].Value, out int length) && column.Groups[2].Value.EndsWith("char") ? length : null,
                    !column.Groups[5].Value.Contains("NOT NULL"),
                    column.Groups[5].Value.Contains("_CS_")));
            }
        }

        return design;
    }

    void ReadConstraint(string line)
    {
        static string[] Names(Group list) => [.. list.Value.Split(',').Select(n => n.Trim(' ', '\''))];

        if (Regex.Match(line, @"PRIMARY KEY \(([^)]*)\)") is { Success: true } key)
        {
            Key = Names(key.Groups[1]);
        }
        else if (Regex.Match(line, @"FOREIGN KEY \(([^)]*)\) REFERENCES \[content\]\.\[(\w+)\] \(([^)]*)\)") is { Success: true } link)
        {
            Links.Add(new Link(Names(link.Groups[1]), link.Groups[2].Value, Names(link.Groups[3])));
        }
        else if (Regex.Match(line, @"CHECK \((\w+) IN \(([^)]*)\)\)") is { Success: true } check)
        {
            Allowed[check.Groups[1].Value] = Names(check.Groups[2]);
        }
    }

    public DataTable NewTable(string name)
    {
        var table = new DataTable(name);

        foreach (Column column in Columns)
        {
            table.Columns.Add(column.Name, column.Type switch
            {
                "int" => typeof(int),
                "tinyint" => typeof(byte),
                "bit" => typeof(bool),
                "date" or "datetime2" => typeof(DateTime),
                _ => typeof(string),
            });
        }

        return table;
    }
}

/// <summary>The rows of every content table, from the files or from the database.</summary>
class Rows
{
    /// <summary>Every content table, each one after the tables it points to.</summary>
    public static readonly string[] Tables =
    [
        "Tutorial", "Node", "Module", "Subsection", "CodeExample", "Pitfall", "ExerciseHint",
        "TypeDefinition", "SubsectionType", "Source", "SourceUse", "Quiz", "QuizQuestion", "QuizOption",
        "InterviewQuestion", "KeyPoint", "FollowUp", "QuizQuestionLink", "InterviewQuestionLink",
    ];

    public static readonly Dictionary<string, Design> Designs = [];

    readonly Dictionary<string, DataTable> data = Tables.ToDictionary(t => t, t => Designs[t].NewTable(t));

    /// <summary>The columns the script has given a value or a NULL.</summary>
    readonly HashSet<string> filled = [];

    public DataTable this[string name] => data[name];

    public void Add(string table, params (string Column, object? Value)[] values)
    {
        DataRow row = data[table].NewRow();

        foreach (var (column, value) in values)
        {
            if (!data[table].Columns.Contains(column))
            {
                throw new InvalidDataException($"The files fill {table}.{column}, but {table}.sql has no such column.");
            }

            row[column] = value ?? DBNull.Value;
            filled.Add($"{table}.{column}");
        }

        data[table].Rows.Add(row);
    }

    /// <summary>The columns of the design that nothing in the files fills.</summary>
    public IEnumerable<string> Unfilled() =>
        from table in Tables
        from column in Designs[table].Columns
        where !filled.Contains($"{table}.{column.Name}")
        select $"Column {table}.{column.Name} has no matching field in the JSON files.";

    /// <summary>A row's key, matched the way the database matches it.</summary>
    public static string KeyOf(DataRow row, Design design, IEnumerable<string> columns) =>
        JsonSerializer.Serialize(columns.Select(name =>
            row[name] is string text && !design.Columns.Single(c => c.Name == name).CaseSensitive
                ? text.ToLowerInvariant()
                : row[name]));

    /// <summary>Everything the database would refuse, found before it is asked.</summary>
    public IEnumerable<string> Problems()
    {
        foreach (string name in Tables)
        {
            Design design = Designs[name];
            var keys = new HashSet<string>();

            foreach (DataRow row in data[name].Rows)
            {
                string at = $"{name} {string.Join(" ", design.Key.Select(k => row[k]))}";

                if (!keys.Add(KeyOf(row, design, design.Key)))
                {
                    yield return $"{at} is there twice.";
                }

                foreach (Column column in design.Columns)
                {
                    object value = row[column.Name];

                    if (value is DBNull && !column.Nullable)
                    {
                        yield return $"{at}: {column.Name} is missing.";
                    }
                    else if (value is string text)
                    {
                        if (text.Length > column.Length)
                        {
                            yield return $"{at}: {column.Name} is {text.Length} characters; the column holds {column.Length}.";
                        }

                        if (column.Type == "varchar" && !Ascii.IsValid(text))
                        {
                            yield return $"{at}: {column.Name} has a character that a varchar column can't keep.";
                        }

                        if (design.Allowed.TryGetValue(column.Name, out string[]? allowed) && !allowed.Contains(text))
                        {
                            yield return $"{at}: {column.Name} can't be \"{text}\".";
                        }
                    }
                }
            }
        }

        foreach (string name in Tables)
        {
            foreach (Link link in Designs[name].Links)
            {
                Design target = Designs[link.Table];
                var keys = data[link.Table].Rows.Cast<DataRow>().Select(r => KeyOf(r, target, link.Targets)).ToHashSet();

                foreach (DataRow row in data[name].Rows)
                {
                    if (link.Columns.All(c => row[c] is not DBNull) && !keys.Contains(KeyOf(row, Designs[name], link.Columns)))
                    {
                        yield return $"{name}: {string.Join(" ", link.Columns.Select(c => row[c]))} is not in {link.Table}.";
                    }
                }
            }
        }
    }
}

/// <summary>Reads one tutorial's folder into the rows.</summary>
class TutorialReader(Rows rows, string folder, string key, Dictionary<(string, string, string), int> sources)
{
    static readonly string[] LevelNames = ["module", "lesson", "topic", "section", "subsection"];

    /// <summary>The files that were read, to notice one that nothing points to.</summary>
    readonly HashSet<string> used = [];

    public void Read(JsonElement tutorial, int order)
    {
        JsonElement curriculum = Program.Load(folder, "curriculum.json");
        JsonElement prompts = tutorial.GetProperty("prompts");

        Only(tutorial, "tutorials.json", "id", "title", "description", "codeLanguage", "prompts", "topicPractice");
        Only(prompts, "tutorials.json prompts", "audience", "subject", "stack", "costs");
        Only(curriculum, "curriculum.json", "version", "title", "modules");

        rows.Add("Tutorial",
            ("TutorialKey", key),
            ("SortOrder", order),
            ("Title", Text(tutorial, "title")),
            ("Description", Text(tutorial, "description")),
            ("CodeLanguage", Text(tutorial, "codeLanguage")),
            ("TopicPractice", Flag(tutorial, "topicPractice") ?? false),
            ("CurriculumVersion", curriculum.GetProperty("version").GetInt32()),
            ("CurriculumTitle", Text(curriculum, "title")),
            ("PromptAudience", Text(prompts, "audience")),
            ("PromptSubject", Text(prompts, "subject")),
            ("PromptStack", Text(prompts, "stack")),
            ("PromptCosts", Text(prompts, "costs")));

        ReadTypes();

        // Every module's places go in first, because a question can point to any of them.
        var modules = curriculum.GetProperty("modules").EnumerateArray().ToList();

        for (int i = 0; i < modules.Count; i++)
        {
            ReadModule(modules[i], i + 1);
        }

        foreach (JsonElement module in modules)
        {
            ReadQuizzes(module);
            ReadInterview(module);
        }

        // A file nothing points to would be left out of the database without a word.
        foreach (string file in Directory.GetFiles(folder, "*", SearchOption.AllDirectories))
        {
            string name = Path.GetRelativePath(folder, file).Replace('\\', '/');

            if (!used.Contains(name))
            {
                Program.Errors.Add($"{key}/{name}: nothing points to this file.");
            }
        }
    }

    void ReadTypes()
    {
        used.Add("curriculum.json");
        var code = Definitions("types.json");
        var description = Definitions("descriptions.json");
        var keys = new HashSet<string>(code.Keys.Concat(description.Keys), StringComparer.Ordinal);

        // A type the compiler generates has its code on the subsection, and may have no entry in either file.
        foreach (var file in Directory.GetFiles(Path.Combine(folder, "lessons"), "*.json"))
        {
            CollectTypeKeys(Program.Load(file), keys);
        }

        foreach (string type in keys)
        {
            rows.Add("TypeDefinition",
                ("TutorialKey", key),
                ("TypeKey", type),
                ("Code", code.GetValueOrDefault(type)),
                ("Description", description.GetValueOrDefault(type)));
        }
    }

    Dictionary<string, string> Definitions(string file) =>
        File.Exists(Path.Combine(folder, file))
            ? Load(file).EnumerateObject().ToDictionary(p => p.Name, p => p.Value.GetString()!)
            : [];

    JsonElement Load(string file)
    {
        used.Add(file);
        return Program.Load(folder, file);
    }

    /// <summary>Reports a field that has no column, so that nothing is dropped without a word.</summary>
    void Only(JsonElement element, string where, params string[] fields)
    {
        foreach (JsonProperty property in element.EnumerateObject())
        {
            if (!fields.Contains(property.Name))
            {
                Program.Errors.Add($"{key}, {where}: the field \"{property.Name}\" has no matching column.");
            }
        }
    }

    /// <summary>For a field that repeats what is stored elsewhere: the two must agree.</summary>
    void Same(JsonElement element, string name, string? expected, string where)
    {
        if (element.TryGetProperty(name, out JsonElement value) && value.ToString() != (expected ?? ""))
        {
            Program.Errors.Add($"{key}, {where}: \"{name}\" is \"{value}\" but should be \"{expected}\".");
        }
    }

    /// <summary>curriculum.json repeats each module's lessons and topics; the database takes them from the module's file.</summary>
    void CompareOutline(JsonElement outline, JsonElement content, string[] lists, string where)
    {
        var listed = Items(outline, lists[0]).ToList();
        var written = Items(content, "children").ToList();

        if (listed.Count != written.Count)
        {
            Program.Errors.Add($"{key}, {where}: curriculum.json lists {listed.Count} {lists[0]}, the module's file has {written.Count}.");
            return;
        }

        for (int i = 0; i < listed.Count; i++)
        {
            string at = $"curriculum.json {Text(listed[i], "id")}";
            Only(listed[i], at, ["id", "order", "title", .. lists.Skip(1).Take(1)]);
            Same(listed[i], "id", Text(written[i], "id"), at);
            Same(listed[i], "title", Text(written[i], "title"), at);
            Same(listed[i], "order", $"{i + 1}", at);

            if (lists.Length > 1)
            {
                CompareOutline(listed[i], written[i], lists[1..], at);
            }
        }
    }

    static void CollectTypeKeys(JsonElement node, HashSet<string> keys)
    {
        foreach (JsonElement declaration in Items(node, "declarations"))
        {
            keys.Add(TypeKey(declaration));
        }

        foreach (JsonElement child in Items(node, "children"))
        {
            CollectTypeKeys(child, keys);
        }
    }

    static string TypeKey(JsonElement declaration) =>
        Optional(declaration, "namespace") is string space
            ? $"{space}.{Text(declaration, "type")}"
            : Text(declaration, "type");

    void ReadModule(JsonElement module, int order)
    {
        string id = Text(module, "id");
        string contentFile = Optional(module, "contentFile")
            ?? throw new InvalidDataException($"{key} module {id} has no content file.");

        Only(module, id, "id", "order", "title", "contentFile", "checked", "topicPractice", "quizFile", "interviewFile", "lessons");
        Same(module, "order", $"{order}", id);
        AddNode(id, null, 1, order, Text(module, "title"), null);

        rows.Add("Module",
            ("TutorialKey", key),
            ("NodeId", id),
            ("ContentFile", contentFile),
            ("QuizFile", Optional(module, "quizFile")),
            ("InterviewFile", Optional(module, "interviewFile")),
            ("TopicPractice", Flag(module, "topicPractice") ?? false),
            ("OutlineOnly", Flag(module, "outlineOnly") ?? false),
            ("CheckedOn", Optional(module, "checked") is string day ? DateTime.Parse(day) : null));

        JsonElement content = Load(contentFile);
        Only(content, contentFile, "id", "level", "title", "parentId", "children");
        Same(content, "id", id, contentFile);
        Same(content, "level", LevelNames[0], contentFile);
        Same(content, "title", Text(module, "title"), contentFile);
        Same(content, "parentId", null, contentFile);
        CompareOutline(module, content, ["lessons", "topics"], id);
        ReadChildren(content, 2);
    }

    void AddNode(string id, string? parent, int level, int order, string title, string? goal) =>
        rows.Add("Node",
            ("TutorialKey", key),
            ("NodeId", id),
            ("ParentNodeId", parent),
            ("Level", (byte)level),
            ("SortOrder", order),
            ("Title", title),
            ("Goal", goal));

    void ReadChildren(JsonElement parent, int level)
    {
        int order = 0;

        foreach (JsonElement node in Items(parent, "children"))
        {
            string id = Text(node, "id");

            // A subsection has its content; the levels above it have children.
            Only(node, id, level == 5
                ? ["id", "level", "title", "parentId", "explanation", "declarations", "codeExamples", "pitfalls", "exercise", "quiz", "sources", "basic"]
                : ["id", "level", "title", "goal", "parentId", "children"]);
            Same(node, "level", LevelNames[level - 1], id);
            Same(node, "parentId", Text(parent, "id"), id);

            AddNode(Text(node, "id"), Text(parent, "id"), level, ++order, Text(node, "title"), Optional(node, "goal"));

            if (level == 5)
            {
                ReadSubsection(node);
            }
            else
            {
                ReadChildren(node, level + 1);
            }
        }
    }

    void ReadSubsection(JsonElement node)
    {
        string id = Text(node, "id");
        JsonElement exercise = node.GetProperty("exercise");
        Only(exercise, $"{id} exercise", "prompt", "starterCode", "hints");

        rows.Add("Subsection",
            ("TutorialKey", key),
            ("NodeId", id),
            ("Explanation", Text(node, "explanation")),
            ("IsBasic", Flag(node, "basic") ?? false),
            ("ExercisePrompt", Text(exercise, "prompt")),
            ("StarterCode", Text(exercise, "starterCode")));

        AddTexts("Pitfall", "NodeId", id, Items(node, "pitfalls"));
        AddTexts("ExerciseHint", "NodeId", id, Items(exercise, "hints"));
        AddSources(id, "lesson", node);

        int position = 0;

        foreach (JsonElement example in Items(node, "codeExamples"))
        {
            Only(example, $"{id} code example", "title", "language", "code", "expectedOutput", "runnable");
            rows.Add("CodeExample",
                ("TutorialKey", key),
                ("NodeId", id),
                ("Position", ++position),
                ("Title", Text(example, "title")),
                ("Language", Text(example, "language")),
                ("Code", Text(example, "code")),
                ("ExpectedOutput", Optional(example, "expectedOutput")),
                ("IsRunnable", Flag(example, "runnable")));
        }

        position = 0;

        foreach (JsonElement declaration in Items(node, "declarations"))
        {
            Only(declaration, $"{id} declaration", "type", "namespace", "language", "code");
            rows.Add("SubsectionType",
                ("TutorialKey", key),
                ("NodeId", id),
                ("Position", ++position),
                ("TypeKey", TypeKey(declaration)),
                ("TypeName", Text(declaration, "type")),
                ("Namespace", Optional(declaration, "namespace")),
                ("Language", Text(declaration, "language")),
                ("Code", Optional(declaration, "code")));
        }

        // The subsection's own quick questions.
        position = 0;

        foreach (JsonElement question in Items(node, "quiz"))
        {
            string questionId = Text(question, "id");
            int answer = question.GetProperty("answerIndex").GetInt32();
            Only(question, questionId, "id", "question", "options", "answerIndex", "explanation");

            rows.Add("QuizQuestion",
                ("TutorialKey", key),
                ("QuestionId", questionId),
                ("SubsectionNodeId", id),
                ("Position", ++position),
                ("Kind", "single"),
                ("Prompt", Text(question, "question")),
                ("Explanation", Optional(question, "explanation")));

            AddOptions(questionId, question, [answer]);
        }
    }

    void ReadQuizzes(JsonElement module)
    {
        if (Optional(module, "quizFile") is not string file)
        {
            return;
        }

        string moduleId = Text(module, "id");
        JsonElement data = Load(file);
        Only(data, file, "moduleId", "quizzes", "sources");
        Same(data, "moduleId", moduleId, file);
        AddSources(moduleId, "quizzes", data);
        int quizPosition = 0;

        foreach (JsonElement quiz in Items(data, "quizzes"))
        {
            string quizId = Text(quiz, "id");
            Only(quiz, quizId, "id", "title", "description", "topicId", "questions");

            rows.Add("Quiz",
                ("TutorialKey", key),
                ("QuizId", quizId),
                ("ModuleNodeId", moduleId),
                ("TopicNodeId", Optional(quiz, "topicId")),
                ("Position", ++quizPosition),
                ("Title", Text(quiz, "title")),
                ("Description", Text(quiz, "description")));

            int position = 0;

            foreach (JsonElement question in Items(quiz, "questions"))
            {
                string questionId = Text(question, "id");
                Only(question, questionId, "id", "kind", "prompt", "options", "correct", "explanation", "relatedIds", "code", "language");

                rows.Add("QuizQuestion",
                    ("TutorialKey", key),
                    ("QuestionId", questionId),
                    ("QuizId", quizId),
                    ("Position", ++position),
                    ("Kind", Text(question, "kind")),
                    ("Prompt", Text(question, "prompt")),
                    ("Code", Optional(question, "code")),
                    ("Language", Optional(question, "language")),
                    ("Explanation", Text(question, "explanation")));

                AddOptions(questionId, question, [.. Items(question, "correct").Select(c => c.GetInt32())]);
                AddLinks("QuizQuestionLink", questionId, question);
            }
        }
    }

    void ReadInterview(JsonElement module)
    {
        if (Optional(module, "interviewFile") is not string file)
        {
            return;
        }

        string moduleId = Text(module, "id");
        JsonElement data = Load(file);
        Only(data, file, "moduleId", "questions", "sources");
        Same(data, "moduleId", moduleId, file);
        AddSources(moduleId, "interview", data);
        int position = 0;

        foreach (JsonElement question in Items(data, "questions"))
        {
            string questionId = Text(question, "id");
            JsonElement? code = question.TryGetProperty("code", out JsonElement found) ? found : null;
            Only(question, questionId, "id", "topicId", "question", "answer", "keyPoints", "followUps", "relatedIds", "code");

            if (code is { } example)
            {
                Only(example, $"{questionId} code", "title", "language", "code", "expectedOutput", "runnable");
            }

            rows.Add("InterviewQuestion",
                ("TutorialKey", key),
                ("QuestionId", questionId),
                ("ModuleNodeId", moduleId),
                ("TopicNodeId", Optional(question, "topicId")),
                ("Position", ++position),
                ("Question", Text(question, "question")),
                ("Answer", Text(question, "answer")),
                ("CodeTitle", code is { } a ? Text(a, "title") : null),
                ("CodeLanguage", code is { } b ? Text(b, "language") : null),
                ("Code", code is { } c ? Text(c, "code") : null),
                ("ExpectedOutput", code is { } d ? Optional(d, "expectedOutput") : null),
                ("IsRunnable", code is { } e ? Flag(e, "runnable") : null));

            AddTexts("KeyPoint", "QuestionId", questionId, Items(question, "keyPoints"));
            AddLinks("InterviewQuestionLink", questionId, question);

            int followUp = 0;

            foreach (JsonElement item in Items(question, "followUps"))
            {
                Only(item, $"{questionId} follow-up", "question", "answer");
                rows.Add("FollowUp",
                    ("TutorialKey", key),
                    ("QuestionId", questionId),
                    ("Position", ++followUp),
                    ("Question", Text(item, "question")),
                    ("Answer", Text(item, "answer")));
            }
        }
    }

    void AddTexts(string table, string ownerColumn, string owner, IEnumerable<JsonElement> texts)
    {
        int position = 0;

        foreach (JsonElement text in texts)
        {
            rows.Add(table,
                ("TutorialKey", key),
                (ownerColumn, owner),
                ("Position", ++position),
                ("Text", text.GetString()));
        }
    }

    void AddOptions(string questionId, JsonElement question, int[] correct)
    {
        int index = 0;

        foreach (JsonElement option in Items(question, "options"))
        {
            rows.Add("QuizOption",
                ("TutorialKey", key),
                ("QuestionId", questionId),
                ("Position", index + 1),
                ("Text", option.GetString()),
                ("IsCorrect", correct.Contains(index)));

            index++;
        }
    }

    void AddLinks(string table, string questionId, JsonElement question)
    {
        int position = 0;

        foreach (JsonElement node in Items(question, "relatedIds"))
        {
            rows.Add(table,
                ("TutorialKey", key),
                ("QuestionId", questionId),
                ("Position", ++position),
                ("NodeId", node.GetString()));
        }
    }

    /// <summary>A page cited many times is stored once in Source; SourceUse says where it is cited.</summary>
    void AddSources(string nodeId, string usedIn, JsonElement owner)
    {
        int position = 0;

        foreach (JsonElement source in Items(owner, "sources"))
        {
            Only(source, $"{nodeId} source", "url", "name", "license");
            var cited = (Text(source, "url"), Text(source, "name"), Text(source, "license"));

            if (!sources.TryGetValue(cited, out int sourceId))
            {
                sources[cited] = sourceId = sources.Count + 1;

                rows.Add("Source",
                    ("SourceId", sourceId),
                    ("Url", cited.Item1),
                    ("Name", cited.Item2),
                    ("License", cited.Item3));
            }

            rows.Add("SourceUse",
                ("TutorialKey", key),
                ("NodeId", nodeId),
                ("UsedIn", usedIn),
                ("Position", ++position),
                ("SourceId", sourceId));
        }
    }

    static string Text(JsonElement element, string name) =>
        element.TryGetProperty(name, out JsonElement value) && value.GetString() is string text
            ? text
            : throw new InvalidDataException($"The field \"{name}\" is missing in: {element.GetRawText()[..Math.Min(150, element.GetRawText().Length)]}");

    static string? Optional(JsonElement element, string name) =>
        element.TryGetProperty(name, out JsonElement value) ? value.GetString() : null;

    static bool? Flag(JsonElement element, string name) =>
        element.TryGetProperty(name, out JsonElement value) ? value.GetBoolean() : null;

    /// <summary>The items of a list, or none when the file has no such list.</summary>
    static IEnumerable<JsonElement> Items(JsonElement element, string name) =>
        element.TryGetProperty(name, out JsonElement list) ? list.EnumerateArray() : [];
}

/// <summary>What differs in one module, or in a tutorial's own details (Module is null).</summary>
record Change(string Tutorial, string? Module, string Kind, List<string> Details);

/// <summary>Compares the rows of the files with the rows of the database, and writes the difference.</summary>
class Comparison
{
    readonly Rows files;
    readonly Rows database;
    readonly Dictionary<string, List<DataRow>> inserts = [];
    readonly Dictionary<string, List<(DataRow Old, DataRow New)>> updates = [];
    readonly Dictionary<string, List<DataRow>> deletes = [];

    public List<Change> Changes { get; } = [];

    public Comparison(Rows files, Rows database)
    {
        this.files = files;
        this.database = database;
        KeepSourceIds();

        foreach (string table in Rows.Tables)
        {
            Design design = Rows.Designs[table];
            var old = database[table].Rows.Cast<DataRow>().ToDictionary(r => Rows.KeyOf(r, design, design.Key));
            inserts[table] = [];
            updates[table] = [];

            foreach (DataRow row in files[table].Rows)
            {
                if (!old.Remove(Rows.KeyOf(row, design, design.Key), out DataRow? match))
                {
                    inserts[table].Add(row);
                }
                else if (Line(row) != Line(match))
                {
                    updates[table].Add((match, row));
                }
            }

            deletes[table] = [.. old.Values];
        }

        FindChanges();
    }

    static string Line(DataRow row) => JsonSerializer.Serialize(row.ItemArray);

    /// <summary>SourceId is only a number, so a page the database already has keeps the number it has there.</summary>
    void KeepSourceIds()
    {
        static (string, string, string) Cited(DataRow r) =>
            ((string)r["Url"], (string)r["Name"], ((string)r["License"]).ToLowerInvariant());

        var known = database["Source"].Rows.Cast<DataRow>().ToDictionary(Cited, r => (int)r["SourceId"]);
        int last = known.Count == 0 ? 0 : known.Values.Max();
        var numbers = new Dictionary<int, int>();

        foreach (DataRow row in files["Source"].Rows)
        {
            int number = known.TryGetValue(Cited(row), out int found) ? found : ++last;
            numbers[(int)row["SourceId"]] = number;
            row["SourceId"] = number;
        }

        foreach (DataRow row in files["SourceUse"].Rows)
        {
            row["SourceId"] = numbers[(int)row["SourceId"]];
        }
    }

    /// <summary>
    /// A SHA-256 of each module's content, and of each tutorial's own details (the key with a null module).
    /// The value also keeps how many rows of each table went into it.
    /// </summary>
    static Dictionary<(string, string?), (string Hash, Dictionary<string, HashSet<string>> Lines)> Hashes(Rows rows)
    {
        static string Id(DataRow row, string column) => $"{row["TutorialKey"]}/{row[column]}";

        var parents = rows["Node"].Rows.Cast<DataRow>().ToDictionary(r => Id(r, "NodeId"), r => r["ParentNodeId"] as string);
        var sources = rows["Source"].Rows.Cast<DataRow>().ToDictionary(r => (int)r["SourceId"], r => $"{r["Url"]} {r["Name"]} {r["License"]}");

        string ModuleOf(string tutorial, string node)
        {
            while (parents.GetValueOrDefault($"{tutorial}/{node}") is string parent)
            {
                node = parent;
            }

            return node;
        }

        var quizzes = rows["Quiz"].Rows.Cast<DataRow>().ToDictionary(r => Id(r, "QuizId"), r => (string)r["ModuleNodeId"]);

        var quizQuestions = rows["QuizQuestion"].Rows.Cast<DataRow>().ToDictionary(
            r => Id(r, "QuestionId"),
            r => r["QuizId"] is string quiz
                ? quizzes[$"{r["TutorialKey"]}/{quiz}"]
                : ModuleOf((string)r["TutorialKey"], (string)r["SubsectionNodeId"]));

        var interviews = rows["InterviewQuestion"].Rows.Cast<DataRow>()
            .ToDictionary(r => Id(r, "QuestionId"), r => (string)r["ModuleNodeId"]);

        var lines = new Dictionary<(string, string?), Dictionary<string, HashSet<string>>>();

        foreach (string table in Rows.Tables.Where(t => t != "Source"))
        {
            foreach (DataRow row in rows[table].Rows)
            {
                string tutorial = (string)row["TutorialKey"];

                string? module = table switch
                {
                    "Tutorial" or "TypeDefinition" => null,
                    "Quiz" or "InterviewQuestion" => (string)row["ModuleNodeId"],
                    "QuizQuestion" or "QuizOption" or "QuizQuestionLink" => quizQuestions[Id(row, "QuestionId")],
                    "KeyPoint" or "FollowUp" or "InterviewQuestionLink" => interviews[Id(row, "QuestionId")],
                    _ => ModuleOf(tutorial, (string)row["NodeId"]),
                };

                // A source is compared by what it says, not by its number.
                string line = table == "SourceUse" ? Line(row) + sources[(int)row["SourceId"]] : Line(row);

                if (!lines.TryGetValue((tutorial, module), out var tables))
                {
                    lines[(tutorial, module)] = tables = [];
                }

                if (!tables.TryGetValue(table, out var set))
                {
                    tables[table] = set = [];
                }

                set.Add(line);
            }
        }

        return lines.ToDictionary(
            group => group.Key,
            group =>
            {
                var all = group.Value.SelectMany(t => t.Value.Select(line => t.Key + line)).Order(StringComparer.Ordinal);
                byte[] hash = SHA256.HashData(Encoding.UTF8.GetBytes(string.Join('\n', all)));
                return (Convert.ToHexString(hash), group.Value);
            });
    }

    void FindChanges()
    {
        var wanted = Hashes(files);
        var stored = Hashes(database);

        foreach (var key in wanted.Keys.Union(stored.Keys).OrderBy(k => k.Item1).ThenBy(k => k.Item2?.Length).ThenBy(k => k.Item2))
        {
            bool isNew = !stored.TryGetValue(key, out var before);
            bool isGone = !wanted.TryGetValue(key, out var after);

            if (!isNew && !isGone && before.Hash == after.Hash)
            {
                continue;
            }

            var details = new List<string>();

            foreach (string table in Rows.Tables)
            {
                HashSet<string> was = before.Lines?.GetValueOrDefault(table) ?? [];
                HashSet<string> now = after.Lines?.GetValueOrDefault(table) ?? [];
                int added = now.Except(was).Count();
                int removed = was.Except(now).Count();

                if (added + removed > 0)
                {
                    details.Add($"{table}: {added} new or changed, {removed} old or removed");
                }
            }

            Changes.Add(new Change(key.Item1, key.Item2, isNew ? "new" : isGone ? "removed" : "changed", details));
        }
    }

    /// <summary>Lists what would change, without writing anything.</summary>
    public void Print()
    {
        foreach (Change change in Changes)
        {
            Rows from = change.Kind == "removed" ? database : files;
            DataRow? node = from["Node"].Rows.Cast<DataRow>()
                .FirstOrDefault(r => (string)r["TutorialKey"] == change.Tutorial && (string)r["NodeId"] == change.Module);

            string what = change.Module is null
                ? "the tutorial's own details and types"
                : $"module {change.Module} \"{node?["Title"]}\"";

            Console.WriteLine($"{change.Kind.ToUpperInvariant(),-8} {change.Tutorial}: {what}");

            foreach (string detail in change.Details)
            {
                Console.WriteLine($"           {detail}");
            }
        }
    }

    /// <summary>Writes the difference and raises the versions, all or nothing.</summary>
    public void Write(SqlConnection connection)
    {
        using SqlTransaction transaction = connection.BeginTransaction();

        // New rows first, then changed ones, then removed ones, so that no link ever points to nothing.
        foreach (string table in Rows.Tables)
        {
            Insert(connection, transaction, table);
        }

        foreach (string table in Rows.Tables)
        {
            foreach (var (old, row) in updates[table])
            {
                var columns = row.Table.Columns.Cast<DataColumn>().Select(c => c.ColumnName)
                    .Where(c => table != "Source" || c != "SourceId");
                string set = string.Join(", ", columns.Select(c => $"[{c}] = @{c}"));
                Execute(connection, transaction, $"UPDATE content.{table} SET {set}", table, old, row);
            }
        }

        foreach (string table in Rows.Tables.Reverse<string>())
        {
            // A menu place goes after the places under it.
            IEnumerable<DataRow> gone = table == "Node"
                ? deletes[table].OrderByDescending(r => (byte)r["Level"])
                : deletes[table];

            foreach (DataRow row in gone)
            {
                Execute(connection, transaction, $"DELETE FROM content.{table}", table, row, null);
            }
        }

        RaiseVersions(connection, transaction);
        transaction.Commit();
    }

    void Insert(SqlConnection connection, SqlTransaction transaction, string table)
    {
        if (inserts[table].Count == 0)
        {
            return;
        }

        // CheckConstraints makes the database check every link, as it would for an INSERT.
        var options = SqlBulkCopyOptions.CheckConstraints | SqlBulkCopyOptions.KeepIdentity;
        using var copy = new SqlBulkCopy(connection, options, transaction);
        copy.DestinationTableName = $"content.{table}";
        copy.BulkCopyTimeout = 600;

        foreach (DataColumn column in files[table].Columns)
        {
            copy.ColumnMappings.Add(column.ColumnName, column.ColumnName);
        }

        copy.WriteToServer(inserts[table].ToArray());
    }

    /// <summary>Runs an UPDATE or DELETE on the one row that has the old row's key.</summary>
    static void Execute(SqlConnection connection, SqlTransaction transaction, string sql, string table, DataRow old, DataRow? values)
    {
        string[] key = Rows.Designs[table].Key;
        string where = string.Join(" AND ", key.Select(k => $"[{k}] = @old{k}"));
        using var command = new SqlCommand($"{sql} WHERE {where}", connection, transaction);

        foreach (string column in key)
        {
            command.Parameters.AddWithValue($"@old{column}", old[column]);
        }

        if (values is not null)
        {
            foreach (DataColumn column in values.Table.Columns)
            {
                var parameter = command.Parameters.AddWithValue($"@{column.ColumnName}", values[column]);

                // A NULL has no type of its own, so it is taken from the column.
                if (column.DataType == typeof(string))
                {
                    parameter.SqlDbType = SqlDbType.NVarChar;
                }
                else if (column.DataType == typeof(bool))
                {
                    parameter.SqlDbType = SqlDbType.Bit;
                }
                else if (column.DataType == typeof(DateTime))
                {
                    parameter.SqlDbType = SqlDbType.Date;
                }
            }
        }

        if (command.ExecuteNonQuery() != 1)
        {
            throw new InvalidOperationException($"{table}: the row to change is gone. Run the script again.");
        }
    }

    /// <summary>A new module or tutorial starts at 1 by itself; one that already exists goes up by one.</summary>
    void RaiseVersions(SqlConnection connection, SqlTransaction transaction)
    {
        const string raise = "SET ContentVersion = ContentVersion + 1, ChangedAt = SYSUTCDATETIME() WHERE TutorialKey = @tutorial";

        void Run(string sql, string tutorial, string? module)
        {
            using var command = new SqlCommand(sql, connection, transaction);
            command.Parameters.AddWithValue("@tutorial", tutorial);

            if (module is not null)
            {
                command.Parameters.AddWithValue("@module", module);
            }

            command.ExecuteNonQuery();
        }

        foreach (Change change in Changes.Where(c => c.Kind == "changed" && c.Module is not null))
        {
            Run($"UPDATE content.Module {raise} AND NodeId = @module", change.Tutorial, change.Module);
        }

        var added = inserts["Tutorial"].Select(r => (string)r["TutorialKey"]).ToHashSet();

        foreach (string tutorial in Changes.Select(c => c.Tutorial).Distinct().Where(t => !added.Contains(t)))
        {
            Run($"UPDATE content.Tutorial {raise}", tutorial, null);
        }
    }
}

class Program
{
    /// <summary>Reads a JSON file.</summary>
    public static JsonElement Load(params string[] path)
    {
        using var document = JsonDocument.Parse(File.ReadAllText(Path.Combine(path)));
        return document.RootElement.Clone();
    }

    /// <summary>Uses the account that "az login" signed in, so no password or sign-in window is needed here.</summary>
    static string AzureToken()
    {
        var options = new AzureCliCredentialOptions { ProcessTimeout = TimeSpan.FromSeconds(60) };
        var scope = new TokenRequestContext(["https://database.windows.net/.default"]);
        return new AzureCliCredential(options).GetToken(scope, CancellationToken.None).Token;
    }

    /// <summary>Everything wrong with the files, so that it can all be fixed in one go.</summary>
    public static readonly List<string> Errors = [];

    /// <summary>Reads the JSON files into rows, and tests them against the table design.</summary>
    static Rows ReadFiles(string app)
    {
        var rows = new Rows();
        var sources = new Dictionary<(string, string, string), int>();
        int order = 0;

        foreach (JsonElement tutorial in Load(app, "src", "app", "tutorials.json").EnumerateArray())
        {
            string key = tutorial.GetProperty("id").GetString()!;
            string folder = Path.Combine(app, "public", "content", key);
            new TutorialReader(rows, folder, key, sources).Read(tutorial, ++order);
        }

        Errors.AddRange(rows.Unfilled());
        Errors.AddRange(rows.Problems());
        return rows;
    }

    /// <summary>Reads the content tables, after making sure that they have the columns of the design.</summary>
    static Rows ReadDatabase(SqlConnection connection)
    {
        var rows = new Rows();

        foreach (string table in Rows.Tables)
        {
            var found = new List<string>();

            using (var columns = new SqlCommand("SELECT name FROM sys.columns WHERE object_id = OBJECT_ID(@table)", connection))
            {
                columns.Parameters.AddWithValue("@table", $"content.{table}");
                using SqlDataReader reader = columns.ExecuteReader();

                while (reader.Read())
                {
                    found.Add(reader.GetString(0));
                }
            }

            var wanted = Rows.Designs[table].Columns.Select(c => c.Name).ToList();

            if (table is "Module" or "Tutorial")
            {
                wanted.AddRange(Design.DatabaseOnly);
            }

            if (!found.ToHashSet(StringComparer.OrdinalIgnoreCase).SetEquals(wanted))
            {
                throw new InvalidDataException(
                    $"content.{table} in the database doesn't match database/content/{table}.sql. Publish the tables first.");
            }

            string list = string.Join(", ", Rows.Designs[table].Columns.Select(c => $"[{c.Name}]"));
            using var adapter = new SqlDataAdapter($"SELECT {list} FROM content.{table}", connection);
            adapter.SelectCommand!.CommandTimeout = 600;
            adapter.Fill(rows[table]);
        }

        return rows;
    }

    static int Main(string[] args)
    {
        string app = Path.Combine(Directory.GetCurrentDirectory(), "avjn-tutorials");

        if (!File.Exists(Path.Combine(app, "src", "app", "tutorials.json")))
        {
            Console.Error.WriteLine("Run this from the repository's root folder, the one that holds avjn-tutorials.");
            return 1;
        }

        foreach (string table in Rows.Tables)
        {
            Rows.Designs[table] = Design.Load(table);
        }

        foreach (string file in Directory.GetFiles(Path.Combine("database", "content"), "*.sql"))
        {
            if (!Rows.Tables.Contains(Path.GetFileNameWithoutExtension(file)))
            {
                Errors.Add($"{file}: no JSON file fills this table.");
            }
        }

        Rows files = ReadFiles(app);

        if (Errors.Count > 0)
        {
            Console.Error.WriteLine($"The JSON files don't fit the table design. Nothing was written. {Errors.Count} problem(s):");
            Errors.ForEach(e => Console.Error.WriteLine($"- {e}"));
            return 1;
        }

        if (args.Contains("--check"))
        {
            Console.WriteLine("The JSON files fit the table design.");
            return 0;
        }

        var server = new SqlConnectionStringBuilder
        {
            DataSource = args.FirstOrDefault(a => !a.StartsWith("--")) ?? @"localhost\SQLEXPRESS",
            InitialCatalog = "AvjnTutorials",
        };

        bool azure = server.DataSource.EndsWith(".database.windows.net", StringComparison.OrdinalIgnoreCase);

        if (azure)
        {
            // A paused free database takes a while to wake.
            server.ConnectTimeout = 120;
        }
        else
        {
            server.IntegratedSecurity = true;
            server.TrustServerCertificate = true;
        }

        // A full connection string in AVJN_SQL takes its place, for a server without Windows sign-in.
        string connectionString = Environment.GetEnvironmentVariable("AVJN_SQL") ?? server.ConnectionString;

        using var connection = new SqlConnection(connectionString);

        if (azure)
        {
            connection.AccessToken = AzureToken();
        }

        connection.Open();

        var comparison = new Comparison(files, ReadDatabase(connection));

        if (comparison.Changes.Count == 0)
        {
            Console.WriteLine("Nothing to change. The database already matches the JSON files.");
            return 0;
        }

        Console.WriteLine($"Dry run against {connection.DataSource}. This would change:");
        comparison.Print();
        Console.Write("Type yes to write these changes: ");

        if (Console.ReadLine()?.Trim() != "yes")
        {
            Console.WriteLine("Nothing was written.");
            return 0;
        }

        comparison.Write(connection);
        Console.WriteLine("Done. The database now matches the JSON files.");
        return 0;
    }
}
