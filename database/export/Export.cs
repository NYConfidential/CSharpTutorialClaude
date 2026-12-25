// Writes the tutorials' JSON files from the database, then compares them with the files the site uses.
//
// Run from the repository's root folder:
//     dotnet run database/export/Export.cs
//     dotnet run database/export/Export.cs -- "localhost"          (another server)
//
// The new files go to database/export/output, which git ignores. The files under avjn-tutorials are only read.
// The comparison is of the data: spacing and the order of names inside { } don't count.

#:package Microsoft.Data.SqlClient@7.1.2
#:package Azure.Identity@1.21.0
#:property PublishAot=false

using System.Data;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Nodes;
using Azure.Core;
using Azure.Identity;
using Microsoft.Data.SqlClient;

/// <summary>One content table of one tutorial, held in memory.</summary>
class Table
{
    readonly DataRow[] rows;
    readonly Dictionary<string, ILookup<string, DataRow>> lookups = [];

    public Table(SqlConnection connection, string sql, string tutorial)
    {
        using var adapter = new SqlDataAdapter(sql, connection);
        adapter.SelectCommand!.CommandTimeout = 600;
        adapter.SelectCommand.Parameters.AddWithValue("@tutorial", tutorial);
        var data = new DataTable();
        adapter.Fill(data);
        rows = [.. data.Rows.Cast<DataRow>()];
    }

    public IEnumerable<DataRow> All => rows;

    /// <summary>The rows whose column holds this value, in the order the query gave them.</summary>
    public IEnumerable<DataRow> Where(string column, string value)
    {
        if (!lookups.TryGetValue(column, out var lookup))
        {
            lookups[column] = lookup = rows.Where(r => r[column] != DBNull.Value).ToLookup(r => (string)r[column]);
        }

        return lookup[value];
    }

    public DataRow One(string column, string value) => Where(column, value).Single();
}

/// <summary>Writes one tutorial's folder.</summary>
class TutorialWriter(SqlConnection connection, string key, string folder)
{
    Table Load(string table, string order) =>
        new(connection, $"SELECT * FROM content.{table} WHERE TutorialKey = @tutorial ORDER BY {order}", key);

