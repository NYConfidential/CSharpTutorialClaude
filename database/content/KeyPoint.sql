CREATE TABLE [content].[KeyPoint]
(
    TutorialKey varchar(20)   NOT NULL,
    QuestionId  varchar(40)   NOT NULL,
    Position    int           NOT NULL,
    Text        nvarchar(max) NOT NULL,
    CONSTRAINT PK_KeyPoint PRIMARY KEY (TutorialKey, QuestionId, Position),
    CONSTRAINT FK_KeyPoint_Question FOREIGN KEY (TutorialKey, QuestionId) REFERENCES [content].[InterviewQuestion] (TutorialKey, QuestionId)
);
