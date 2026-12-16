"use client";

import { useEffect, useRef } from "react";

import { Cell } from "@/components/collection/Cell";
import { Button } from "@/components/ui/button";
import { collectionStore } from "@/hooks/useCollection";
import { useI18n } from "@/hooks/useI18n";
import { usePersistentStore } from "@/hooks/usePersistentStore";
import { createStatusLookup, type TrackEntry } from "@/lib/progress";

interface GridProps {
    entries: readonly TrackEntry[];
    visible: number;
    pageSize: number;
    onShowMore: () => void;
}

/**
 * Responsive grid of the filtered Pokemon, shown a page at a time with a "show more" button.
 *
 * Paging keeps the page light (at most 60 cards more per press, instead of 1025 images) without
 * the complexity of virtual scrolling, and a real button is simpler for keyboards and screen
 * readers than infinite scroll. After a press, focus moves to the first new card, so a keyboard
 * user continues where the list grew instead of starting over.
 *
 * @param entries - Every Pokemon that matches the filters, in dex order
 * @param visible - How many of them are shown
 * @param pageSize - How many more a press of the button reveals at most
 * @param onShowMore - Called when the visitor asks for more
 */
export function Grid({ entries, visible, pageSize, onShowMore }: GridProps) {
    const i18n = useI18n();
    const state = usePersistentStore(collectionStore);
    const listRef = useRef<HTMLUListElement>(null);
    const previous = useRef(visible);
    const status = createStatusLookup(state);
    const remaining = entries.length - visible;

    useEffect(() => {
        if (visible > previous.current) {
            listRef.current?.querySelectorAll<HTMLAnchorElement>("a")[previous.current]?.focus();
        }

        previous.current = visible;
    }, [visible]);

    return (
        <div className="grid gap-4">
            <ul
                ref={listRef}
                className="enter-list grid grid-cols-2 gap-2.5 max-[18rem]:grid-cols-1 min-[23.75rem]:grid-cols-3 md:grid-cols-4 md:gap-3 lg:grid-cols-5 xl:grid-cols-6 min-[110rem]:grid-cols-8 min-[150rem]:grid-cols-10"
            >
                {entries.slice(0, visible).map((entry) => (
                    <li key={entry.id} className="flex">
                        <Cell
                            entry={entry}
                            status={status(entry.id)}
                            copies={state.caught[entry.id] ?? 0}
                        />
                    </li>
                ))}
            </ul>
            {remaining > 0 ? (
                <Button
                    variant="outline"
                    size="lg"
                    onClick={onShowMore}
                    className="w-full sm:mx-auto sm:w-auto"
                >
                    {i18n.t("collection.more", { count: Math.min(pageSize, remaining) })}
                </Button>
            ) : null}
        </div>
    );
}
