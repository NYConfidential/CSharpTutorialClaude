-- The places a question tests; the first is its label on the page.
CREATE TABLE [content].[QuizQuestionLink]
(
    TutorialKey varchar(20) NOT NULL,
    QuestionId  varchar(40) NOT NULL,
    Position    int         NOT NULL,
    NodeId      varchar(30) NOT NULL,
    CONSTRAINT PK_QuizQuestionLink PRIMARY KEY (TutorialKey, QuestionId, Position),
    CONSTRAINT FK_QuizQuestionLink_Question FOREIGN KEY (TutorialKey, QuestionId) REFERENCES [content].[QuizQuestion] (TutorialKey, QuestionId),
    CONSTRAINT FK_QuizQuestionLink_Node FOREIGN KEY (TutorialKey, NodeId) REFERENCES [content].[Node] (TutorialKey, NodeId)
);
