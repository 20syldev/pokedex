import { useSyncExternalStore } from "react";

/**
 * Subscribes to nothing: the platform never changes while the page is open.
 *
 * @returns A no-op unsubscribe function
 */
function subscribe(): () => void {
    return () => {};
}

/**
 * Reads whether the visitor is on an Apple platform, to show Cmd instead of Ctrl in shortcut hints.
 *
 * @returns True on macOS and iOS, false on the server and everywhere else
 */
function readIsMac(): boolean {
    return /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

/**
 * Tells whether the shortcut modifier shown to the visitor is Cmd (Apple platforms) or Ctrl.
 *
 * @returns True on Apple platforms once hydrated, false during server render and hydration
 */
export function useIsMac(): boolean {
    return useSyncExternalStore(subscribe, readIsMac, () => false);
}
