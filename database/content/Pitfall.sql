CREATE TABLE [content].[Pitfall]
(
    TutorialKey varchar(20)   NOT NULL,
    NodeId      varchar(30)   NOT NULL,
    Position    int           NOT NULL,
    Text        nvarchar(max) NOT NULL,
    CONSTRAINT PK_Pitfall PRIMARY KEY (TutorialKey, NodeId, Position),
    CONSTRAINT FK_Pitfall_Subsection FOREIGN KEY (TutorialKey, NodeId) REFERENCES [content].[Subsection] (TutorialKey, NodeId)
);
