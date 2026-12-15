import { useEffect } from "react";

/**
 * Replaces the document title while a view is mounted, for states the static metadata cannot know.
 *
 * The previous title is restored on cleanup, so leaving the state brings the page title back.
 *
 * @param title - Full title to show, or null to keep the title of the page metadata
 */
export function useDocumentTitle(title: string | null): void {
    useEffect(() => {
        if (title === null) return;

        const previous = document.title;

        document.title = title;

        return () => {
            document.title = previous;
        };
    }, [title]);
}
