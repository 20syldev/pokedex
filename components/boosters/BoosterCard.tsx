import { CirclePlus, Copy } from "lucide-react";

import { RARITY_STYLES } from "@/components/boosters/rarity";
import { RarityBadge } from "@/components/boosters/RarityBadge";
import { PokemonImage } from "@/components/PokemonImage";
import { TypeBadge } from "@/components/TypeBadge";
import { type OpenedCard, rarityRank } from "@/lib/boosters";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

interface BoosterCardProps {
    card: OpenedCard;
    size?: "full" | "compact";
    className?: string;
}

/**
 * Trading card of a Pokemon drawn from a booster: name, number, artwork, types, rarity and collection status.
 *
 * The first type tints the card. Rare and ultra rare cards get a colored frame and glow, and the
 * holographic variant gets a rainbow frame and a sheen over the artwork only, never over the text,
 * so contrast holds. Every visual state has a word next to it: the rarity label, "Holo",
 * "Nouvelle" or "Doublon" with the number of copies. The sheen sweeps once, then follows the
 * tilt of the card, and it is off under forced colors, like the white glare of the rare cards.
 *
 * @param card - Drawn Pokemon with its holo flag, whether it is new and how many copies are owned
 * @param size - "full" for the reveal, "compact" for the summary grid
 * @param className - Extra classes for the outer frame
 */
export function BoosterCard({ card, size = "full", className }: BoosterCardProps) {
    const { entry, holo, isNew, copies } = card;
    const full = size === "full";
    const shiny = holo || rarityRank(entry.rarity) >= rarityRank("rare");

    return (
        <div
            className={cn(
                "relative rounded-2xl shadow-card forced-colors:bg-[Canvas]",
                holo
                    ? cn(
                          "holo-frame",
                          entry.rarity === "ultra" && "shadow-[0_0_30px_-2px_var(--accent)]",
                      )
                    : RARITY_STYLES[entry.rarity].frameClass,
                className,
            )}
        >
            <div
                data-type={entry.types[0]}
                className={cn(
                    "dex-tint grid h-full grid-cols-[minmax(0,1fr)] content-start gap-2 rounded-[calc(var(--radius-2xl)-3px)] bg-card text-card-foreground",
                    full ? "p-3 sm:p-4" : "p-2.5 max-[22rem]:p-1.5",
                )}
            >
                <div
                    className={cn(
                        "flex gap-x-2",
                        full ? "items-start justify-between" : "flex-col-reverse",
                    )}
                >
                    <h3
                        className={cn(
                            "min-w-0 leading-tight font-extrabold",
                            full ? "text-xl" : "text-sm",
                        )}
                    >
                        {entry.name}
                    </h3>
                    <span className="shrink-0 text-xs font-semibold text-muted-foreground tabular-nums">
                        {formatNumber(entry.id)}
                    </span>
                </div>
                <div className="relative isolate grid place-items-center overflow-hidden rounded-xl bg-card/70 ring-1 ring-border">
                    <PokemonImage
                        id={entry.id}
                        name={entry.name}
                        decorative
                        priority={full}
                        draggable={false}
                        className={full ? "size-[clamp(6.5rem,21dvh,11rem)]" : "size-24"}
                    />
                    {holo ? <span aria-hidden="true" className="holo-sheen" /> : null}
                    {shiny ? <span aria-hidden="true" className="card-glare" /> : null}
                </div>
                <div className="flex flex-wrap justify-center gap-1.5">
                    {entry.types.map((type) => (
                        <TypeBadge key={type} type={type} />
                    ))}
                </div>
                <div
                    className={cn(
                        "flex flex-wrap gap-1.5",
                        full ? "justify-center" : "justify-start max-[22rem]:[&_svg]:hidden",
                    )}
                >
                    <RarityBadge rarity={entry.rarity} holo={holo} />
                    <span className="inline-flex min-h-6 items-center gap-1 rounded-full border bg-card px-2 text-xs font-bold whitespace-nowrap text-foreground">
                        {isNew ? (
                            <CirclePlus className="size-3.5 text-success" aria-hidden="true" />
                        ) : (
                            <Copy className="size-3.5 text-muted-foreground" aria-hidden="true" />
                        )}
                        {isNew ? "Nouvelle" : `Doublon ×${copies}`}
                    </span>
                </div>
            </div>
        </div>
    );
}