    public void Write(DataRow tutorial)
    {
        var nodes = Load("Node", "Level, SortOrder");
        var modules = Load("Module", "NodeId");
        var subsections = Load("Subsection", "NodeId");
        var examples = Load("CodeExample", "NodeId, Position");
        var pitfalls = Load("Pitfall", "NodeId, Position");
        var hints = Load("ExerciseHint", "NodeId, Position");
        var definitions = Load("TypeDefinition", "TypeKey");
        var types = Load("SubsectionType", "NodeId, Position");
        var quizzes = Load("Quiz", "ModuleNodeId, Position");
        var questions = Load("QuizQuestion", "Position");
        var options = Load("QuizOption", "QuestionId, Position");
        var quizLinks = Load("QuizQuestionLink", "QuestionId, Position");
        var interviews = Load("InterviewQuestion", "ModuleNodeId, Position");
        var keyPoints = Load("KeyPoint", "QuestionId, Position");
        var followUps = Load("FollowUp", "QuestionId, Position");
        var interviewLinks = Load("InterviewQuestionLink", "QuestionId, Position");
        var sources = new Table(
            connection,
            """
            SELECT u.NodeId, u.UsedIn, s.Name, s.Url, s.License
            FROM content.SourceUse AS u
            JOIN content.Source AS s ON s.SourceId = u.SourceId
            WHERE u.TutorialKey = @tutorial
            ORDER BY u.NodeId, u.UsedIn, u.Position
            """,
            key);

        JsonArray Sources(string nodeId, string usedIn) =>
            Program.Array(sources.Where("NodeId", nodeId)
                .Where(s => (string)s["UsedIn"] == usedIn)
                .Select(s => new JsonObject
                {
                    ["name"] = Text(s, "Name"),
                    ["url"] = Text(s, "Url"),
                    ["license"] = Text(s, "License"),
                }));

        JsonArray Texts(Table table, string column, string owner) =>
            Program.Array(table.Where(column, owner).Select(r => JsonValue.Create(Text(r, "Text"))));

        JsonArray Options(string questionId) => Texts(options, "QuestionId", questionId);

        JsonArray Links(Table table, string questionId) =>
            Program.Array(table.Where("QuestionId", questionId).Select(r => JsonValue.Create(Text(r, "NodeId"))));

        JsonObject Subsection(DataRow node)
        {
            string id = Text(node, "NodeId");
            DataRow content = subsections.One("NodeId", id);
            var result = new JsonObject { ["id"] = id, ["level"] = "subsection" };

            if ((bool)content["IsBasic"])
            {
                result["basic"] = true;
            }

            result["title"] = Text(node, "Title");
            result["parentId"] = Text(node, "ParentNodeId");
            result["explanation"] = Text(content, "Explanation");

            if (types.Where("NodeId", id).Any())
            {
                result["declarations"] = Program.Array(types.Where("NodeId", id).Select(t =>
                {
                    var declaration = new JsonObject { ["type"] = Text(t, "TypeName") };
                    Set(declaration, "namespace", t["Namespace"]);
                    declaration["language"] = Text(t, "Language");
                    Set(declaration, "code", t["Code"]);
                    return declaration;
                }));
            }

            result["codeExamples"] = Program.Array(examples.Where("NodeId", id).Select(e =>
            {
                var example = new JsonObject
                {
                    ["title"] = Text(e, "Title"),
                    ["language"] = Text(e, "Language"),
                    ["code"] = Text(e, "Code"),
                };
                Set(example, "expectedOutput", e["ExpectedOutput"]);
                Set(example, "runnable", e["IsRunnable"]);
                return example;
            }));
            result["pitfalls"] = Texts(pitfalls, "NodeId", id);
            result["exercise"] = new JsonObject
            {
                ["prompt"] = Text(content, "ExercisePrompt"),
                ["starterCode"] = Text(content, "StarterCode"),
                ["hints"] = Texts(hints, "NodeId", id),
            };
            result["quiz"] = Program.Array(questions.Where("SubsectionNodeId", id).Select(q =>
            {
                string questionId = Text(q, "QuestionId");
                var correct = options.Where("QuestionId", questionId).ToList().FindIndex(o => (bool)o["IsCorrect"]);
                var question = new JsonObject
                {
                    ["id"] = questionId,
                    ["question"] = Text(q, "Prompt"),
                    ["options"] = Options(questionId),
                    ["answerIndex"] = correct,
                };
                Set(question, "explanation", q["Explanation"]);
                return question;
            }));
            result["sources"] = Sources(id, "lesson");
            return result;
        }

        JsonObject Branch(DataRow node, int level)
        {
            string id = Text(node, "NodeId");
            var result = new JsonObject
            {
                ["id"] = id,
                ["level"] = Program.Levels[level - 1],
                ["title"] = Text(node, "Title"),
            };
            Set(result, "goal", node["Goal"]);
            result["parentId"] = level == 1 ? null : Text(node, "ParentNodeId");
            result["children"] = Program.Array(nodes.Where("ParentNodeId", id)
                .Select(child => level == 4 ? Subsection(child) : Branch(child, level + 1)));
            return result;
        }

        JsonObject Question(DataRow q)
        {
            string id = Text(q, "QuestionId");
            var question = new JsonObject
            {
                ["id"] = id,
                ["kind"] = Text(q, "Kind"),
                ["prompt"] = Text(q, "Prompt"),
            };
            Set(question, "code", q["Code"]);
            Set(question, "language", q["Language"]);
            question["options"] = Options(id);
            question["correct"] = Program.Array(options.Where("QuestionId", id)
                .Where(o => (bool)o["IsCorrect"])
                .Select(o => JsonValue.Create((int)o["Position"] - 1)));
            Set(question, "explanation", q["Explanation"]);
            question["relatedIds"] = Links(quizLinks, id);
            return question;
        }

        JsonObject Interview(DataRow q)
        {
            string id = Text(q, "QuestionId");
            var question = new JsonObject { ["id"] = id };
            Set(question, "topicId", q["TopicNodeId"]);
            question["question"] = Text(q, "Question");
            question["answer"] = Text(q, "Answer");
            question["keyPoints"] = Texts(keyPoints, "QuestionId", id);

            if (q["Code"] != DBNull.Value)
            {
                var code = new JsonObject
                {
                    ["title"] = Text(q, "CodeTitle"),
                    ["language"] = Text(q, "CodeLanguage"),
                    ["code"] = Text(q, "Code"),
                };
                Set(code, "expectedOutput", q["ExpectedOutput"]);
                Set(code, "runnable", q["IsRunnable"]);
                question["code"] = code;
            }

            question["followUps"] = Program.Array(followUps.Where("QuestionId", id).Select(f => new JsonObject
            {
                ["question"] = Text(f, "Question"),
                ["answer"] = Text(f, "Answer"),
            }));
            question["relatedIds"] = Links(interviewLinks, id);
            return question;
        }

        var outline = new JsonArray();

        foreach (DataRow node in nodes.All.Where(n => (byte)n["Level"] == 1))
        {
            string id = Text(node, "NodeId");
            DataRow module = modules.One("NodeId", id);
            var entry = new JsonObject
            {
                ["id"] = id,
                ["order"] = (int)node["SortOrder"],
                ["title"] = Text(node, "Title"),
            };
            Set(entry, "contentFile", module["ContentFile"]);

            if (module["CheckedOn"] is DateTime day)
            {
                entry["checked"] = day.ToString("yyyy-MM-dd");
            }

            if ((bool)module["TopicPractice"])
            {
                entry["topicPractice"] = true;
            }

            if ((bool)module["OutlineOnly"])
            {
                entry["outlineOnly"] = true;
            }

            Set(entry, "quizFile", module["QuizFile"]);
            Set(entry, "interviewFile", module["InterviewFile"]);
            entry["lessons"] = Program.Array(nodes.Where("ParentNodeId", id).Select(lesson => new JsonObject
            {
                ["id"] = Text(lesson, "NodeId"),
                ["order"] = (int)lesson["SortOrder"],
                ["title"] = Text(lesson, "Title"),
                ["topics"] = Program.Array(nodes.Where("ParentNodeId", Text(lesson, "NodeId")).Select(topic => new JsonObject
                {
                    ["id"] = Text(topic, "NodeId"),
                    ["order"] = (int)topic["SortOrder"],
                    ["title"] = Text(topic, "Title"),
                })),
            }));
            outline.Add(entry);

            if (module["ContentFile"] is string contentFile)
            {
                Program.Save(Branch(node, 1), folder, contentFile);
            }

            if (module["QuizFile"] is string quizFile)
            {
                var list = Program.Array(quizzes.Where("ModuleNodeId", id).Select(quiz =>
                {
                    var result = new JsonObject { ["id"] = Text(quiz, "QuizId") };
                    Set(result, "topicId", quiz["TopicNodeId"]);
                    result["title"] = Text(quiz, "Title");
                    result["description"] = Text(quiz, "Description");
                    result["questions"] = Program.Array(questions.Where("QuizId", Text(quiz, "QuizId")).Select(Question));
                    return result;
                }));
                var file = new JsonObject { ["moduleId"] = id, ["quizzes"] = list, ["sources"] = Sources(id, "quizzes") };
                Program.Save(file, folder, quizFile);
            }

            if (module["InterviewFile"] is string interviewFile)
            {
                var file = new JsonObject
                {
                    ["moduleId"] = id,
                    ["questions"] = Program.Array(interviews.Where("ModuleNodeId", id).Select(Interview)),
                    ["sources"] = Sources(id, "interview"),
                };
                Program.Save(file, folder, interviewFile);
            }
        }

        var curriculum = new JsonObject
        {
            ["version"] = (int)tutorial["CurriculumVersion"],
            ["title"] = Text(tutorial, "CurriculumTitle"),
            ["modules"] = outline,
        };
        Program.Save(curriculum, folder, "curriculum.json");

        WriteDefinitions(definitions, "Code", "types.json", always: true);
        WriteDefinitions(definitions, "Description", "descriptions.json", always: false);
    }

