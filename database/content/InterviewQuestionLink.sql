-- The places a question tests; the first is its label on the page.
CREATE TABLE [content].[InterviewQuestionLink]
(
    TutorialKey varchar(20) NOT NULL,
    QuestionId  varchar(40) NOT NULL,
    Position    int         NOT NULL,
    NodeId      varchar(30) NOT NULL,
    CONSTRAINT PK_InterviewQuestionLink PRIMARY KEY (TutorialKey, QuestionId, Position),
    CONSTRAINT FK_InterviewQuestionLink_Question FOREIGN KEY (TutorialKey, QuestionId) REFERENCES [content].[InterviewQuestion] (TutorialKey, QuestionId),
    CONSTRAINT FK_InterviewQuestionLink_Node FOREIGN KEY (TutorialKey, NodeId) REFERENCES [content].[Node] (TutorialKey, NodeId)
);
