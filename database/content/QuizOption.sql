CREATE TABLE [content].[QuizOption]
(
    TutorialKey varchar(20)   NOT NULL,
    QuestionId  varchar(40)   NOT NULL,
    Position    int           NOT NULL,
    Text        nvarchar(max) NOT NULL,
    IsCorrect   bit           NOT NULL,
    CONSTRAINT PK_QuizOption PRIMARY KEY (TutorialKey, QuestionId, Position),
    CONSTRAINT FK_QuizOption_Question FOREIGN KEY (TutorialKey, QuestionId) REFERENCES [content].[QuizQuestion] (TutorialKey, QuestionId)
);
