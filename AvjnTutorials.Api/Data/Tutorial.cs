namespace AvjnTutorials.Api.Data
{
    /// <summary>A row of the content.Tutorial table, only the columns the API uses.</summary>
    public class Tutorial
    {
        public required string TutorialKey { get; set; }

        public int SortOrder { get; set; }

        public required string Title { get; set; }

        public required string Description { get; set; }

        public int CurriculumVersion { get; set; }

        public required string CurriculumTitle { get; set; }
    }
}
