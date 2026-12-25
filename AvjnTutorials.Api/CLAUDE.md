# ASP.NET API

Shared rules are in `../docs/rules.json`. This folder adds:

- .NET 10. Build from the repository root: `dotnet publish AvjnTutorials.Api/AvjnTutorials.Api.csproj`
- A push to `dev` that changes this folder deploys it to Azure App Service.
- The database it reads is defined in `../database/`.
