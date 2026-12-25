-- A question belongs to a quiz, or is one of a subsection's own quick questions.
CREATE TABLE [content].[QuizQuestion]
(
    TutorialKey      varchar(20)   NOT NULL,
    QuestionId       varchar(40)   NOT NULL,
    QuizId           varchar(40)   NULL,
    SubsectionNodeId varchar(30)   NULL,
    Position         int           NOT NULL,
    Kind             varchar(10)   NOT NULL,
    Prompt           nvarchar(max) NOT NULL,
    Code             nvarchar(max) NULL,
    Language         varchar(20)   NULL,
    Explanation      nvarchar(max) NULL,
    CONSTRAINT PK_QuizQuestion PRIMARY KEY (TutorialKey, QuestionId),
    CONSTRAINT FK_QuizQuestion_Quiz FOREIGN KEY (TutorialKey, QuizId) REFERENCES [content].[Quiz] (TutorialKey, QuizId),
    CONSTRAINT FK_QuizQuestion_Subsection FOREIGN KEY (TutorialKey, SubsectionNodeId) REFERENCES [content].[Subsection] (TutorialKey, NodeId),
    CONSTRAINT CK_QuizQuestion_Owner CHECK ((QuizId IS NULL AND SubsectionNodeId IS NOT NULL) OR (QuizId IS NOT NULL AND SubsectionNodeId IS NULL)),
    CONSTRAINT CK_QuizQuestion_Kind CHECK (Kind IN ('single', 'multiple', 'trueFalse', 'output', 'bug'))
);
