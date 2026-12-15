import { ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/button";
import { AUTHOR, POKEMON_COUNT } from "@/lib/constants";
import { formatCount } from "@/lib/format";

interface TrainerCardProps {
    compact?: boolean;
}

/**
 * Trainer card signing the author: the full card on the home page, a compact line everywhere else.
 *
 * The full card shows role, project and region as a description list, so screen readers announce
 * the pairs. The compact variant keeps only the monogram, the name and the link to the site in one
 * 44 px tall link.
 *
 * @param compact - Renders the one-line signature card instead of the full card
 */
export function TrainerCard({ compact = false }: TrainerCardProps) {
    if (compact) {
        return (
            <aside aria-label="Auteur">
                <a
                    href={AUTHOR.url}
                    className="inline-flex min-h-14 items-center gap-3 rounded-2xl border bg-card py-1.5 pr-4 pl-1.5 shadow-card"
                >
                    <span
                        aria-hidden="true"
                        className="grid size-11 shrink-0 place-items-center rounded-xl bg-ink text-base font-extrabold text-accent"
                    >
                        SL
                    </span>
                    <span className="grid leading-tight">
                        <span className="text-xs font-semibold text-muted-foreground">
                            Conçu par
                        </span>
                        <span className="text-sm font-bold">{AUTHOR.name}</span>
                    </span>
                    <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
                </a>
            </aside>
        );
    }

    return (
        <aside
            aria-labelledby="trainer-title"
            className="dex-holo overflow-hidden rounded-3xl shadow-card md:grid md:grid-cols-[auto_minmax(0,1fr)] md:items-center"
        >
            <div className="flex items-center justify-between gap-3 bg-linear-to-b from-shell-top to-shell-bottom px-4 py-2 text-shell-foreground md:col-span-2">
                <h2 id="trainer-title" className="text-xs font-bold tracking-widest uppercase">
                    Carte de dresseur
                </h2>
                <span className="inline-flex gap-1.5" aria-hidden="true">
                    <i className="size-3 rounded-full border-2 border-white bg-type-water" />
                    <i className="size-3 rounded-full border-2 border-white bg-type-fire" />
                    <i className="size-3 rounded-full border-2 border-white bg-type-grass" />
                    <i className="size-3 rounded-full border-2 border-white bg-type-electric" />
                    <i className="size-3 rounded-full border-2 border-white bg-type-poison" />
                    <i className="size-3 rounded-full border-2 border-white bg-type-psychic" />
                </span>
            </div>
            <div className="flex items-center gap-4 px-4 pt-4 md:row-span-2 md:px-6 md:py-5">
                <div
                    aria-hidden="true"
                    className="grid h-20 w-16 shrink-0 place-items-center rounded-xl bg-ink text-2xl font-extrabold text-accent ring-2 ring-accent/55 ring-inset"
                >
                    SL
                </div>
                <div className="min-w-0">
                    <p className="text-2xl leading-tight font-extrabold tracking-tight">
                        {AUTHOR.name}
                    </p>
                    <p className="text-base font-semibold text-primary-text">{AUTHOR.site}</p>
                </div>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-4 pt-3 md:pr-6">
                <div className="col-span-2">
                    <dt className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                        Rôle
                    </dt>
                    <dd className="text-sm font-semibold">Conception, design et intégration</dd>
                </div>
                <div>
                    <dt className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                        Projet
                    </dt>
                    <dd className="text-sm font-semibold">Pokédex de poche</dd>
                </div>
                <div>
                    <dt className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                        Région
                    </dt>
                    <dd className="text-sm font-semibold">
                        Toutes les régions, {formatCount(POKEMON_COUNT)} Pokémon
                    </dd>
                </div>
            </dl>
            <div className="flex px-4 pt-3 pb-4 md:pr-6 md:pb-5">
                <Button
                    asChild
                    size="lg"
                    className="w-full bg-foreground text-background md:w-auto"
                >
                    <a href={AUTHOR.url}>
                        Voir mon site
                        <ExternalLink aria-hidden="true" />
                    </a>
                </Button>
            </div>
        </aside>
    );
}
