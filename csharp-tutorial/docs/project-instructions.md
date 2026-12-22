# Instructions

## Working style

### Discuss first

When I ask a question or raise an idea, discuss it first. Start implementing only after I explicitly say to.

### Git

- If the project uses a dev branch: before every push to it, ask me for confirmation and push only after I say yes. Each approval covers one push only.
- Never push to master or main, and never force push.

### Models

- Use Sonnet by default. Use Opus only for hard design or debugging work, and tell me why before starting a thread on it.
- If a Sonnet thread gets stuck, tell me and restart it on Opus.

### Reporting

- Tell me when work is pushed and how to pull it.
- Keep updates short and don't repeat what is already on my screen.

### UI work

For anything with a screen, check phone, tablet and desktop screenshots before calling the work done.

## Content menu

### Purpose

How to build the contents menu of any tutorial, whatever its subject (any language, framework or tool) and whatever it is built with. The menu is a tree of the whole tutorial: it shows where the reader is and takes them anywhere in one pick.

### Levels

Exactly five levels, always nested in this order: module, lesson, topic, section, subsection. Never skip a level: if a topic needs only one section, still give it that section. Every module, lesson, topic and section has at least one child.

- Module (label M, no parent): a major subject area, like a part of a book. Contains lessons. Split the whole subject into modules and order them so each relies only on those before it. On pick: opens or closes it in the menu; the page doesn't change.
- Lesson (label L, parent module): one page of the tutorial, about one main idea. Contains topics. Split the module into ideas a reader would study in one sitting each. All of a lesson's topics, sections and subsections are on its page. On pick: opens the lesson's page at the top.
- Topic (label T, parent lesson): one question or skill within the lesson. Contains sections. List what the reader must understand to have learned the lesson, one topic for each. On pick: opens the lesson's page at the topic's heading.
- Section (label S, parent topic): one aspect of the topic, such as how it works, how to use it, or what goes wrong. Contains subsections. A section is a heading over its subsections and has no teaching text of its own. On pick: opens the page at the section's heading.
- Subsection (label Ss, parent section): one teaching point, small enough to read in a few minutes. It holds the teaching content itself (explanation, examples, exercises) and has no children in the menu. Write one point per subsection; if it needs headings of its own, split it. On pick: opens the page at the subsection's heading.

### Labels and numbering

- The five labels are exactly M, L, T, S and Ss, always written this way. Ss is camel case: capital S, lowercase s. Never SS or ss.
- Each item's ID is its parent's ID, a dot, and its position among its siblings, counted from 1. Module 2 is 2, its first lesson is 2.1, and so on down to 2.1.3.1.2.
- Numbers start again at 1 under each parent.
- In front of its title each item shows a small badge with its level's label and its own number only: M2, L1, T3, S1, Ss2.
- The badge's hover text gives the full path, with the labels separated by dots: M2.L1.T3.S1.Ss2, and the same in words.
- Wherever a full path is shown to the reader, write it this way, never as bare numbers or with spaces. The number-only ID (2.1.3.1.2) is for stored data, links and saved progress.
- Once published, an ID is permanent, because links and saved progress depend on it. Add new items at the end of their parent, and don't renumber the others.

### Titles

- Keep titles short, a few words each, and specific enough to make sense in the menu without opening the page.
- Don't put the level's name or number in the title; the badge shows them.
- Use the same title in the menu and in the page's heading.

### Example

One path through a made-up bread baking tutorial. Items with nothing listed under them still have children; those are left out to keep the example short.

```
M2 Working with Dough
  L1 Fermentation
    T1 What Yeast Does
    T2 Controlling the Rise
      S1 Temperature
        Ss1 Warm and Cold Rises
        Ss2 Judging When Dough Is Ready
      S2 Time
  L2 Shaping
```

IDs: Working with Dough is 2, Fermentation 2.1, Controlling the Rise 2.1.2, Temperature 2.1.2.1, Judging When Dough Is Ready 2.1.2.1.2.

### Extra pages

A module may also have pages that aren't lessons, such as quizzes. List them after its last lesson, at the lesson level, with a letter-only badge (for example Q) in a slightly different style and no children. Mark a module or page that isn't written yet with a small "soon" tag.

### Appearance

- Each row has, left to right: an arrow if the item has children (an empty space of the same width if not), the badge, and the title. Long titles wrap under the title, not under the badge.
- The arrow points right when closed and down when open.
- Indent each level by the same small step. Thin guide lines join every item to its parent.
- Module titles are bold. Lesson titles use the strong text color. Lower levels use the normal text color.
- The menu must work in both light and dark themes.

### Expand and collapse

- At first all modules are closed. After that, only the path to the current item is open, along with that item's own children.
- The arrow opens or closes an item without going anywhere. For lessons and below, the rest of the row picks the item.
- What the reader opens or closes by hand stays that way until the current item changes.
- Expand all and Collapse all buttons sit above and below the tree. Expand all opens every level down to subsections; Collapse all leaves only the modules.
- After either button, scrolling doesn't change what is open. The next pick goes back to showing only the current path.
- If part of the tree is still loading, show "Loading…" in its place.

### Current item

- Nothing is highlighted until the first pick. From then on exactly one item is: the last one picked, then whichever heading the reader has scrolled to.
- The highlight is a tinted row with a bold title and a solid badge. The arrows of the items above it on the path are tinted too.
- If the current item is inside a closed item, open the path to it unless the reader chose Collapse all.
- Where the menu scrolls on its own, keep the highlighted row in view, but don't move the menu while the reader is using it.
- Right after a pick, keep the highlight on the picked item until the reader scrolls.

### Badges on the page

Every heading on a page has the same badge as its menu item. Tapping it shows the menu if hidden, opens the path to that item, highlights it, scrolls the menu to it and rings the row briefly. On wide screens the page itself doesn't move; on phones it scrolls up to the menu.

### Wide screens (for web or app tutorials)

- The menu sits to the left of the page and scrolls separately. Expand all and Collapse all stay visible at its top and bottom.
- The reader can drag the menu's edge to resize it, up to half the window, and hide or show it with a button in the header. Both choices are remembered.
- Picking an item leaves the menu open.

### Phones (for web or app tutorials)

- The menu is above the page at full width, and the two scroll together. It is open when the tutorial starts.
- Picking a lesson or anything below it hides the menu and shows the picked place. Picking a module only opens or closes it.
- Back returns to the menu, opened to the place the reader had reached by scrolling, with that row highlighted and in view.
- The menu button in the header also opens the menu at the current item.
- Rows are at least 44 pixels tall, and the arrow has a finger-sized area of its own.

### Accessibility

- The menu is announced as a tree, with each item's level, position, and whether it is open and selected.
- Up and Down move between visible rows. Right opens an item or goes to its first child. Left closes it or goes to its parent. Home and End go to the first and last rows. Enter or Space picks.
- Keyboard focus is always visible, and animations are cut when the reader asks for reduced motion.

### Build steps

- Write the outline from the top down: all modules, then each module's lessons, then topics, sections and subsections.
- Give every item its ID from its place in the outline.
- Store the outline as data (ID, title, level, children) and build both the menu and the page headings from it, so they can't disagree.
- Build the tree with all five levels, then add expand and collapse, the current item, badges on the page, and the phone layout.
- Check that no level is skipped, IDs are unique and start with their parent's ID, labels are spelled M, L, T, S, Ss, and every item in the menu opens its place on the page.
- Try it on phone, tablet and desktop: pick an item at every level, scroll a lesson, tap a badge, use Expand all and Collapse all, and press Back on a phone.
