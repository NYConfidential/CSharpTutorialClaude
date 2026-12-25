-- A type, once per tutorial: its declaration (types.json) and what it is for (descriptions.json).
-- TypeKey is "Namespace.Type". It is case-sensitive, as type names are.
CREATE TABLE [content].[TypeDefinition]
(
    TutorialKey varchar(20)   NOT NULL,
    TypeKey     nvarchar(200) COLLATE Latin1_General_100_CS_AS NOT NULL,
    -- NULL for what the compiler generates; SubsectionType then holds the code.
    Code        nvarchar(max) NULL,
    Description nvarchar(max) NULL,
    CONSTRAINT PK_TypeDefinition PRIMARY KEY (TutorialKey, TypeKey),
    CONSTRAINT FK_TypeDefinition_Tutorial FOREIGN KEY (TutorialKey) REFERENCES [content].[Tutorial] (TutorialKey)
);
