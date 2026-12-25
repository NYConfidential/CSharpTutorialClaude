-- What only a module has, from curriculum.json.
CREATE TABLE [content].[Module]
(
    TutorialKey   varchar(20)   NOT NULL,
    NodeId        varchar(30)   NOT NULL,
    ContentFile   nvarchar(200) NULL,
    QuizFile      nvarchar(200) NULL,
    InterviewFile nvarchar(200) NULL,
    TopicPractice bit           NOT NULL CONSTRAINT DF_Module_TopicPractice DEFAULT 0,
    OutlineOnly   bit           NOT NULL CONSTRAINT DF_Module_OutlineOnly DEFAULT 0,
    CheckedOn     date          NULL,
    -- Goes up by one when anything inside changes; ChangedAt says when (UTC).
    ContentVersion int          NOT NULL CONSTRAINT DF_Module_ContentVersion DEFAULT 1,
    ChangedAt     datetime2(0)  NOT NULL CONSTRAINT DF_Module_ChangedAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_Module PRIMARY KEY (TutorialKey, NodeId),
    CONSTRAINT FK_Module_Node FOREIGN KEY (TutorialKey, NodeId) REFERENCES [content].[Node] (TutorialKey, NodeId)
);
