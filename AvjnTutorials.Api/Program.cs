using AvjnTutorials.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace AvjnTutorials.Api
{
    public class Program
    {
        public static void Main(string[] args)
        {
            var builder = WebApplication.CreateBuilder(args);

            // Add services to the container.

            builder.Services.AddControllers();
            // Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
            builder.Services.AddOpenApi();

            // The database. A failed connection is tried again, as a paused Azure database takes a while to wake.
            builder.Services.AddDbContext<ContentDbContext>(options =>
                options.UseSqlServer(
                    builder.Configuration.GetConnectionString("Content"),
                    sql => sql.EnableRetryOnFailure()));

            // Browsers let a page on another address read the API only if that address is listed here (CORS).
            builder.Services.AddCors(options =>
                options.AddDefaultPolicy(policy => policy
                    .WithOrigins(builder.Configuration.GetSection("AllowedOrigins").Get<string[]>() ?? [])
                    .WithMethods("GET")));

            var app = builder.Build();

            // Configure the HTTP request pipeline.
            if (app.Environment.IsDevelopment())
            {
                app.MapOpenApi();
            }

            app.UseHttpsRedirection();

            app.UseCors();

            app.UseAuthorization();


            app.MapControllers();

            app.Run();
        }
    }
}
