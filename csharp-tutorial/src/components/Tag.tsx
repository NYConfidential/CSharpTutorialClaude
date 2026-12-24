import { cloneElement, createContext, type ReactElement, use } from "react";

/** The dotted path of the tags around the part being rendered. */
const TagPath = createContext("");

/**
 * Marks a part of the app for debugging: its element gets data-component="App.CurriculumTree.LevelLabel", the parent's
 * path and then this name, as seen in the browser's Elements tab and React DevTools, on the live site too. The path
 * follows what renders what, so it stays right when a component moves. A component that nests itself, such as a menu
 * item inside a menu item, is named once. Around a fragment or another component it adds its name to the path only.
 *
 * Names are listed in docs/component-tags.md.
 */
export function Tag({ name, children }: { name: string; children: ReactElement }) {
    const parent = use(TagPath);
    const nested = parent === name || parent.endsWith(`.${name}`);
    const path = !parent ? name : nested ? parent : `${parent}.${name}`;

    return (
        <TagPath value={path}>
            {typeof children.type === "string"
                ? cloneElement(children as ReactElement<{ "data-component": string }>, { "data-component": path })
                : children}
        </TagPath>
    );
}
