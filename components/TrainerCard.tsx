import { ExternalLink, Star } from "lucide-react";
import Image from "next/image";
import type { CSSProperties } from "react";

import { Button } from "@/components/ui/button";
import { AUTHOR, LOGO_SRC, POKEMON_COUNT } from "@/lib/constants";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";

interface TrainerCardProps {
    compact?: boolean;
}

// Gym badges of the card: one type color and one shape each, purely decorative
const BADGES = [
    { type: "rock", shape: "[clip-path:polygon(25%_0,75%_0,100%_50%,75%_100%,25%_100%,0_50%)]" },
    { type: "water", shape: "[clip-path:polygon(50%_0,88%_55%,82%_85%,50%_100%,18%_85%,12%_55%)]" },
    {
        type: "electric",
        shape: "[clip-path:polygon(50%_0,65%_32%,100%_38%,75%_63%,82%_100%,50%_82%,18%_100%,25%_63%,0_38%,35%_32%)]",
    },
    { type: "grass", shape: "rounded-[50%_0]" },
    { type: "poison", shape: "rounded-full" },
    { type: "psychic", shape: "[clip-path:polygon(50%_0,100%_50%,50%_100%,0_50%)]" },
    { type: "fire", shape: "[clip-path:polygon(50%_0,100%_38%,81%_100%,19%_100%,0_38%)]" },
    { type: "ground", shape: "[clip-path:polygon(0_0,100%_0,100%_60%,50%_100%,0_60%)]" },
] as const;

// Fields of the card, "wide" ones take a whole line
const FIELDS = [
    { label: "Rôle", value: "Conception, design et intégration", wide: true },
    { label: "Projet", value: "Pokédex de poche", wide: false },
    { label: "Région", value: "Toutes les régions", wide: false },
    { label: "Pokédex", value: `${formatCount(POKEMON_COUNT)} Pokémon`, wide: false },
] as const;

/**
 * The author logo, a pastel disc. Always decorative: the name of the author is written next to it.
 *
 * @param className - Size and extra classes
 */
function Logo({ className }: { className: string }) {
    return (
        <Image
            src={LOGO_SRC}
            alt=""
            width={192}
            height={192}
            unoptimized
            className={cn("shrink-0", className)}
        />
    );
}

/**
 * Trainer card signing the author: the full card on the home page, a compact pill everywhere else.
 *
 * The full card is drawn as a card of the games, in the pastel colors of the author logo: a title
 * band with four stars, the logo, the name, the fields, a row of gym badges and the link to the
 * site. The fields are a description list, so screen readers announce the pairs. Stars and badges
 * are decorative. Under a pointer a light crosses the card, the logo turns and the badges hop.
 * The compact variant keeps only the logo, the name and the link to the site in one 44 px tall
 * link.
 *
 * @param compact - Renders the one-line signature pill instead of the full card
 */
