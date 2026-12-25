-- The teaching content of a subsection, with its one exercise.
CREATE TABLE [content].[Subsection]
(
    TutorialKey    varchar(20)   NOT NULL,
    NodeId         varchar(30)   NOT NULL,
    Explanation    nvarchar(max) NOT NULL,
    IsBasic        bit           NOT NULL CONSTRAINT DF_Subsection_IsBasic DEFAULT 0,
    ExercisePrompt nvarchar(max) NOT NULL,
    StarterCode    nvarchar(max) NOT NULL,
    CONSTRAINT PK_Subsection PRIMARY KEY (TutorialKey, NodeId),
    CONSTRAINT FK_Subsection_Node FOREIGN KEY (TutorialKey, NodeId) REFERENCES [content].[Node] (TutorialKey, NodeId)
);
