-- No foreign key to content, so reloading the content never touches saved progress.
CREATE TABLE [reader].[InterviewRating]
(
    ReaderId    int          NOT NULL,
    TutorialKey varchar(20)  NOT NULL,
    QuestionId  varchar(40)  NOT NULL,
    Rating      varchar(10)  NOT NULL,
    UpdatedAt   datetime2(0) NOT NULL CONSTRAINT DF_InterviewRating_UpdatedAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_InterviewRating PRIMARY KEY (ReaderId, TutorialKey, QuestionId),
    CONSTRAINT FK_InterviewRating_Reader FOREIGN KEY (ReaderId) REFERENCES [reader].[Reader] (ReaderId),
    CONSTRAINT CK_InterviewRating_Rating CHECK (Rating IN ('known', 'review'))
);
