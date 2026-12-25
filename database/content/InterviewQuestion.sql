CREATE TABLE [content].[InterviewQuestion]
(
    TutorialKey    varchar(20)   NOT NULL,
    QuestionId     varchar(40)   NOT NULL,
    ModuleNodeId   varchar(30)   NOT NULL,
    TopicNodeId    varchar(30)   NULL,
    Position       int           NOT NULL,
    Question       nvarchar(max) NOT NULL,
    Answer         nvarchar(max) NOT NULL,
    -- The optional code example; all NULL when there is none.
    CodeTitle      nvarchar(200) NULL,
    CodeLanguage   varchar(20)   NULL,
    Code           nvarchar(max) NULL,
    ExpectedOutput nvarchar(max) NULL,
    IsRunnable     bit           NULL,
    CONSTRAINT PK_InterviewQuestion PRIMARY KEY (TutorialKey, QuestionId),
    CONSTRAINT FK_InterviewQuestion_Module FOREIGN KEY (TutorialKey, ModuleNodeId) REFERENCES [content].[Module] (TutorialKey, NodeId),
    CONSTRAINT FK_InterviewQuestion_Topic FOREIGN KEY (TutorialKey, TopicNodeId) REFERENCES [content].[Node] (TutorialKey, NodeId)
);
