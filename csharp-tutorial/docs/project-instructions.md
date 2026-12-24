# Instructions

## Working style

### Discuss first

- When I ask a question or raise an idea, answer it and restate it in one line. Then ask me "Implement or discuss further?" before starting any work, on a decision card with those two options. Start implementing only after I choose Implement or say so in words. Act at once on clear commands.
- After I choose Implement, ask a second question on a decision card with two options: "Deploy right away" or "Ask before deploying". With "Deploy right away", that task's work may be pushed to dev without asking again. With "Ask before deploying", ask me before every push.

### Git

- If the project uses a dev branch: before every push to it, ask me for confirmation and push only after I say yes, unless I chose "Deploy right away" for that task. Each approval covers one push only.
- Show the push question under the end of the message that goes with it, not as a separate post.
- When asking to push a change that has a screen, attach brief phone, tablet and desktop screenshots of it to the question.
- Never push to master or main, and never force push.

### Models

- Use Sonnet by default. Use Opus only for hard design or debugging work, and tell me why before starting a thread on it.
- If a Sonnet thread gets stuck, tell me and restart it on Opus.

### Reporting

- Tell me when work is pushed and how to pull it.
- Keep updates short and don't repeat what is already on my screen.

### UI work

For anything with a screen, check phone, tablet and desktop screenshots before calling the work done.

### Previews

- Show one example, not several variants.
- Preview on a phone first, where sizing matters most. Tablet and desktop follow the same logic.
- Send separate images, each clearly labelled, such as BEFORE (phone) and AFTER (phone). Don't combine several screenshots in one image.

## Content

### Text format

- Write explanations in short paragraphs.
- Use "- " lists, and "1. " lists for steps.
- Put key terms in bold.

### Code order

- Order every code example and piece of quiz code, in any language, so it reads from top to bottom: declarations first, then the steps that run.
- In C#, types come first, then class Program with its helper methods and an explicit Main. Keep top-level statements only where the example is about them.
- React and TypeScript follow the same order: declarations first, then what runs.

### Code wrapping

- Never split a word across lines in code, output, type definitions, examples or exercises. Move the whole word to the next line.
- A word wider than its box scrolls sideways.

### Cross references

- Every reference to another module, lesson, topic, section or subsection is written as its badge path, such as M9 or M9.L3, never as "9.3" or "lesson 9.3". The app makes it a link.
- npm run validate:content fails on a reference written any other way.

### Type definitions

- Each topic lists the types it uses once, in a "Type definitions" area at the top of its page.
- The area and each type in it start closed.
- A type named in the text is a bold link to its definition. The link opens the area and the type, scrolls to it and offers a "Back to Ss…" button.
- A member named with its type, such as Enumerable.Repeat, links to its line in the definition.
- A method named on its own, such as TryPop, links the same way when the code, titles or nearby text show which type it belongs to.
- Show a type with up to about 40 members in full. Group a bigger one by purpose and keep every method name; don't cut it off with "other members".
- Each definition has its own Discuss button.

## Reading tools

### Discuss with claude

- Discuss is shown as a speech-bubble icon.
- Its menu has Ask a Question on top, on examples, exercises, type definitions and subsections.
- An example or exercise sends its code.
- A subsection doesn't send its text. It sends one line naming the tutorial and the path from module to subsection, with each title.

### Subsection header

- The header stays in view while the subsection is read.
- Tapping its label, such as Ss1, opens the contents menu at that item.
- Tapping the title scrolls to the top of the subsection.
- Every subsection shows "Skip if you know this" just below the header. It goes to what comes next; the tutorial's last subsection has none.

### Listen

- Every subsection with text can be read aloud, with play, pause and stop.
- Code is never read. Narration goes on to the next subsection and stops at the end of the topic page.

### Search

- Search sits between Home and Options and searches the current tutorial only.
- Options: match case, whole word, exact phrase or any word, where to look, code examples and regular expression.

### Update history

- Options has an Update history tab, newest first, built from the git log on each deploy.
- End the message of every commit a reader would notice with a line "History-Title: plain words", optionally followed by "History-Detail:". "History-Title: none" leaves a commit out.

### Update pending

