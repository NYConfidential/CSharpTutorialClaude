# Database (SQL project)

Shared rules are in `../docs/rules.json`. This folder adds:

- `README.md`: setup, import and export.
- Each table is one `.sql` file. Build from the repository root: `dotnet build database`
- A push to `dev` that changes this folder publishes the tables to Azure SQL, so treat it as a change to live data.
