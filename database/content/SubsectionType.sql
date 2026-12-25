-- A type a subsection lists under "Type definitions".
CREATE TABLE [content].[SubsectionType]
(
    TutorialKey varchar(20)   NOT NULL,
    NodeId      varchar(30)   NOT NULL,
    Position    int           NOT NULL,
    TypeKey     nvarchar(200) COLLATE Latin1_General_100_CS_AS NOT NULL,
    TypeName    nvarchar(200) NOT NULL,
    Namespace   nvarchar(200) NULL,
    Language    varchar(20)   NOT NULL,
    -- Only where the subsection has its own code; otherwise TypeDefinition.Code is shown.
    Code        nvarchar(max) NULL,
    CONSTRAINT PK_SubsectionType PRIMARY KEY (TutorialKey, NodeId, Position),
    CONSTRAINT FK_SubsectionType_Subsection FOREIGN KEY (TutorialKey, NodeId) REFERENCES [content].[Subsection] (TutorialKey, NodeId),
    CONSTRAINT FK_SubsectionType_TypeDefinition FOREIGN KEY (TutorialKey, TypeKey) REFERENCES [content].[TypeDefinition] (TutorialKey, TypeKey)
);
