import { useEffect } from "react";

/**
 * Keeps the document title to a text written by the page, over the one of its static metadata.
 *
 * The metadata is French and Next writes it again on navigation, so the head is watched and the
 * title put back whenever something else changes it. Only one caller may be mounted at a time.
 *
 * @param title - Full title to show
 */
export function useDocumentTitle(title: string): void {
    useEffect(() => {
        const apply = () => {
            if (document.title !== title) document.title = title;
        };
        const observer = new MutationObserver(apply);

        apply();
        observer.observe(document.head, { subtree: true, childList: true, characterData: true });

        return () => observer.disconnect();
    }, [title]);
}
