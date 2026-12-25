-- A signed-in reader. No password: GitHub or Microsoft does the sign-in.
CREATE TABLE [reader].[Reader]
(
    ReaderId       int           IDENTITY(1, 1) NOT NULL,
    Provider       varchar(20)   NOT NULL,
    ProviderUserId nvarchar(200) NOT NULL,
    CreatedAt      datetime2(0)  NOT NULL CONSTRAINT DF_Reader_CreatedAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_Reader PRIMARY KEY (ReaderId),
    CONSTRAINT UQ_Reader UNIQUE (Provider, ProviderUserId)
);