- When a new version is deployed, an open page adds "(update pending)" to its tab title. Refreshing clears it.
- The notice is pushed to the page, with no timer, and only the active tab stays connected. Without the setup in api/README.md, a page checks only when the reader returns to its tab.

## Content menu

### Purpose

How to build the contents menu of any tutorial, whatever its subject and whatever it is built with. The menu is a tree of the whole tutorial: it shows where the reader is and takes them anywhere in one pick.

### Levels

#### Rule

Exactly five levels, always nested in this order: module, lesson, topic, section, subsection. Never skip a level: if a topic needs only one section, still give it that section. Every module, lesson, topic and section has at least one child.

#### Module

##### Prefix

M

##### Parent

none

##### Is

A major subject area of the tutorial, like a part of a book.

##### Contains

Lessons

##### Build

Split the whole subject into modules and order them so each one relies only on those before it.

##### On pick

Opens or closes it in the menu; the page doesn't change.

#### Lesson

##### Prefix

L

##### Parent

module

##### Is

One main idea, shown as a short overview page with the lesson goal, the list of its topics and a Start button.

##### Contains

Topics

##### Build

Split the module into ideas a reader would study in one sitting each.

##### On pick

Opens the lesson's overview page.

#### Topic

##### Prefix

T

##### Parent

lesson

##### Is

One question or skill within the lesson, and one page of the tutorial. The page holds the topic's sections and subsections, then its quizzes and interview questions.

##### Contains

Sections

##### Build

List what the reader must understand to have learned the lesson, one topic for each.

##### On pick

Opens the topic's page at the top.

#### Section

##### Prefix

S

##### Parent

topic

##### Is

One aspect of the topic, such as how it works, how to use it, or what goes wrong.

##### Contains

Subsections

##### Build

Group the topic's teaching points by aspect. A section is a heading over its subsections and has no teaching text of its own.

##### On pick

Opens the topic's page at the section's heading.

#### Subsection

##### Prefix

Ss

##### Parent

section

##### Is

One teaching point, small enough to read in a few minutes.

##### Contains

The teaching content itself: explanation, examples, exercises. It has no children in the menu.

##### Build

Write one point per subsection. If it needs headings of its own, split it into several subsections.

##### On pick

Opens the topic's page at the subsection's heading.

### Pages and navigation

- One page per topic, plus one overview page per lesson. Modules have no page.
- At the end of every page, a Next button on the right goes to the next page in this order: lesson overview, its topics in order, then the next lesson's overview, then the next module's first lesson overview. A Previous button on the left goes back the same way. Hide Previous on the first page and Next on the last.
- Buttons name the destination with its badge and title, and are at least 44 pixels tall.

### Quizzes and interview questions

- Every topic has its own quizzes and its own interview questions, held in two separate windows, one for Quiz and one for Interview Questions. They don't sit inline in the teaching text.
- About 2 quiz questions per subsection (at least 6 per topic), and 5 interview questions per topic with short model answers. Mix question types: multiple choice, predict the output, spot the bug.
- Every question is labelled with the section or subsection it tests (badge and title). Tapping the label jumps to that place in the content.
- At the end of each subsection that has related questions, show a Quiz button and an Interview button, labelled just "Quiz" and "Interview" and kept on one line even on a phone. They open the window at those questions. Section headings do not get these buttons.
- At the end of each section and subsection, show a button named with its badge, such as "Back to Ss1", that scrolls up to its top.
- A topic page has Quiz and Interview buttons under its title, and at its end a Quiz button and an Interview Questions button that open the full windows.
- Each window has a Back button at the top and at the bottom, named with the badge it returns to, such as "Back to Ss2" or "Back to T1". It returns to the exact place the reader came from.
- A wrong quiz answer can be tried again on its own, and so can an interview question. The score counts first answers.
- In the menu, show them under their topic with the labels Q and IQ and no children. Mark ones not written yet with a small "soon" tag.

### Labels and numbering

