// Copies the tutorials' JSON files into the content tables of the database. It only reads the files.
//
// Run from the repository's root folder:
//     dotnet run database/import/Import.cs
//     dotnet run database/import/Import.cs -- "localhost"          (another server)
//
// It can run again at any time: it empties the content tables and fills them in one transaction, so the database
// either ends up matching the files or stays as it was. The reader tables are never touched.

#:package Microsoft.Data.SqlClient@7.1.2
#:package Azure.Identity@1.21.0
#:property PublishAot=false

using System.Data;
using System.Text.Json;
using Azure.Core;
using Azure.Identity;
using Microsoft.Data.SqlClient;

/// <summary>The rows waiting to go into each content table.</summary>
class Rows
{
    /// <summary>Every content table, each one after the tables it points to.</summary>
    public static readonly string[] Tables =
    [
        "Tutorial", "Node", "Module", "Subsection", "CodeExample", "Pitfall", "ExerciseHint",
        "TypeDefinition", "SubsectionType", "Source", "SourceUse", "Quiz", "QuizQuestion", "QuizOption",
        "InterviewQuestion", "KeyPoint", "FollowUp", "QuizQuestionLink", "InterviewQuestionLink",
    ];

    readonly Dictionary<string, DataTable> data = [];

    /// <summary>Takes each table's columns from the database, so they are written down in one place only.</summary>
    public Rows(SqlConnection connection)
    {
        foreach (string name in Tables)
        {
            var table = new DataTable(name);
            using var adapter = new SqlDataAdapter($"SELECT TOP (0) * FROM content.{name}", connection);
            adapter.Fill(table);
            data[name] = table;
        }
    }

    public DataTable this[string name] => data[name];

    public void Add(string table, params (string Column, object? Value)[] values)
    {
        DataRow row = data[table].NewRow();

        foreach (var (column, value) in values)
        {
            row[column] = value ?? DBNull.Value;
        }

        data[table].Rows.Add(row);
    }
}

/// <summary>Reads one tutorial's folder into the rows.</summary>
class TutorialReader(Rows rows, string folder, string key, Dictionary<(string, string, string), int> sources)
{
    public void Read(JsonElement tutorial, int order)
    {
        JsonElement curriculum = Program.Load(folder, "curriculum.json");
        JsonElement prompts = tutorial.GetProperty("prompts");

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
    }

    void ReadTypes()
    {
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
            ? Program.Load(folder, file).EnumerateObject().ToDictionary(p => p.Name, p => p.Value.GetString()!)
            : [];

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

        ReadChildren(Program.Load(folder, contentFile), 2);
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
        JsonElement data = Program.Load(folder, file);
        AddSources(moduleId, "quizzes", data);
        int quizPosition = 0;

        foreach (JsonElement quiz in Items(data, "quizzes"))
        {
            string quizId = Text(quiz, "id");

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
        JsonElement data = Program.Load(folder, file);
        AddSources(moduleId, "interview", data);
        int position = 0;

        foreach (JsonElement question in Items(data, "questions"))
        {
            string questionId = Text(question, "id");
            JsonElement? code = question.TryGetProperty("code", out JsonElement found) ? found : null;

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

    static string Text(JsonElement element, string name) => element.GetProperty(name).GetString()!;

    static string? Optional(JsonElement element, string name) =>
        element.TryGetProperty(name, out JsonElement value) ? value.GetString() : null;

    static bool? Flag(JsonElement element, string name) =>
        element.TryGetProperty(name, out JsonElement value) ? value.GetBoolean() : null;

    /// <summary>The items of a list, or none when the file has no such list.</summary>
    static IEnumerable<JsonElement> Items(JsonElement element, string name) =>
        element.TryGetProperty(name, out JsonElement list) ? list.EnumerateArray() : [];
}

class Program
{
    /// <summary>Reads a JSON file.</summary>
    public static JsonElement Load(params string[] path)
    {
        using var document = JsonDocument.Parse(File.ReadAllText(Path.Combine(path)));
        return document.RootElement.Clone();
    }

    /// <summary>Empties the content tables and fills them again, all or nothing.</summary>
    static void Write(SqlConnection connection, Rows rows)
    {
        using SqlTransaction transaction = connection.BeginTransaction();

        foreach (string table in Rows.Tables.Reverse<string>())
        {
            using var delete = new SqlCommand($"DELETE FROM content.{table}", connection, transaction);
            delete.CommandTimeout = 600;
            delete.ExecuteNonQuery();
        }

        foreach (string table in Rows.Tables)
        {
            // CheckConstraints makes the database check every link, as it would for an INSERT.
            var options = SqlBulkCopyOptions.CheckConstraints | SqlBulkCopyOptions.KeepIdentity;
            using var copy = new SqlBulkCopy(connection, options, transaction);
            copy.DestinationTableName = $"content.{table}";
            copy.BulkCopyTimeout = 600;

            foreach (DataColumn column in rows[table].Columns)
            {
                copy.ColumnMappings.Add(column.ColumnName, column.ColumnName);
            }

            copy.WriteToServer(rows[table]);
            Console.WriteLine($"{table,-22} {rows[table].Rows.Count,7:N0} rows");
        }

        transaction.Commit();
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
        string list = Path.Combine(app, "src", "app", "tutorials.json");

        if (!File.Exists(list))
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

        var rows = new Rows(connection);
        var sources = new Dictionary<(string, string, string), int>();
        int order = 0;

        foreach (JsonElement tutorial in Load(list).EnumerateArray())
        {
            string key = tutorial.GetProperty("id").GetString()!;
            string folder = Path.Combine(app, "public", "content", key);
            new TutorialReader(rows, folder, key, sources).Read(tutorial, ++order);
            Console.WriteLine($"Read the {key} tutorial.");
        }

        Write(connection, rows);
        Console.WriteLine("Done. The database now matches the JSON files.");
        return 0;
    }
}
