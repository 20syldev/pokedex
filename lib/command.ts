// Name of the window event that asks the command palette to open
export const COMMAND_EVENT = "pokedex:command-open";

/**
 * Asks the command palette to open, from any button of the page.
 *
 * The palette listens on the window, so the caller does not need to know where it is mounted.
 */
export function openCommandPalette(): void {
    window.dispatchEvent(new Event(COMMAND_EVENT));
}
