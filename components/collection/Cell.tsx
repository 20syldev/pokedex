"use client";

import { CircleCheck, Eye, EyeOff } from "lucide-react";
import Link from "next/link";

import { PokemonImage } from "@/components/PokemonImage";
import { useI18n } from "@/hooks/useI18n";
import { formatNumber } from "@/lib/format";
import type { TrackEntry, TrackStatus } from "@/lib/progress";
import { cn } from "@/lib/utils";

interface CellProps {
    entry: TrackEntry;
    status: TrackStatus;
    copies: number;
}

// What a screen reader adds to the name for each state
const SPOKEN = {
    caught: "card.isCaught",
    seen: "card.isSeen",
    unseen: "card.isUnseen",
} as const;

/**
 * Card of one Pokemon in the collection grid, a single link to its detail page.
 *
 * The state is a chip with an icon and a word (not seen, seen, caught with the number of copies),
 * so color is never the only signal, and an unseen Pokemon is also drawn as a faded silhouette. The
 * link name is read as "Bulbasaur, number 1, caught, 3 copies". Only caught Pokemon get the
 * type tint.
 *
 * @param entry - Id, name, types and generation of the Pokemon
 * @param status - "unseen", "seen" (never caught) or "caught"
 * @param copies - Number of caught copies, 0 unless caught
 */
export function Cell({ entry, status, copies }: CellProps) {
    const i18n = useI18n();
    const { id, types } = entry;
    const name = i18n.name(entry);
    const label = i18n.t(`card.${status}`);
    const Icon = status === "caught" ? CircleCheck : status === "seen" ? Eye : EyeOff;

    return (
        <Link
            href={`/pokemon/${id}/`}
            data-type={types[0]}
            className={cn(
                "group lift relative flex min-h-44 w-full flex-col items-center gap-1 rounded-2xl border p-2 pt-7 text-center shadow-card transition-[translate,scale,box-shadow,border-color] hover:border-type-text",
                status === "caught" ? "dex-tint" : "bg-card",
                status === "unseen" && "border-dashed",
            )}
        >
            <span
                aria-hidden="true"
                className="absolute top-2 right-2.5 text-xs font-semibold text-muted-foreground tabular-nums"
            >
                {formatNumber(id)}
            </span>
            {copies > 1 ? (
                <span
                    aria-hidden="true"
                    className="absolute top-2 left-2.5 text-xs font-bold text-foreground tabular-nums"
                >
                    ×{copies}
                </span>
            ) : null}
            <PokemonImage
                id={id}
                name={name}
                decorative
                className={cn(
                    "size-20 max-w-full transition-[scale] duration-200 group-hover:zoom-art group-focus-visible:zoom-art",
                    status === "unseen" &&
                        "opacity-30 brightness-0 dark:invert forced-colors:opacity-100 forced-colors:invert-50 dark:forced-colors:invert-50",
                )}
            />
            <span className="max-w-full min-w-0 text-sm leading-tight font-semibold [overflow-wrap:anywhere]">
                {name}
                <span className="sr-only">
                    , {i18n.t("common.number", { id })}
                    {i18n.t(SPOKEN[status])}
                    {copies > 1 ? i18n.t("card.copies", { count: copies }) : null}
                </span>
            </span>
            <span
                aria-hidden="true"
                className={cn(
                    "mt-auto inline-flex min-h-7 items-center gap-1 rounded-full border px-2 text-xs font-bold",
                    status === "caught" && "border-success text-success",
                    status === "seen" && "bg-secondary text-foreground",
                    status === "unseen" && "text-muted-foreground",
                )}
            >
                <Icon className="size-4" />
                {label}
            </span>
        </Link>
    );
}
