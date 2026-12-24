import type { MenuItem } from "../curriculum/menuTree";
import type { Matcher } from "./matcher";
import { type Field, FIELDS, type Passage } from "./searchIndex";
import type { SearchOptions } from "./searchSlice";

/** A menu item that matches. */
export interface Hit {
    id: string;
    /** The best place in it that matches. */
    field: Field;
    /** The deep-link path to go to, when not the item itself. */
    anchor?: string;
}

function looksAt(field: Field, options: SearchOptions): boolean {
    switch (field) {
        case "title":
            return true;
        case "text":
            return options.areas.text;
        case "type":
            return options.areas.types;
        case "code":
            return options.code;
        default:
            return options.areas[field];
    }
}

/** The matching items, in the menu's order. */
export function findHits(items: MenuItem[], passages: Map<string, Passage[]>[], matcher: Matcher, options: SearchOptions): Hit[] {
    const found = new Map<string, Hit>();
    const rank = (field: Field) => FIELDS.indexOf(field);

    for (const map of passages) {
        for (const [id, list] of map) {
            for (const passage of list) {
                const best = found.get(id);

                if (
                    (!best || rank(passage.field) < rank(best.field)) &&
                    looksAt(passage.field, options) &&
                    // The code of a quiz or interview question counts only when those are searched.
                    (passage.field !== "code" || practiceAllowed(id, options)) &&
                    matcher.test(passage.text)
                ) {
                    found.set(id, { id, field: passage.field, anchor: passage.anchor });
                }
            }
        }
    }

    const hits: Hit[] = [];

    function walk(item: MenuItem) {
        if (matcher.test(item.title)) {
            hits.push({ id: item.id, field: "title" });
        } else {
            const hit = found.get(item.id);

            if (hit) {
                hits.push(hit);
            }
        }

        item.children.forEach(walk);
    }

    items.forEach(walk);
    return hits;
}

function practiceAllowed(id: string, options: SearchOptions): boolean {
    if (id.endsWith(".quizzes")) {
        return options.areas.quizzes;
    }

    return !id.endsWith(".interview") || options.areas.interview;
}
