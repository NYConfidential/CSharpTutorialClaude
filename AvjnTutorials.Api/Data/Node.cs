namespace AvjnTutorials.Api.Data
{
    /// <summary>A row of content.Node: one place in a contents menu.</summary>
    public class Node
    {
        public required string TutorialKey { get; set; }

        public required string NodeId { get; set; }

        public string? ParentNodeId { get; set; }

        /// <summary>1 module, 2 lesson, 3 topic, 4 section, 5 subsection.</summary>
        public byte Level { get; set; }

        public int SortOrder { get; set; }

        public required string Title { get; set; }
    }
}
