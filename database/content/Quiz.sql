CREATE TABLE [content].[Quiz]
(
    TutorialKey  varchar(20)    NOT NULL,
    QuizId       varchar(40)    NOT NULL,
    ModuleNodeId varchar(30)    NOT NULL,
    TopicNodeId  varchar(30)    NULL,
    Position     int            NOT NULL,
    Title        nvarchar(200)  NOT NULL,
    Description  nvarchar(1000) NOT NULL,
    CONSTRAINT PK_Quiz PRIMARY KEY (TutorialKey, QuizId),
    CONSTRAINT FK_Quiz_Module FOREIGN KEY (TutorialKey, ModuleNodeId) REFERENCES [content].[Module] (TutorialKey, NodeId),
    CONSTRAINT FK_Quiz_Topic FOREIGN KEY (TutorialKey, TopicNodeId) REFERENCES [content].[Node] (TutorialKey, NodeId)
);
