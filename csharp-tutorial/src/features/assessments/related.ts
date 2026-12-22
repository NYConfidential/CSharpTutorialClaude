/** Whether a question is about this section or subsection, going by the first place it names. */
export function isAbout(relatedIds: string[], id: string): boolean {
    const [first] = relatedIds;
    return first === id || (first?.startsWith(`${id}.`) ?? false);
}
