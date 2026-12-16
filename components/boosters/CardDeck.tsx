"use client";

import { type CSSProperties, type PointerEvent, useRef } from "react";

import { BoosterCard } from "@/components/boosters/BoosterCard";
import { CardBack } from "@/components/boosters/CardBack";
import { RARITY_STYLES } from "@/components/boosters/rarity";
import { Tilt } from "@/components/boosters/Tilt";
import { Sparks } from "@/components/Sparks";
import { useImageReady } from "@/hooks/useImageReady";
import { type OpenedCard, rarityRank } from "@/lib/boosters";
import { artworkUrl } from "@/lib/constants";
import { cardEffect, isSwipe } from "@/lib/opening";
import { cn } from "@/lib/utils";

interface CardDeckProps {
    cards: OpenedCard[];
    index: number;
    dealing: boolean;
    animate: boolean;
    onSwipe: () => void;
}

/**
 * The deck of an opened pack: cards dealt face down, then turned one at a time on top of the pile.
 *
 * The turn waits for the artwork, then for the suspense of the rarity: rarer cards shake and glow
 * longer, send rings and a graduated dial around them, and throw more confetti. The previous card
 * flies off to the side, and a sideways swipe asks for the next one, the main button doing the same. With motion reduced only the current card
 * is drawn, face up, with nothing moving.
 *
 * @param cards - The opened cards in reveal order
 * @param index - Position of the current card
 * @param dealing - True while the pile is still being dealt, the top card then stays face down
 * @param animate - False when motion is reduced
 * @param onSwipe - Called when the visitor swipes the current card aside
 */
export function CardDeck({ cards, index, dealing, animate, onSwipe }: CardDeckProps) {
    const card = cards[index];
    const effect = cardEffect(card);
    const ready = useImageReady(artworkUrl(card.entry.id));
    const start = useRef<{ x: number; y: number } | null>(null);
    const turning = animate && !dealing && ready;
    const previous = animate && !dealing && index > 0 ? cards[index - 1] : null;
    const behind = animate ? cards.slice(index + 1) : [];
    const shiny = card.holo || rarityRank(card.entry.rarity) >= rarityRank("rare");
    const glows = card.holo || card.entry.rarity !== "common";

    const press = (event: PointerEvent<HTMLDivElement>) => {
        start.current = { x: event.clientX, y: event.clientY };
    };

    const drift = (event: PointerEvent<HTMLDivElement>) => {
        const from = start.current;

        if (!from || event.currentTarget.hasPointerCapture(event.pointerId)) return;

        const dx = Math.abs(event.clientX - from.x);

        if (dx > 10 && dx > Math.abs(event.clientY - from.y)) {
            event.currentTarget.setPointerCapture(event.pointerId);
        }
    };

    const release = (event: PointerEvent<HTMLDivElement>) => {
        const from = start.current;

        start.current = null;

        if (from && !dealing && isSwipe(event.clientX - from.x, event.clientY - from.y)) onSwipe();
    };

    return (
        <div
            className="relative grid w-full justify-items-center"
            style={
                {
                    "--glow": RARITY_STYLES[card.entry.rarity].glow,
                    "--wait": `${effect.wait}ms`,
                    "--flip": `${effect.flip}ms`,
                } as CSSProperties
            }
        >
            <div
                className="relative w-[min(15rem,100%)] touch-pan-y sm:w-[min(16.5rem,100%)]"
                onPointerDown={press}
                onPointerMove={drift}
                onPointerUp={release}
            >
                {turning && glows ? (
                    <span
                        key={`glow-${index}`}
                        aria-hidden="true"
                        className="card-glow pointer-events-none absolute -inset-[16%]"
                    />
                ) : null}
                {turning && effect.rays ? (
                    <span
                        key={`rays-${index}`}
                        aria-hidden="true"
                        className="card-halo pointer-events-none absolute top-1/2 left-1/2 aspect-square w-[190%] -translate-1/2"
                    >
                        <span className="card-dial absolute inset-0" />
                        <span className="card-pulse absolute inset-[18%]" />
                        <span className="card-pulse absolute inset-[18%] [--late:260ms]" />
                    </span>
                ) : null}
                {behind
                    .map((under, position) => (
                        <div
                            key={under.entry.id}
                            aria-hidden="true"
                            className={cn("absolute inset-0", dealing && "card-deal")}
                            style={{ "--order": behind.length - position - 1 } as CSSProperties}
                        >
                            <div
                                className="deck-under size-full"
                                style={{ "--depth": position + 1 } as CSSProperties}
                            >
                                <CardBack className="size-full" />
                            </div>
                        </div>
                    ))
                    .reverse()}
                <div
                    key={card.entry.id}
                    className={cn("relative", dealing && "card-deal")}
                    style={{ "--order": behind.length } as CSSProperties}
                >
                    <Tilt enabled={animate && !dealing && shiny} className="perspective-[70rem]">
                        {animate ? (
                            <div
                                className="card-flipper grid grid-cols-[minmax(0,1fr)]"
                                data-state={turning ? "turn" : "down"}
                                data-charged={turning && effect.wait > 300 ? "" : undefined}
                            >
                                <div className="col-start-1 row-start-1">
                                    <BoosterCard card={card} />
                                </div>
                                <CardBack className="col-start-1 row-start-1 [transform:rotateY(180deg)]" />
                            </div>
                        ) : (
                            <BoosterCard card={card} />
                        )}
                    </Tilt>
                </div>
                {previous ? (
                    <div
                        key={`out-${previous.entry.id}`}
                        aria-hidden="true"
                        inert
                        className="card-out pointer-events-none absolute inset-x-0 top-0 z-10"
                    >
                        <BoosterCard card={previous} />
                    </div>
                ) : null}
                {turning && effect.flash ? (
                    <span
                        key={`flash-${index}`}
                        aria-hidden="true"
                        className="card-flash pointer-events-none absolute -inset-[60%] z-20"
                    />
                ) : null}
                {turning ? (
                    <Sparks
                        key={`sparks-${index}`}
                        count={effect.sparks}
                        seed={card.entry.id}
                        delay={effect.wait + Math.round(effect.flip * 0.5)}
                        color={RARITY_STYLES[card.entry.rarity].glow}
                        rainbow={card.holo}
                        className="-inset-[35%] z-30"
                    />
                ) : null}
            </div>
        </div>
    );
}
