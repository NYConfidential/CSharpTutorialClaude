/**
 * Copies without the clipboard API, which browsers offer only on https and localhost, not on a phone that opens the
 * dev server by its network address. The text field goes next to the button, because an open window keeps focus inside.
 */
function copyWithTextField(text: string, button: HTMLButtonElement): boolean {
    const field = document.createElement("textarea");
    field.value = text;
    field.readOnly = true;
    field.className = "visually-hidden";
    // The class collapses white space, which would lose the line breaks and indentation in the copy.
    field.style.whiteSpace = "pre";
    button.after(field);
    field.select();
    try {
        return document.execCommand("copy");
    } catch {
        return false;
    } finally {
        field.remove();
        button.focus({ preventScroll: true });
    }
}

export async function copyText(text: string, button: HTMLButtonElement): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        return copyWithTextField(text, button);
    }
}