export function TrainerCard({ compact = false }: TrainerCardProps) {
    if (compact) {
        return (
            <aside aria-label="Auteur">
                <a
                    href={AUTHOR.url}
                    target="_blank"
                    rel="noopener"
                    className="lift group trainer-frame inline-flex rounded-full shadow-card transition-[translate,scale,box-shadow]"
                >
                    <span className="trainer-face flex min-h-12 items-center gap-3 rounded-full py-0.5 pr-4 pl-1">
                        <Logo className="size-11 transition-[rotate,scale] duration-200 group-hover:tilt group-hover:zoom-art group-focus-visible:tilt" />
                        <span className="grid leading-tight">
                            <span className="text-xs font-semibold text-trainer-soft">
                                Conçu par
                            </span>
                            <span className="text-sm font-bold">{AUTHOR.name}</span>
                            <span className="sr-only">(nouvel onglet)</span>
                        </span>
                        <ExternalLink
                            className="size-4 shrink-0 transition-[translate] group-hover:nudge-away group-focus-visible:nudge-away"
                            aria-hidden="true"
                        />
                    </span>
                </a>
            </aside>
        );
    }

    return (
        <aside
            aria-labelledby="trainer-title"
            className="trainer-card group/trainer trainer-frame rounded-3xl shadow-card"
        >
            <div className="trainer-face relative overflow-clip rounded-[1.375rem]">
                <svg
                    viewBox="0 0 100 100"
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-10 -bottom-12 size-64 fill-none stroke-current opacity-[0.07]"
                >
                    <circle cx="50" cy="50" r="44" strokeWidth="9" />
                    <path d="M6 50h28M66 50h28" strokeWidth="9" />
                    <circle cx="50" cy="50" r="14" strokeWidth="8" />
                </svg>
                <span aria-hidden="true" className="trainer-sheen" />

                <div className="flex items-center justify-between gap-3 bg-linear-to-r from-logo-pink via-logo-mauve to-logo-lilac px-4 py-2 text-logo-ink md:px-6">
                    <h2
                        id="trainer-title"
                        className="text-xs font-extrabold tracking-widest uppercase"
                    >
                        Carte de dresseur
                    </h2>
                    <span className="inline-flex gap-1" aria-hidden="true">
                        {[0, 1, 2, 3].map((star) => (
                            <Star key={star} className="size-4 fill-logo-cream" />
                        ))}
                    </span>
                </div>

                <div className="relative grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 p-4 md:gap-x-7 md:p-6">
                    <div className="md:row-span-3">
                        <Logo className="pop size-20 transition-[rotate,scale] duration-300 min-[400px]:size-24 group-hover/trainer:tilt group-hover/trainer:zoom-art md:size-36" />
                    </div>
                    <p className="min-w-0 text-2xl leading-tight font-extrabold tracking-tight md:text-3xl">
                        {AUTHOR.name}
                    </p>
                    <dl className="col-span-2 grid grid-cols-2 gap-x-4 rounded-2xl border border-trainer-rule bg-trainer-panel px-4 py-1 min-[520px]:grid-cols-3 md:col-span-1">
                        {FIELDS.map(({ label, value, wide }) => (
                            <div
                                key={label}
                                className={cn(
                                    "border-b border-dashed border-trainer-rule py-2 last:border-b-0",
                                    wide ? "col-span-full" : "min-[520px]:border-b-0",
                                    label === "Pokédex" && "max-[519px]:col-span-2",
                                )}
                            >
                                <dt className="text-xs font-semibold tracking-wider text-trainer-soft uppercase">
                                    {label}
                                </dt>
                                <dd className="text-sm font-bold">{value}</dd>
                            </div>
                        ))}
                    </dl>
                    <div className="col-span-2 flex flex-wrap items-center justify-between gap-4 md:col-span-1">
                        <ul
                            aria-hidden="true"
                            className="flex w-full justify-between sm:w-auto sm:gap-2"
                        >
                            {BADGES.map(({ type, shape }, index) => (
                                <li
                                    key={type}
                                    data-type={type}
                                    style={{ "--delay": `${index * 20}ms` } as CSSProperties}
                                    className="drop-shadow-sm transition-[translate] delay-(--delay) duration-200 group-hover/trainer:hop"
                                >
                                    <span
                                        className={cn(
                                            "block size-6 bg-linear-to-br from-white/80 via-type to-type",
                                            shape,
                                        )}
                                    />
                                </li>
                            ))}
                        </ul>
                        <Button
                            asChild
                            size="lg"
                            className="w-full bg-trainer-ink text-trainer-panel hover:bg-trainer-ink/90 active:bg-trainer-ink/85 sm:w-auto"
                        >
                            <a
                                href={AUTHOR.url}
                                target="_blank"
                                rel="noopener"
                                className="group/site"
                            >
                                Voir mon site
                                <span className="sr-only">(nouvel onglet)</span>
                                <ExternalLink
                                    className="transition-[translate] group-hover/site:nudge-away"
                                    aria-hidden="true"
                                />
                            </a>
                        </Button>
                    </div>
                </div>
            </div>
        </aside>
    );
}
