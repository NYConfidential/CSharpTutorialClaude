-- A cited page. The same address is cited under different names, so all three columns make it unique.
CREATE TABLE [content].[Source]
(
    SourceId int           IDENTITY(1, 1) NOT NULL,
    Url      nvarchar(400) COLLATE Latin1_General_100_CS_AS NOT NULL,
    Name     nvarchar(200) COLLATE Latin1_General_100_CS_AS NOT NULL,
    License  nvarchar(100) NOT NULL,
    CONSTRAINT PK_Source PRIMARY KEY (SourceId),
    CONSTRAINT UQ_Source UNIQUE (Url, Name, License)
);
