"use client";

import { ArrowRight, CircleAlert, Coins, FastForward, ListChecks, Package } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

import { BoosterCard } from "@/components/boosters/BoosterCard";
import { DropRates } from "@/components/boosters/DropRates";
import { PackArt } from "@/components/boosters/PackArt";
import { PackSummary } from "@/components/boosters/PackSummary";
import { RARITY_STYLES } from "@/components/boosters/rarity";
import { Button } from "@/components/ui/button";
import { type BoosterOpening, useBoosters } from "@/hooks/useBoosters";
import { useCollection } from "@/hooks/useCollection";
import { useSettings } from "@/hooks/useSettings";
import {
    type BoosterEntry,
    cardAnnouncement,
    groupPool,
    type OpenedCard,
    PACK_SIZE,
    PITY_LIMIT,
    summaryText,
} from "@/lib/boosters";
import { artworkUrl, BOOSTER_PRICE, DAILY_COINS } from "@/lib/constants";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";

type Phase = "idle" | "tearing" | "reveal" | "summary";

interface BoosterGameProps {
    entries: BoosterEntry[];
}

// Time the tear animation takes before the first card shows, matching the CSS animations
const TEAR_MS = 1300;

/**
 * The booster pack opening game: pack, tear, card by card reveal and summary, driven by one button.
 *
 * A single primary button stays in the same spot of a sticky bar above the tab bar, so it sits in
 * the thumb zone and keeps keyboard focus from one step to the next: open, next card, summary,
 * then open another pack. Nothing needs a gesture, and a second button reveals every card at
 * once at any time. While the pack tears the button is only
 * aria-disabled, so focus is not lost. The pack is paid, drawn and stored at the moment of opening;
 * the animation is only a presentation. With reduced motion the tear is skipped and the first card
 * shows at once, the rarity staying written in words. Every step is announced in a polite live
 * region, for example card 2 of 5 with its name, rarity and new or duplicate status. When the balance is too
 * low the button stays focusable but says so, and a link leads to the daily reward on the games page.
 *
 * @param entries - Every Pokemon with its rarity, built on the server, the pool the packs draw from
 */
