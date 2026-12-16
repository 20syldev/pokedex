import { RotateCcw, X } from "lucide-react";
import { useRef } from "react";

import { TypeIcon } from "@/components/TypeIcon";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/useI18n";
import { type ActiveFilter, clearFilters, type ListState } from "@/lib/listQuery";

interface ActiveFiltersProps {
    entries: readonly ActiveFilter[];
    onChange: (updater: (current: ListState) => ListState) => void;
    onEmptied: () => void;
}

/**
 * Row of removable chips, one per active filter, with a button that clears them all.
 *
 * Each chip is a 44 px button whose visible text is the filter name, followed by hidden text
 * telling what the press does. After a removal the focus moves to the next chip, or to the
 * filter button once none is left, so keyboard and screen reader users never lose their place.
 *
 * @param entries - The filters in force, see activeFilters
 * @param onChange - Applies an update to the state
 * @param onEmptied - Called after the last filter is removed, to move the focus somewhere stable
 */
export function ActiveFilters({ entries, onChange, onEmptied }: ActiveFiltersProps) {
    const i18n = useI18n();
    const listRef = useRef<HTMLUListElement>(null);

    if (entries.length === 0) return null;

    const remove = (entry: ActiveFilter, index: number) => {
        onChange(entry.remove);

        if (entries.length === 1) {
            onEmptied();

            return;
        }

        requestAnimationFrame(() => {
            const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>("button");

            buttons?.[Math.min(index, buttons.length - 1)]?.focus();
        });
    };

    return (
        <div
            role="group"
            aria-label={i18n.t("filters.activeLabel")}
            className="flex flex-wrap items-center gap-2"
        >
            <ul ref={listRef} className="contents">
                {entries.map((entry, index) => (
                    <li key={entry.id}>
                        <button
                            type="button"
                            onClick={() => remove(entry, index)}
                            className="press group inline-flex min-h-11 animate-in items-center gap-1.5 rounded-full border-2 border-foreground bg-secondary py-1 pr-3 pl-4 text-sm font-semibold zoom-in-90 fade-in-0 hover:border-primary-text hover:bg-muted active:bg-secondary-press"
                        >
                            {entry.type ? <TypeIcon type={entry.type} /> : null}
                            {entry.label}
                            <span className="sr-only">{i18n.t("filters.remove")}</span>
                            <X
                                aria-hidden="true"
                                className="size-4 transition-[rotate] group-hover:turn"
                            />
                        </button>
                    </li>
                ))}
            </ul>
            <Button
                type="button"
                variant="ghost"
                className="text-primary-text underline underline-offset-4"
                onClick={() => {
                    onChange(clearFilters);
                    onEmptied();
                }}
            >
                <RotateCcw aria-hidden="true" />
                {i18n.t("filters.clear")}
            </Button>
        </div>
    );
}
