using Microsoft.EntityFrameworkCore;

namespace AvjnTutorials.Api.Data
{
    /// <summary>The content tables. The database/ project creates them, so there are no EF migrations here.</summary>
    public class ContentDbContext(DbContextOptions<ContentDbContext> options) : DbContext(options)
    {
        public DbSet<Tutorial> Tutorials => Set<Tutorial>();

        public DbSet<Node> Nodes => Set<Node>();

        public DbSet<ModuleDetail> Modules => Set<ModuleDetail>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            var tutorial = modelBuilder.Entity<Tutorial>();
            tutorial.ToTable("Tutorial", "content");
            tutorial.HasKey(t => t.TutorialKey);
            // The column is varchar, not nvarchar.
            tutorial.Property(t => t.TutorialKey).IsUnicode(false).HasMaxLength(20);

            var node = modelBuilder.Entity<Node>();
            node.ToTable("Node", "content");
            node.HasKey(n => new { n.TutorialKey, n.NodeId });
            node.Property(n => n.TutorialKey).IsUnicode(false).HasMaxLength(20);
            node.Property(n => n.NodeId).IsUnicode(false).HasMaxLength(30);
            node.Property(n => n.ParentNodeId).IsUnicode(false).HasMaxLength(30);

            var module = modelBuilder.Entity<ModuleDetail>();
            module.ToTable("Module", "content");
            module.HasKey(m => new { m.TutorialKey, m.NodeId });
            module.Property(m => m.TutorialKey).IsUnicode(false).HasMaxLength(20);
            module.Property(m => m.NodeId).IsUnicode(false).HasMaxLength(30);
        }
    }
}
