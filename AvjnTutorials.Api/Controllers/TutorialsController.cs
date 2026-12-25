using AvjnTutorials.Api.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AvjnTutorials.Api.Controllers
{
    /// <summary>What the API sends for one tutorial.</summary>
    public record TutorialSummary(string Id, string Title, string Description);

    [ApiController]
    [Route("api/tutorials")]
    public class TutorialsController(ContentDbContext database) : ControllerBase
    {
        [HttpGet]
        public async Task<List<TutorialSummary>> Get(CancellationToken cancellation) =>
            await database.Tutorials
                .AsNoTracking()
                .OrderBy(t => t.SortOrder)
                .Select(t => new TutorialSummary(t.TutorialKey, t.Title, t.Description))
                .ToListAsync(cancellation);
    }
}
