"use client";

import { CircleCheck, Eye, Users } from "lucide-react";
import Link from "next/link";

import { PokemonImage } from "@/components/PokemonImage";
import { useI18n } from "@/hooks/useI18n";
import { formatNumber } from "@/lib/format";
import type { PokemonSummary } from "@/lib/pokemon";
import { cn } from "@/lib/utils";

export type CollectionStatus = "unseen" | "seen" | "caught";

interface PokemonCardProps {
    pokemon: PokemonSummary;
    status?: CollectionStatus;
    inTeam?: boolean;
    priority?: boolean;
    href?: string;
    className?: string;
}

/**
 * Grid card of a Pokemon: the whole card is one link to its detail page, 44 px tall at the very least.
 *
 * The accessible name comes from the visible name plus hidden text, "Bulbasaur, number 1",
 * followed by "in the team", "caught" or "seen" when relevant, so it always contains the visible
 * name and every visual state has a text equivalent. Collection state is a chip with an icon
 * (check for caught, eye for seen) that shows its word once the card is wide enough. Team
 * membership is a round badge with an icon on top of the red name bar, so color is never the only
 * signal. There is deliberately no add-to-team button inside the card, since a second target
 * nested in a link is not allowed. Add to team from the detail page, or place a separate 44 px
 * button next to the card.
 *
 * @param pokemon - Id, slug, French name and types of the Pokemon, the first type tints the card
 * @param status - Collection state, "unseen" shows nothing
 * @param inTeam - Marks the Pokemon as part of the current team
 * @param priority - Loads the image eagerly, for the first cards of a page
 * @param href - Destination, the detail page by default
 * @param className - Extra classes for the link
 */
export function PokemonCard({
    pokemon,
    status = "unseen",
    inTeam = false,
    priority = false,
    href,
    className,
}: PokemonCardProps) {
    const { id, types } = pokemon;
    const i18n = useI18n();
    const name = i18n.name(pokemon);

    return (
        <Link
            href={href ?? `/pokemon/${id}/`}
            data-type={types[0]}
            className={cn(
                "group lift dex-tint @container relative flex min-h-38 flex-col items-center overflow-hidden rounded-2xl border shadow-card transition-[translate,scale,box-shadow,border-color] hover:border-type-text",
                className,
            )}
        >
            {inTeam || status !== "unseen" ? (
                <span
                    aria-hidden="true"
                    className="absolute top-1.5 left-1.5 flex items-center gap-1"
                >
                    {inTeam ? (
                        <span className="grid size-6 place-items-center rounded-full bg-primary text-primary-foreground shadow-key">
                            <Users className="size-3.5" />
                        </span>
                    ) : null}
                    {status !== "unseen" ? (
                        <span className="inline-flex min-h-6 items-center gap-1 rounded-full border bg-card px-1.5 text-xs font-semibold text-foreground">
                            {status === "caught" ? (
                                <CircleCheck className="size-4 text-success" />
                            ) : (
                                <Eye className="size-4 text-muted-foreground" />
                            )}
                            <span className="hidden @min-[10rem]:inline">
                                {i18n.t(status === "caught" ? "card.caught" : "card.seen")}
                            </span>
                        </span>
                    ) : null}
                </span>
            ) : null}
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
                priority={priority}
                className="mt-7 size-20 drop-shadow-md transition-[scale] duration-200 group-hover:zoom-art group-focus-visible:zoom-art @min-[9rem]:size-24"
            />
            <span
                className={cn(
                    "mt-auto flex min-h-11 w-full items-center justify-center border-t px-1.5 py-1.5 text-center text-sm leading-tight font-semibold transition-colors",
                    inTeam
                        ? "border-primary bg-primary text-primary-foreground group-hover:bg-primary-hover"
                        : "bg-secondary group-hover:bg-secondary-hover group-active:bg-secondary-press",
                )}
            >
                <span className="min-w-0 [overflow-wrap:break-word]">
                    {name}
                    <span className="sr-only">
                        , {i18n.t("common.number", { id })}
                        {inTeam ? i18n.t("card.inTeam") : null}
                        {status === "caught" ? i18n.t("card.isCaught") : null}
                        {status === "seen" ? i18n.t("card.isSeen") : null}
                    </span>
                </span>
            </span>
        </Link>
    );
}
