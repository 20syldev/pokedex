// Pause after which the letters typed in a list start a new search, in milliseconds
export const TYPE_AHEAD_MS = 500;

/**
 * Reduces a text to what a search compares: no accents, no capitals.
 *
 * @param text - Any text
 * @returns The bare text
 */
function fold(text: string): string {
    return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/**
 * Gives the option an arrow, Home or End key leads to. The ends do not wrap, like a native list.
 *
 * @param current - Index of the focused option
 * @param key - Key pressed, as in KeyboardEvent.key
 * @param count - Number of options
 * @returns The index to focus, or null when the key does not move
 */
export function moveOption(current: number, key: string, count: number): number | null {
    if (key === "ArrowDown") return Math.min(current + 1, count - 1);

    if (key === "ArrowUp") return Math.max(current - 1, 0);

    if (key === "Home") return 0;

    if (key === "End") return count - 1;

    return null;
}

/**
 * Finds the option whose label starts with the typed letters, ignoring accents and capitals.
 *
 * One letter pressed again and again cycles through the options that start with it.
 *
 * @param labels - Labels of the options, in order
 * @param current - Index of the focused option
 * @param typed - Letters typed since the last pause
 * @returns The index to focus, or null when nothing matches
 */
export function matchOption(
    labels: readonly string[],
    current: number,
    typed: string,
): number | null {
    const text = fold(typed);
    const repeated = [...text].every((letter) => letter === text[0]);
    const needle = repeated ? text.slice(0, 1) : text;
    const start = repeated ? current + 1 : current;

    for (let step = 0; step < labels.length; step += 1) {
        const index = (start + step) % labels.length;

        if (needle !== "" && fold(labels[index]).startsWith(needle)) return index;
    }

    return null;
}
