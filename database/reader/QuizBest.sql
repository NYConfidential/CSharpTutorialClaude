-- No foreign key to content, so reloading the content never touches saved progress.
CREATE TABLE [reader].[QuizBest]
(
    ReaderId    int          NOT NULL,
    TutorialKey varchar(20)  NOT NULL,
    QuizId      varchar(40)  NOT NULL,
    Correct     int          NOT NULL,
    Total       int          NOT NULL,
    UpdatedAt   datetime2(0) NOT NULL CONSTRAINT DF_QuizBest_UpdatedAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_QuizBest PRIMARY KEY (ReaderId, TutorialKey, QuizId),
    CONSTRAINT FK_QuizBest_Reader FOREIGN KEY (ReaderId) REFERENCES [reader].[Reader] (ReaderId),
    CONSTRAINT CK_QuizBest_Score CHECK (Correct BETWEEN 0 AND Total)
);
