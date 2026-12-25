-- No foreign key to content, so reloading the content never touches saved progress.
CREATE TABLE [reader].[ShowChoice]
(
    ReaderId    int          NOT NULL,
    TutorialKey varchar(20)  NOT NULL,
    BoxId       varchar(60)  NOT NULL,
    IsShown     bit          NOT NULL,
    Revision    int          NOT NULL,
    UpdatedAt   datetime2(0) NOT NULL CONSTRAINT DF_ShowChoice_UpdatedAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_ShowChoice PRIMARY KEY (ReaderId, TutorialKey, BoxId),
    CONSTRAINT FK_ShowChoice_Reader FOREIGN KEY (ReaderId) REFERENCES [reader].[Reader] (ReaderId)
);
