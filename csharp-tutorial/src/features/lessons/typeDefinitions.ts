/**
 * The library types' definitions, kept once for each tutorial in types.json however many subsections declare them,
 * and filled into a module's declarations when it is loaded.
 */

import { fetchJson } from "../../app/content";
import type { ContentNode, ModuleContent, TypeDeclaration } from "../../types/lesson";

/** Each definition's code, keyed by namespace and type, e.g. "System.Linq.Enumerable". */
type Definitions = Record<string, string>;

let request: Promise<Definitions> | null = null;

export function fetchDefinitions(): Promise<Definitions> {
    // A failed request is forgotten, so loading the module again tries again.
    request ??= fetchJson<Definitions>("types.json").catch((error: unknown) => {
        request = null;
        throw error;
    });
    return request;
}

/** A declaration's key in types.json and descriptions.json. */
export function definitionKey({ namespace, type }: TypeDeclaration): string {
    return namespace ? `${namespace}.${type}` : type;
}

function fill(node: ContentNode, definitions: Definitions) {
    if (node.level !== "subsection") {
        node.children.forEach((child) => fill(child, definitions));
        return;
    }

    for (const declaration of node.declarations ?? []) {
        const code = definitions[definitionKey(declaration)];
        declaration.code = code ?? declaration.code ?? "";
    }
}

/** The module, just read from its file, with the code of each of its declarations. */
export function fillDefinitions(content: ModuleContent, definitions: Definitions): ModuleContent {
    fill(content, definitions);
    return content;
}