export function BoosterGame({ entries }: BoosterGameProps) {
    const pool = useMemo(() => groupPool(entries), [entries]);
    const { coins, counts, dailyAvailable } = useCollection();
    const { open, canAfford, ready, state } = useBoosters();
    const { prefersReducedMotion } = useSettings();

    const [phase, setPhase] = useState<Phase>("idle");
    const [opening, setOpening] = useState<BoosterOpening | null>(null);
    const [index, setIndex] = useState(0);
    const [announcement, setAnnouncement] = useState("");

    const stageRef = useRef<HTMLElement>(null);
    const cardRef = useRef<HTMLDivElement>(null);
    const messageId = useId();

    const cards = useMemo(() => opening?.cards ?? [], [opening]);
    const lastIndex = cards.length - 1;
    const current: OpenedCard | undefined = cards[index];
    const insufficient = ready && !canAfford;
    const waiting = phase === "idle" || phase === "summary";
    const missing = Math.max(0, BOOSTER_PRICE - coins);
    const missingText = `Il vous manque ${formatCount(missing)} pièces.`;
    const hint = dailyAvailable
        ? `Votre récompense du jour (${formatCount(DAILY_COINS)} pièces) vous attend sur la page Jeux.`
        : "Revenez demain pour la récompense du jour.";

    const showCard = useCallback((list: OpenedCard[], position: number) => {
        setIndex(position);
        setAnnouncement(
            cardAnnouncement(position + 1, list.length, list[position], list[position].isNew),
        );
    }, []);

    const finish = useCallback(() => {
        const fresh = cards.filter((card) => card.isNew).length;
        setPhase("summary");
        setAnnouncement(
            `Booster ouvert : ${summaryText(fresh, cards.length - fresh)}.${
                coins < BOOSTER_PRICE ? " Pas assez de pièces pour un autre booster." : ""
            }`,
        );
    }, [cards, coins]);

    const handleOpen = useCallback(() => {
        if (!ready) return;

        const result = open(pool);

        if (!result) {
            setAnnouncement("Pas assez de pièces pour ouvrir un booster.");

            return;
        }

        result.cards.forEach(({ entry }) => {
            const image = new Image();

            image.src = artworkUrl(entry.id);
        });

        setOpening(result);

        if (prefersReducedMotion) {
            setPhase("reveal");
            showCard(result.cards, 0);

            return;
        }

        setPhase("tearing");
        setAnnouncement("Ouverture du booster en cours");
    }, [ready, open, pool, prefersReducedMotion, showCard]);

    const handlePrimary = useCallback(() => {
        if (phase === "tearing") return;

        if (phase === "reveal") {
            if (index < lastIndex) showCard(cards, index + 1);
            else finish();

            return;
        }

        if (insufficient) {
            setAnnouncement(`${missingText} ${hint}`);

            return;
        }

        handleOpen();
    }, [
        phase,
        index,
        lastIndex,
        showCard,
        cards,
        finish,
        insufficient,
        missingText,
        hint,
        handleOpen,
    ]);

    useEffect(() => {
        if (phase !== "tearing" || !opening) return;

        const timer = window.setTimeout(() => {
            setPhase("reveal");
            showCard(opening.cards, 0);
        }, TEAR_MS);

        return () => window.clearTimeout(timer);
    }, [phase, opening, showCard]);

    useEffect(() => {
        if (phase === "reveal") cardRef.current?.scrollIntoView({ block: "nearest" });

        if (phase === "summary") stageRef.current?.scrollIntoView({ block: "start" });
    }, [phase, index]);

    const label =
        phase === "tearing"
            ? "Ouverture…"
            : phase === "reveal"
              ? index < lastIndex
                  ? "Carte suivante"
                  : "Voir le résumé"
              : phase === "summary"
                ? "Ouvrir un autre booster"
                : "Ouvrir le booster";
    const heading =
        phase === "reveal"
            ? `Carte ${index + 1} sur ${cards.length}`
            : phase === "summary"
              ? "Booster ouvert"
              : "Votre booster";
    const style = current ? RARITY_STYLES[current.entry.rarity] : null;

    return (
        <div className="grid gap-4">
            <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
                {announcement}
            </div>
            <section
                ref={stageRef}
                aria-labelledby="booster-stage"
                className="grid scroll-mt-4 gap-4 overflow-hidden rounded-3xl border bg-[radial-gradient(120%_70%_at_50%_0%,color-mix(in_srgb,var(--primary)_14%,var(--card)),var(--card)_70%)] p-4 shadow-card"
            >
                <h2 id="booster-stage" className="text-xl font-extrabold">
                    {heading}
                </h2>
                {phase === "idle" || phase === "tearing" ? (
                    <div className="grid justify-items-center gap-4 py-2">
                        <PackArt tearing={phase === "tearing"} />
                        <p className="max-w-prose text-center text-muted-foreground">
                            {PACK_SIZE} Pokémon différents, dont au moins une carte peu commune ou
                            mieux. Chaque booster coûte {formatCount(BOOSTER_PRICE)} pièces.
                        </p>
                    </div>
                ) : null}
                {phase === "reveal" && current && style ? (
                    <div className="grid justify-items-center gap-4 py-2">
                        <div className="relative w-full max-w-72">
                            {style.haloClass ? (
                                <span
                                    key={`halo-${index}`}
                                    aria-hidden="true"
                                    className={cn(
                                        "pointer-events-none absolute inset-[-14%] rounded-full opacity-0 motion-safe:animate-halo",
                                        style.haloClass,
                                    )}
                                />
                            ) : null}
                            <div
                                key={`card-${index}`}
                                ref={cardRef}
                                className="relative motion-safe:animate-in motion-safe:duration-500 motion-safe:fade-in motion-safe:zoom-in-90 motion-safe:slide-in-from-bottom-8"
                            >
                                <BoosterCard card={current} />
                            </div>
                        </div>
                        <div aria-hidden="true" className="flex gap-2">
                            {cards.map((card, position) => (
                                <span
                                    key={card.entry.id}
                                    className={cn(
                                        "size-3 rounded-full border-2 border-primary-text transition-[background-color,scale] duration-200",
                                        position <= index && "bg-primary-text",
                                        position === index && "scale-125",
                                    )}
                                />
                            ))}
                        </div>
                    </div>
                ) : null}
                {phase === "summary" ? (
                    <PackSummary cards={cards} caught={counts.caught} total={counts.total} />
                ) : null}
                {waiting && insufficient ? (
                    <p className="flex items-start gap-2 rounded-2xl border-2 border-warning bg-card p-3 text-sm font-medium">
                        <CircleAlert
                            className="mt-0.5 size-5 shrink-0 text-warning"
                            aria-hidden="true"
                        />
                        <span>{hint}</span>
                    </p>
                ) : null}
            </section>
            <div
                data-bar=""
                className="sticky bottom-dock z-20 flex flex-wrap gap-2 rounded-2xl border-2 bg-card p-2 shadow-lift lg:mx-auto lg:w-fit lg:max-w-full lg:justify-center"
            >
                {waiting && insufficient ? (
                    <p id={messageId} className="basis-full px-2 pt-1 text-sm font-semibold">
                        {missingText}
                    </p>
                ) : null}
                <Button
                    size="lg"
                    onClick={handlePrimary}
                    disabled={!ready}
                    aria-disabled={phase === "tearing" || (waiting && insufficient) || undefined}
                    aria-describedby={waiting && insufficient ? messageId : undefined}
                    className="grow-3 basis-40 aria-disabled:opacity-60 lg:min-w-64 lg:grow-0"
                >
                    {phase === "reveal" ? (
                        index < lastIndex ? (
                            <ArrowRight aria-hidden="true" />
                        ) : (
                            <ListChecks aria-hidden="true" />
                        )
                    ) : (
                        <Package aria-hidden="true" />
                    )}
                    <span className="grid text-left leading-tight">
                        <span>{label}</span>
                        {waiting ? (
                            <span className="text-xs font-medium">
                                {formatCount(BOOSTER_PRICE)} pièces
                            </span>
                        ) : null}
                    </span>
                </Button>
                {phase === "reveal" ? (
                    <Button variant="outline" onClick={finish} className="shrink-0 grow lg:grow-0">
                        <FastForward aria-hidden="true" />
                        Tout révéler
                    </Button>
                ) : null}
                {waiting && insufficient ? (
                    <Button asChild size="lg" variant="outline" className="grow basis-44 lg:grow-0">
                        <Link href="/jeux/">
                            <Coins aria-hidden="true" />
                            {dailyAvailable ? "Récupérer mes pièces" : "Retour aux jeux"}
                        </Link>
                    </Button>
                ) : null}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-1">
                <DropRates pool={pool} state={state} total={entries.length} />
                {ready ? (
                    <p className="text-sm text-muted-foreground">
                        Garantie de chance : {Math.min(state.sinceRare, PITY_LIMIT - 1)} sur{" "}
                        {PITY_LIMIT - 1}
                    </p>
                ) : null}
            </div>
        </div>
    );
}
