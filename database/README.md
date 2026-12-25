# AVJN Tutorials database

The files that create the database. Each table is one `.sql` file; `AvjnTutorials.sqlproj` builds them together.

- `Security/Schemas.sql`: the two schemas, `content` and `reader`
- `content/`: what you write (the tutorials, quizzes and interview questions)
- `reader/`: what readers save

## Step 1: create the database on your PC

1. Install [SQL Server 2025](https://www.microsoft.com/sql-server/sql-server-downloads), Standard Developer edition. It is free for development.
2. Install [SQL Server Management Studio](https://learn.microsoft.com/ssms/install/install) (SSMS).
3. In SSMS, connect to `localhost` with Windows Authentication. Tick "Trust server certificate".
4. Right-click **Databases**, choose **New Database**, name it `AvjnTutorials` and select OK.

## Step 2: create the tables

Run these in the repository's root folder. They need the .NET SDK.

1. Install SqlPackage, once: `dotnet tool install -g microsoft.sqlpackage`
2. Build the project: `dotnet build database`
3. Publish it:

```
sqlpackage /Action:Publish /SourceFile:database/bin/Debug/AvjnTutorials.dacpac /TargetServerName:localhost /TargetDatabaseName:AvjnTutorials /TargetTrustServerCertificate:True
```

Publishing again after a change updates the tables to match the files.
