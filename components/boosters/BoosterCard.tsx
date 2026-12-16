"use client";

import { CirclePlus, Copy } from "lucide-react";

import { CardScene } from "@/components/boosters/CardScene";
import { RarityBadge } from "@/components/boosters/RarityBadge";
import { PokemonImage } from "@/components/PokemonImage";
import { TypeBadge } from "@/components/TypeBadge";
import { useI18n } from "@/hooks/useI18n";
import { type OpenedCard, rarityRank } from "@/lib/boosters";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

interface BoosterCardProps {
    card: OpenedCard;
    size?: "full" | "compact";
    className?: string;
}

/**
 * Collectible card of a Pokemon drawn from a booster: name, number, artwork, types, rarity and collection status.
 *
 * The frame is the material of the rarity: paper for a common card, green metal, engraved cobalt,
 * gold, and a rainbow foil for the holographic variant. The artwork stands in a notched window, in
 * a small landscape of its first type, which also tints the card. Every visual state has a word
 * next to it: the rarity label, holographic, new or duplicate with the number of copies. The foil
 * and the glare stay over the artwork only, never over the text, so contrast holds. They sweep once,
 * then follow the tilt of the card, and are off under forced colors.
 *
 * @param card - Drawn Pokemon with its holo flag, whether it is new and how many copies are owned
 * @param size - "full" for the reveal, "compact" for the summary grid
 * @param className - Extra classes for the outer frame
 */
export function BoosterCard({ card, size = "full", className }: BoosterCardProps) {
    const i18n = useI18n();
    const { entry, holo, isNew, copies } = card;
    const full = size === "full";
    const shiny = holo || rarityRank(entry.rarity) >= rarityRank("rare");

    return (
        <div
            data-rarity={entry.rarity}
            data-holo={holo ? "" : undefined}
            className={cn(
                "card-frame relative rounded-2xl shadow-card",
                full ? "p-2 max-[18rem]:p-[4px]" : "p-1.5 max-[22rem]:p-1",
                className,
            )}
        >
            <div
                data-type={entry.types[0]}
                className={cn(
                    "card-face dex-tint flex h-full flex-col rounded-[calc(var(--radius-2xl)-0.5rem)] text-card-foreground",
                    full ? "gap-2 p-2.5 max-[18rem]:p-[4px]" : "gap-1.5 p-2 max-[22rem]:p-1",
                )}
            >
                <div
                    className={cn(
                        "flex gap-x-2 gap-y-0.5",
                        full
                            ? "items-start justify-between max-[18rem]:flex-col-reverse max-[18rem]:items-stretch"
                            : "flex-col-reverse",
                    )}
                >
                    <h3
                        className={cn(
                            "min-w-0 leading-tight font-extrabold",
                            full ? "text-xl" : "text-sm",
                        )}
                    >
                        {i18n.name(entry)}
                    </h3>
                    <span
                        className={cn(
                            "card-number shrink-0 bg-card px-2 text-xs font-bold text-muted-foreground tabular-nums",
                            full ? "max-[18rem]:self-start" : "self-start",
                        )}
                    >
                        {formatNumber(entry.id)}
                    </span>
                </div>
                <div className="card-window grow p-0.5">
                    <div
                        className={cn(
                            "card-art relative isolate grid h-full place-items-center overflow-hidden",
                            full ? "min-h-[clamp(7rem,24dvh,11.5rem)]" : "min-h-28",
                        )}
                    >
                        <CardScene type={entry.types[0]} />
                        <span aria-hidden="true" className="card-pedestal" />
                        <PokemonImage
                            id={entry.id}
                            name={entry.name}
                            decorative
                            priority={full}
                            draggable={false}
                            className={cn(
                                "relative aspect-square h-auto max-w-full drop-shadow-art",
                                full ? "w-[clamp(6.5rem,22dvh,10.75rem)]" : "w-24",
                            )}
                        />
                        {entry.rarity === "common" ? null : (
                            <span aria-hidden="true" className="art-sweep" />
                        )}
                        {holo ? <span aria-hidden="true" className="holo-sheen" /> : null}
                        {shiny ? <span aria-hidden="true" className="card-glare" /> : null}
                    </div>
                </div>
                <div className="flex flex-wrap justify-center gap-1.5">
                    {entry.types.map((type) => (
                        <TypeBadge key={type} type={type} />
                    ))}
                </div>
                <div
                    className={cn(
                        "card-strip flex flex-wrap justify-center gap-1.5",
                        full ? "pt-2" : "pt-1.5 max-[22rem]:[&_svg]:hidden",
                    )}
                >
                    <RarityBadge rarity={entry.rarity} holo={holo} className="justify-center" />
                    <span className="inline-flex min-h-6 items-center gap-1 rounded-full border bg-card px-2 text-xs font-bold whitespace-nowrap text-foreground">
                        {isNew ? (
                            <CirclePlus className="size-3.5 text-success" aria-hidden="true" />
                        ) : (
                            <Copy className="size-3.5 text-muted-foreground" aria-hidden="true" />
                        )}
                        {isNew ? i18n.t("boosters.new") : i18n.t("boosters.duplicate", { copies })}
                    </span>
                </div>
            </div>
        </div>
    );
}
