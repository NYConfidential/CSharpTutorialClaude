-- One tutorial, from src/app/tutorials.json and the top of its curriculum.json.
CREATE TABLE [content].[Tutorial]
(
    TutorialKey       varchar(20)    NOT NULL,
    SortOrder         int            NOT NULL,
    Title             nvarchar(200)  NOT NULL,
    Description       nvarchar(1000) NOT NULL,
    CodeLanguage      varchar(20)    NOT NULL,
    TopicPractice     bit            NOT NULL CONSTRAINT DF_Tutorial_TopicPractice DEFAULT 0,
    CurriculumVersion int            NOT NULL,
    CurriculumTitle   nvarchar(200)  NOT NULL,
    PromptAudience    nvarchar(1000) NOT NULL,
    PromptSubject     nvarchar(200)  NOT NULL,
    PromptStack       nvarchar(200)  NOT NULL,
    PromptCosts       nvarchar(500)  NOT NULL,
    CONSTRAINT PK_Tutorial PRIMARY KEY (TutorialKey)
);
