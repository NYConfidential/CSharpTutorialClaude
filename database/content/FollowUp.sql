CREATE TABLE [content].[FollowUp]
(
    TutorialKey varchar(20)   NOT NULL,
    QuestionId  varchar(40)   NOT NULL,
    Position    int           NOT NULL,
    Question    nvarchar(max) NOT NULL,
    Answer      nvarchar(max) NOT NULL,
    CONSTRAINT PK_FollowUp PRIMARY KEY (TutorialKey, QuestionId, Position),
    CONSTRAINT FK_FollowUp_Question FOREIGN KEY (TutorialKey, QuestionId) REFERENCES [content].[InterviewQuestion] (TutorialKey, QuestionId)
);
