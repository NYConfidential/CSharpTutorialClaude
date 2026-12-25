namespace AvjnTutorials.Api.Data
{
    /// <summary>A row of content.Module: what only a module has.</summary>
    public class ModuleDetail
    {
        public required string TutorialKey { get; set; }

        public required string NodeId { get; set; }

        public string? ContentFile { get; set; }

        public string? QuizFile { get; set; }

        public string? InterviewFile { get; set; }

        public bool TopicPractice { get; set; }

        public bool OutlineOnly { get; set; }

        public DateOnly? CheckedOn { get; set; }
    }
}
