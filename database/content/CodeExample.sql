CREATE TABLE [content].[CodeExample]
(
    TutorialKey    varchar(20)   NOT NULL,
    NodeId         varchar(30)   NOT NULL,
    Position       int           NOT NULL,
    Title          nvarchar(200) NOT NULL,
    Language       varchar(20)   NOT NULL,
    Code           nvarchar(max) NOT NULL,
    ExpectedOutput nvarchar(max) NULL,
    -- NULL when the file doesn't say.
    IsRunnable     bit           NULL,
    CONSTRAINT PK_CodeExample PRIMARY KEY (TutorialKey, NodeId, Position),
    CONSTRAINT FK_CodeExample_Subsection FOREIGN KEY (TutorialKey, NodeId) REFERENCES [content].[Subsection] (TutorialKey, NodeId)
);
