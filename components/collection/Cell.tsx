import { CircleCheck, Eye, EyeOff } from "lucide-react";
import Link from "next/link";

import { PokemonImage } from "@/components/PokemonImage";
import { formatNumber } from "@/lib/format";
import type { TrackEntry, TrackStatus } from "@/lib/progress";
import { cn } from "@/lib/utils";

interface CellProps {
    entry: TrackEntry;
    status: TrackStatus;
    copies: number;
}

/**
 * Card of one Pokemon in the collection grid, a single link to its detail page.
 *
 * The state is a chip with an icon and a word (not seen, seen, caught with the number of copies),
 * so color is never the only signal, and an unseen Pokemon is also drawn as a faded silhouette. The
 * link name is read as "Bulbizarre, numero 1, capture, 3 exemplaires". Only caught Pokemon get the
 * type tint.
 *
 * @param entry - Id, French name, types and generation of the Pokemon
 * @param status - "unseen", "seen" (never caught) or "caught"
 * @param copies - Number of caught copies, 0 unless caught
 */
export function Cell({ entry, status, copies }: CellProps) {
    const { id, name, types } = entry;
    const label =
        status === "caught"
            ? `Capturé${copies > 1 ? ` ×${copies}` : ""}`
            : status === "seen"
              ? "Vu"
              : "Non vu";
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
            <PokemonImage
                id={id}
                name={name}
                decorative
                className={cn(
                    "size-20 transition-[scale] duration-200 group-hover:zoom-art group-focus-visible:zoom-art",
                    status === "unseen" && "opacity-30 brightness-0 dark:invert",
                )}
            />
            <span className="min-w-0 text-sm leading-tight font-semibold [overflow-wrap:break-word]">
                {name}
                <span className="sr-only">
                    , numéro {id},{" "}
                    {status === "caught" ? "capturé" : status === "seen" ? "vu" : "non vu"}
                    {copies > 1 ? `, ${copies} exemplaires` : null}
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
