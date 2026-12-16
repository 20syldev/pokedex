import { defaultRangeExtractor, useWindowVirtualizer } from "@tanstack/react-virtual";
import {
    type CSSProperties,
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    useSyncExternalStore,
} from "react";

import { PokemonCard } from "@/components/PokemonCard";
import { useCollection } from "@/hooks/useCollection";
import { useTeam } from "@/hooks/useTeam";
import { summarize } from "@/lib/pokemon";
import type { Pokemon } from "@/types/pokemon";

interface VirtualGridProps {
    pokemon: readonly Pokemon[];
    label: string;
}

// Row height guess before the first measure, a card is about 152 to 170 px tall plus the gap
const ROW_ESTIMATE = 164;

// Gap between rows in pixels, the same as the columns (gap-2.5)
const ROW_GAP = 10;

/**
 * Subscribes to window resizes.
 *
 * @param notify - Called after each resize
 * @returns The unsubscribe function
 */
function subscribeResize(notify: () => void): () => void {
    window.addEventListener("resize", notify);

    return () => window.removeEventListener("resize", notify);
}

/**
 * Maps the window width to a column count, the same breakpoints as PokemonGrid.
 *
 * The width is scaled by the root font size so a larger text size (a phone font scale or a text only zoom) gets
 * fewer, wider columns and the card names are never clipped.
 *
 * @returns 1 column below 240 px wide at the default text size, 2 below 380 px, then 3, 4 from 768 px, 5 from 1024 px, 6 from 1280 px, 8 from 1760 px and 10 from 2400 px
 */
function readColumns(): number {
    const root = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const width = (window.innerWidth / root) * 16;

    if (width >= 2400) return 10;
    if (width >= 1760) return 8;
    if (width >= 1280) return 6;
    if (width >= 1024) return 5;
    if (width >= 768) return 4;
    if (width >= 380) return 3;

    return width >= 240 ? 2 : 1;
}

/**
 * Window-scrolled virtual grid of Pokemon cards: only the rows near the viewport are in the DOM.
 *
 * Rows are positioned with a translate and measured, so a name wrapping on two lines never breaks
 * the layout. The list keeps its semantics (list and listitem with position and size), the row
 * that holds the keyboard focus is never unmounted, and each card has a scroll margin so the
 * sticky search bar does not cover it when it takes focus. The collection and team state are
 * read once here and passed to the cards.
 *
 * @param pokemon - Full records to show, in order
 * @param label - Accessible name of the list
 */
export function PokemonVirtualGrid({ pokemon, label }: VirtualGridProps) {
    const columns = useSyncExternalStore(subscribeResize, readColumns, () => 3);
    const team = useTeam();
    const collection = useCollection();
    const listRef = useRef<HTMLDivElement>(null);
    const [margin, setMargin] = useState(0);
    const [focusedRow, setFocusedRow] = useState<number | null>(null);
    const rowCount = Math.ceil(pokemon.length / columns);

    const rangeExtractor = useCallback(
        (range: Parameters<typeof defaultRangeExtractor>[0]) => {
            const rows = defaultRangeExtractor(range);

            if (focusedRow === null || focusedRow >= range.count || rows.includes(focusedRow)) {
                return rows;
            }

            return [...rows, focusedRow].sort((a, b) => a - b);
        },
        [focusedRow],
    );

    const virtualizer = useWindowVirtualizer({
        count: rowCount,
        estimateSize: () => ROW_ESTIMATE,
        gap: columns >= 4 ? ROW_GAP + 2 : ROW_GAP,
        overscan: 4,
        scrollMargin: margin,
        rangeExtractor,
    });

    useLayoutEffect(() => {
        const measure = () => {
            const top = listRef.current?.getBoundingClientRect().top ?? 0;

            setMargin(Math.round(top + window.scrollY));
        };

        measure();

        const observer = new ResizeObserver(measure);

        observer.observe(document.documentElement);

        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        virtualizer.measure();
    }, [columns, virtualizer]);

    const rows = virtualizer.getVirtualItems();

    return (
        <div
            ref={listRef}
            role="list"
            aria-label={label}
            onFocus={(event) => {
                const row = event.target.closest<HTMLElement>("[data-row]");

                setFocusedRow(row ? Number(row.dataset.row) : null);
            }}
            onBlur={() => setFocusedRow(null)}
            style={{ "--total": `${virtualizer.getTotalSize()}px` } as CSSProperties}
            className="relative h-(--total) w-full animate-in duration-200 fade-in-0"
        >
            {rows.map((row) => {
                const start = row.index * columns;
                const slice = pokemon.slice(start, start + columns);

                return (
                    <div
                        key={row.key}
                        ref={virtualizer.measureElement}
                        data-index={row.index}
                        data-row={row.index}
                        role="presentation"
                        style={
                            {
                                "--y": `${row.start - margin}px`,
                                "--cols": columns,
                            } as CSSProperties
                        }
                        className="absolute inset-x-0 top-0 grid translate-y-(--y) grid-cols-[repeat(var(--cols),minmax(0,1fr))] gap-2.5 md:gap-3"
                    >
                        {slice.map((item, offset) => (
                            <div
                                key={item.id}
                                role="listitem"
                                aria-posinset={start + offset + 1}
                                aria-setsize={pokemon.length}
                                className="flex scroll-mt-28 scroll-mb-28"
                            >
                                <PokemonCard
                                    pokemon={summarize(item)}
                                    inTeam={team.has(item.id)}
                                    status={
                                        collection.isCaught(item.id)
                                            ? "caught"
                                            : collection.isSeen(item.id)
                                              ? "seen"
                                              : "unseen"
                                    }
                                    priority={start + offset < 6}
                                    className="w-full"
                                />
                            </div>
                        ))}
                    </div>
                );
            })}
        </div>
    );
}
