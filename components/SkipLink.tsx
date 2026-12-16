/**
 * Skip link, the first focusable element of every page, that jumps to the main landmark.
 *
 * Hidden until focused, then pinned to the top left above any sticky bar.
 */
export function SkipLink() {
    return (
        <a
            href="#main"
            className="sr-only z-100 rounded-full bg-foreground px-5 py-3 text-sm font-semibold text-background focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-5 focus:py-3 focus:animate-in focus:fade-in-0 focus:slide-in-from-top-4"
        >
            Aller au contenu principal
        </a>
    );
}
