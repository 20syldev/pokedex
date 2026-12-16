"use client";

import { TriangleAlert } from "lucide-react";

import { TypeBadge } from "@/components/TypeBadge";
import { useI18n } from "@/hooks/useI18n";
import { DANGER_THRESHOLD, type DefenseRow, listTypes } from "@/lib/coverage";
import { cn } from "@/lib/utils";
import type { PokemonType } from "@/types/pokemon";

interface DefenseTableProps {
    rows: readonly DefenseRow[];
    dangerTypes: readonly PokemonType[];
}

// Headings of the three counts, short enough for a narrow column
const COLUMNS = ["team.columnWeak", "team.columnResist", "team.columnImmune"] as const;

/**
 * Table of the 18 attacking types: how many members are weak, resist or are immune.
 *
 * A type that hits at least three members is flagged with a warning icon and a word saying so,
 * and its row is tinted, so the alert never rests on color alone. A sentence above the table sums
 * the flagged types up for screen readers. The table has four narrow columns so it fits 320 px
 * without scrolling sideways.
 *
 * @param rows - One row per attacking type, in canonical order
 * @param dangerTypes - Types flagged as a threat, in canonical order
 */
export function DefenseTable({ rows, dangerTypes }: DefenseTableProps) {
    const i18n = useI18n();
    const threats = i18n.t("team.threats", {
        count: dangerTypes.length,
        types: listTypes(dangerTypes, undefined, i18n),
        threshold: DANGER_THRESHOLD,
    });

    return (
        <div className="grid gap-3">
            <p className="text-sm">
                {dangerTypes.length > 0
                    ? threats
                    : i18n.t("team.noThreat", { threshold: DANGER_THRESHOLD })}
            </p>
            <table className="w-full table-fixed border-collapse text-sm">
                <caption className="sr-only">{i18n.t("team.tableCaption")}</caption>
                <thead>
                    <tr className="border-b-2 text-xs leading-tight">
                        <th
                            scope="col"
                            className="w-[40%] py-2 pr-1 text-left font-semibold max-[14rem]:w-[55%]"
                        >
                            {i18n.t("team.columnType")}{" "}
                            <span className="max-[14rem]:sr-only">
                                {i18n.t("team.columnAttack")}
                            </span>
                        </th>
                        {COLUMNS.map((column) => (
                            <th
                                key={column}
                                scope="col"
                                className="px-0.5 py-2 text-center align-bottom font-semibold"
                            >
                                <span className="inline-block max-[18rem]:rotate-180 max-[18rem]:[writing-mode:vertical-rl]">
                                    {i18n.t(column)}
                                </span>
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr
                            key={row.type}
                            className={cn(
                                "border-b transition-colors",
                                row.danger ? "bg-destructive/10 font-bold" : "hover:bg-muted",
                            )}
                        >
                            <th scope="row" className="py-1.5 pr-1 pl-1 text-left font-normal">
                                <TypeBadge
                                    type={row.type}
                                    className="max-[14rem]:px-2 max-[14rem]:[&>:first-child]:hidden"
                                />
                                {row.danger ? (
                                    <span className="mt-1 flex items-center gap-1 text-xs font-bold text-destructive-text">
                                        <TriangleAlert
                                            className="size-3.5 shrink-0"
                                            aria-hidden="true"
                                        />
                                        {i18n.t("team.threat")}
                                    </span>
                                ) : null}
                            </th>
                            <td className="px-0.5 text-center tabular-nums">{row.weak}</td>
                            <td className="px-0.5 text-center tabular-nums">{row.resist}</td>
                            <td className="px-0.5 text-center tabular-nums">{row.immune}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