    void WriteDefinitions(Table definitions, string column, string file, bool always)
    {
        var result = new JsonObject();

        foreach (DataRow row in definitions.All.Where(r => r[column] != DBNull.Value))
        {
            result[Text(row, "TypeKey")] = Text(row, column);
        }

        if (always || result.Count > 0)
        {
            Program.Save(result, folder, file);
        }
    }

    static string Text(DataRow row, string column) => (string)row[column];

    /// <summary>Adds the name only when the database holds a value, as the files leave out what they don't have.</summary>
    static void Set(JsonObject target, string name, object value)
    {
        if (value is string text)
        {
            target[name] = text;
        }
        else if (value is bool flag)
        {
            target[name] = flag;
        }
    }
}

class Program
{
    public static readonly string[] Levels = ["module", "lesson", "topic", "section", "subsection"];

    static readonly JsonSerializerOptions Layout = new()
    {
        WriteIndented = true,
        IndentSize = 4,
        NewLine = "\n",
        // Keeps characters such as < > and & readable.
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
    };

    public static JsonArray Array(IEnumerable<JsonNode?> items) => new([.. items]);

    public static void Save(JsonNode content, string folder, string file)
    {
        string path = Path.Combine(folder, file);
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        File.WriteAllText(path, content.ToJsonString(Layout) + "\n");
    }

