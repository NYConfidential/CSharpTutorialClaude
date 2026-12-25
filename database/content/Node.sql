-- One place in a contents menu. Level: 1 module, 2 lesson, 3 topic, 4 section, 5 subsection.
CREATE TABLE [content].[Node]
(
    TutorialKey  varchar(20)    NOT NULL,
    NodeId       varchar(30)    NOT NULL,
    ParentNodeId varchar(30)    NULL,
    Level        tinyint        NOT NULL,
    SortOrder    int            NOT NULL,
    Title        nvarchar(200)  NOT NULL,
    -- A lesson's goal, shown on its overview page.
    Goal         nvarchar(1000) NULL,
    CONSTRAINT PK_Node PRIMARY KEY (TutorialKey, NodeId),
    CONSTRAINT FK_Node_Tutorial FOREIGN KEY (TutorialKey) REFERENCES [content].[Tutorial] (TutorialKey),
    CONSTRAINT FK_Node_Parent FOREIGN KEY (TutorialKey, ParentNodeId) REFERENCES [content].[Node] (TutorialKey, NodeId),
    CONSTRAINT CK_Node_Level CHECK (Level BETWEEN 1 AND 5),
    -- Only a module has no parent.
    CONSTRAINT CK_Node_Parent CHECK ((Level = 1 AND ParentNodeId IS NULL) OR (Level > 1 AND ParentNodeId IS NOT NULL))
);
GO
CREATE INDEX IX_Node_Parent ON [content].[Node] (TutorialKey, ParentNodeId, SortOrder);
