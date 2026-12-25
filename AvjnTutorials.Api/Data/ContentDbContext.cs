using Microsoft.EntityFrameworkCore;

namespace AvjnTutorials.Api.Data
{
    /// <summary>The content tables. The database/ project creates them, so there are no EF migrations here.</summary>
    public class ContentDbContext(DbContextOptions<ContentDbContext> options) : DbContext(options)
    {
        public DbSet<Tutorial> Tutorials => Set<Tutorial>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            var tutorial = modelBuilder.Entity<Tutorial>();
            tutorial.ToTable("Tutorial", "content");
            tutorial.HasKey(t => t.TutorialKey);
            // The column is varchar, not nvarchar.
            tutorial.Property(t => t.TutorialKey).IsUnicode(false).HasMaxLength(20);
        }
    }
}