    static void Export(SqlConnection connection, string output)
    {
        var tutorials = new DataTable();

        using (var adapter = new SqlDataAdapter("SELECT * FROM content.Tutorial ORDER BY SortOrder", connection))
        {
            adapter.Fill(tutorials);
        }

        if (tutorials.Rows.Count == 0)
        {
            throw new InvalidOperationException("The database has no tutorials. Run the import first.");
        }

        var list = new JsonArray();

        foreach (DataRow row in tutorials.Rows)
        {
            string key = (string)row["TutorialKey"];
            var entry = new JsonObject
            {
                ["id"] = key,
                ["title"] = (string)row["Title"],
                ["description"] = (string)row["Description"],
                ["codeLanguage"] = (string)row["CodeLanguage"],
            };

            if ((bool)row["TopicPractice"])
            {
                entry["topicPractice"] = true;
            }

            entry["prompts"] = new JsonObject
            {
                ["audience"] = (string)row["PromptAudience"],
                ["subject"] = (string)row["PromptSubject"],
                ["stack"] = (string)row["PromptStack"],
                ["costs"] = (string)row["PromptCosts"],
            };
            list.Add(entry);

            new TutorialWriter(connection, key, Path.Combine(output, "content", key)).Write(row);
            Console.WriteLine($"Wrote the {key} tutorial.");
        }

        Save(list, output, "tutorials.json");
    }

    /// <summary>Compares every exported file with the site's own, and says how many differ.</summary>
    static int Compare(string app, string output)
    {
        string content = Path.Combine(app, "public", "content");
        var pairs = new Dictionary<string, (string Site, string Exported)>
        {
            ["tutorials.json"] = (Path.Combine(app, "src", "app", "tutorials.json"), Path.Combine(output, "tutorials.json")),
        };

        foreach (string root in new[] { content, Path.Combine(output, "content") })
        {
            foreach (string path in Directory.GetFiles(root, "*.json", SearchOption.AllDirectories))
            {
                string name = Path.GetRelativePath(root, path);
                pairs[name] = (Path.Combine(content, name), Path.Combine(output, "content", name));
            }
        }

        int different = 0;

        foreach (var (name, (site, exported)) in pairs.OrderBy(p => p.Key, StringComparer.Ordinal))
        {
            string? problem =
                !File.Exists(site) ? "only in the export"
                : !File.Exists(exported) ? "missing from the export"
                : !JsonNode.DeepEquals(JsonNode.Parse(File.ReadAllText(site)), JsonNode.Parse(File.ReadAllText(exported)))
                    ? "different"
                : null;

            if (problem is not null)
            {
                different++;
                Console.WriteLine($"  {problem}: {name}");
            }
        }

        Console.WriteLine($"Compared {pairs.Count} files: {pairs.Count - different} the same, {different} different.");
        return different;
    }

    /// <summary>Uses the account that "az login" signed in, so no password or sign-in window is needed here.</summary>
    static string AzureToken()
    {
        var options = new AzureCliCredentialOptions { ProcessTimeout = TimeSpan.FromSeconds(60) };
        var scope = new TokenRequestContext(["https://database.windows.net/.default"]);
        return new AzureCliCredential(options).GetToken(scope, CancellationToken.None).Token;
    }

    static int Main(string[] args)
    {
        string app = Path.Combine(Directory.GetCurrentDirectory(), "avjn-tutorials");

        if (!Directory.Exists(app))
        {
            Console.Error.WriteLine("Run this from the repository's root folder, the one that holds avjn-tutorials.");
            return 1;
        }

        var server = new SqlConnectionStringBuilder
        {
            DataSource = args.Length > 0 ? args[0] : @"localhost\SQLEXPRESS",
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

        // Only this folder, which the export itself made, is emptied.
        string output = Path.Combine(Directory.GetCurrentDirectory(), "database", "export", "output");

        if (Directory.Exists(output))
        {
            Directory.Delete(output, recursive: true);
        }

        Export(connection, output);
        return Compare(app, output) == 0 ? 0 : 1;
    }
}
