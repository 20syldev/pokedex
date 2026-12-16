"use client";

import { Trophy } from "lucide-react";

import { SERIES } from "@/components/compare/series";
import { SeriesMarker } from "@/components/compare/SeriesMarker";
import { ShortText } from "@/components/ShortText";
import { useI18n } from "@/hooks/useI18n";
import { type CompareEntry, statRows } from "@/lib/compare";
import { cn } from "@/lib/utils";

interface StatsTableProps {
    entries: readonly CompareEntry[];
    slots: readonly number[];
}

/**
 * Stat by stat table: one column per Pokemon, six stats and the total as rows.
 *
 * The best value of each row carries a trophy icon and hidden words saying so, on top
 * of a bold style, so it is told apart without color. A row where all values are level marks
 * nothing. This table also is the text alternative of the radar chart.
 *
 * @param entries - The compared Pokemon, in display order
 * @param slots - Slot index (0 for A) of each entry, for the column keys
 */
export function StatsTable({ entries, slots }: StatsTableProps) {
    const i18n = useI18n();
    const rows = statRows(entries, i18n);

    return (
        <table className="w-full table-fixed border-collapse text-sm">
            <caption className="sr-only">{i18n.t("compare.caption")}</caption>
            <thead>
                <tr className="border-b-2 align-bottom">
                    <th scope="col" className="w-[28%] py-2 pr-1 text-left text-xs font-semibold">
                        {i18n.t("compare.statistic")}
                    </th>
                    {entries.map((entry, index) => (
                        <th
                            key={entry.id}
                            scope="col"
                            className="px-0.5 py-2 text-center text-xs leading-tight font-bold [overflow-wrap:anywhere]"
                        >
                            <span className="mb-1 flex justify-center">
                                <SeriesMarker slot={slots[index]} />
                            </span>
                            <span className="sr-only">
                                {i18n.t("common.prefix", { label: SERIES[slots[index]].letter })}
                            </span>
                            <ShortText full={entry.name} short={SERIES[slots[index]].letter} />
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {rows.map((row) => (
                    <tr
                        key={row.key}
                        className={cn(
                            "border-b transition-colors hover:bg-muted",
                            row.key === "total" && "border-b-2",
                        )}
                    >
                        <th
                            scope="row"
                            className={cn(
                                "py-2.5 pr-1 text-left text-xs leading-tight font-semibold",
                                row.key === "total" && "text-sm font-bold",
                            )}
                        >
                            {row.label}
                        </th>
                        {row.values.map((value, index) => {
                            const best = row.best.includes(index);

                            return (
                                <td
                                    key={entries[index].id}
                                    className={cn(
                                        "px-0.5 text-center tabular-nums",
                                        best && "bg-secondary font-extrabold",
                                    )}
                                >
                                    <span className="inline-flex items-center justify-center gap-1">
                                        {best ? (
                                            <Trophy
                                                className="size-4 shrink-0 text-primary-text"
                                                aria-hidden="true"
                                            />
                                        ) : null}
                                        {value}
                                        {best ? (
                                            <span className="sr-only">
                                                {" "}
                                                {i18n.t("compare.best")}
                                            </span>
                                        ) : null}
                                    </span>
                                </td>
                            );
                        })}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