- The five labels are exactly M, L, T, S and Ss, always written this way. Ss is camel case: capital S, lowercase s. Never SS or ss.
- Each item's ID is its parent's ID, a dot, and its position among its siblings, counted from 1. Module 2 is 2, its first lesson is 2.1, and so on down to 2.1.3.1.2.
- Numbers start again at 1 under each parent.
- In front of its title each item shows a small badge with its level's prefix and its own number only: M2, L1, T3, S1, Ss2.
- The badge's hover text gives the full path, with the labels separated by dots: M2.L1.T3.S1.Ss2, and the same in words.
- Wherever a full path is shown to the reader, write it this way, never as bare numbers or with spaces. The number-only ID (2.1.3.1.2) is for stored data, links and saved progress.
- Once published, an ID is permanent, because links and saved progress depend on it. Add new items at the end of their parent, and don't renumber the others.

### Titles

- Keep titles short, a few words each, and specific enough to make sense in the menu without opening the page.
- Don't put the level's name or number in the title; the badge shows them.
- Use the same title in the menu and in the page's heading.

### Example

#### Note

One path through a made-up bread baking tutorial. Items with nothing listed under them still have children; those are left out to keep the example short.

#### Menu

```
M2 Working with Dough
    L1 Fermentation
        T1 What Yeast Does
        T2 Controlling the Rise
            S1 Temperature
                Ss1 Warm and Cold Rises
                Ss2 Judging When Dough Is Ready
            S2 Time
            Q Quiz
            IQ Interview Questions
    L2 Shaping
```

#### Ids

##### Working with dough

2

##### Fermentation

2.1

##### Controlling the rise

2.1.2

##### Temperature

2.1.2.1

##### Judging when dough is ready

2.1.2.1.2

### Extra pages

A module may also have pages that aren't lessons. List them after its last lesson, at the lesson level, with a letter-only badge in a slightly different style and no children. Mark a module or page that isn't written yet with a small "soon" tag.

### Appearance

- Each row has, from left to right: an arrow if the item has children (an empty space of the same width if not), the badge, and the title. Long titles wrap under the title, not under the badge.
- The arrow points right when the item is closed and down when it is open.
- Indent each level by the same small step. Thin guide lines join every item to its parent.
- Module titles are bold. Lesson titles are in the strong text color. Lower levels use the normal text color.
- The menu must work in both light and dark themes.

### Expand and collapse

- At first all modules are closed. After that, only the path to the current item is open, along with that item's own children; everything else is closed.
- The arrow opens or closes an item without going anywhere. For lessons and below, the rest of the row picks the item.
- What the reader opens or closes by hand stays that way until the current item changes.
- Expand all and Collapse all buttons are both above and below the tree. Expand all opens every level down to subsections; Collapse all leaves only the modules.
- After either button, scrolling the page doesn't change what is open. The next pick goes back to showing only the current path.
- If part of the tree is still loading, show "Loading…" in its place.

### Current item

- Nothing is highlighted until the first pick. From then on exactly one item is: the last one picked, then whichever heading the reader has scrolled to.
- The highlight is a tinted row with a bold title and a solid badge. The arrows of the items above it on the path are tinted too.
- If the current item is inside a closed item, open the path to it unless the reader chose Collapse all.
- Where the menu scrolls on its own, keep the highlighted row in view, but don't move the menu while the reader is using it.
- Right after a pick, keep the highlight on the picked item until the reader scrolls.

### Badges on the page

Every heading on a page has the same badge as its menu item. Tapping it shows the menu if it is hidden, opens the path to that item, highlights it, scrolls the menu to it and rings the row briefly. On wide screens the page itself doesn't move; on phones it scrolls up to the menu.

### Wide screens

- The menu sits to the left of the page and scrolls separately. Expand all and Collapse all stay visible at its top and bottom.
- The reader can drag the menu's edge to resize it, up to half the window, and hide or show it with a button in the header. Both choices are remembered.
- Picking an item leaves the menu open.

### Phones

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
- Build the tree with all five levels, then add expand and collapse, the current item, badges on the page, the Next and Previous buttons, the quiz and interview windows and their buttons, and the phone layout.
- Check that no level is skipped, IDs are unique and start with their parent's ID, labels are spelled M, L, T, S, Ss, and every item in the menu opens its place on the page.
- Try it on phone, tablet and desktop: pick an item at every level, scroll a topic, tap a badge, use Expand all and Collapse all, use Next and Previous across a lesson and a module, open the quiz and interview windows from a subsection and from the end of the topic and come back, and press Back on a phone.
