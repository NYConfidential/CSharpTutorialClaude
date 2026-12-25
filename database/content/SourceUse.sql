-- Where a page is cited: a subsection, or a module's quiz or interview file.
CREATE TABLE [content].[SourceUse]
(
    TutorialKey varchar(20) NOT NULL,
    NodeId      varchar(30) NOT NULL,
    UsedIn      varchar(10) NOT NULL,
    Position    int         NOT NULL,
    SourceId    int         NOT NULL,
    CONSTRAINT PK_SourceUse PRIMARY KEY (TutorialKey, NodeId, UsedIn, Position),
    CONSTRAINT FK_SourceUse_Node FOREIGN KEY (TutorialKey, NodeId) REFERENCES [content].[Node] (TutorialKey, NodeId),
    CONSTRAINT FK_SourceUse_Source FOREIGN KEY (SourceId) REFERENCES [content].[Source] (SourceId),
    CONSTRAINT CK_SourceUse_UsedIn CHECK (UsedIn IN ('lesson', 'quizzes', 'interview'))
);
