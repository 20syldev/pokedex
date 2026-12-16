"use client";

import { CircleCheck, Compass, Pause, Play } from "lucide-react";
import { type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { CoinBalance } from "@/components/boosters/CoinBalance";
import { Field, type Pop } from "@/components/meadow/Field";
import { Minimap } from "@/components/meadow/Minimap";
import { Spot } from "@/components/meadow/Spot";
import { Button } from "@/components/ui/button";
import { useCamera } from "@/hooks/useCamera";
import { useMeadow } from "@/hooks/useMeadow";
import { useSettings } from "@/hooks/useSettings";
import { isInView, isUnder, nearestTo, type View } from "@/lib/camera";
import { formatCount } from "@/lib/format";
import {
    CHAIN_BONUS,
    CHAIN_LENGTH,
    CHAIN_MS,
    dwellerOf,
    type Dwellers,
    findAnnouncement,
    LOOT_COINS,
    lootOf,
    MEADOW_DAY_LIMIT,
    type MeadowSpot,
} from "@/lib/meadow";
import { HOME_SPOTS, OPENING, SPOTS, WORLD } from "@/lib/meadowMap";

interface MeadowProps {
    dwellers: Dwellers;
}

// Distance of one press of an arrow key, in world units
const STEP = 160;

// Move of the view for each arrow key
const ARROWS: Record<string, readonly [number, number]> = {
    ArrowLeft: [-STEP, 0],
    ArrowRight: [STEP, 0],
    ArrowUp: [0, -STEP],
    ArrowDown: [0, STEP],
};

// A spot this far from the edges of the view is fully visible with its focus ring
const MARGIN = 44;

// Half the side of a spot button
const SPOT_HALF = 36;

// How long a reward stays on the map, in milliseconds
const POP_MS = 1000;

/**
 * Gives the middle of a view.
 *
 * @param view - Visible part of the world
 * @returns Its center point
 */
function middleOf(view: View) {
    return { x: view.x + view.width / 2, y: view.y + view.height / 2 };
}

/**
 * The tall grass game: a large map to pan, rustling spots to search for coins, up to a daily limit.
 *
 * Pointer and touch drag the map and press the spots. With the keyboard the arrows move the view,
 * N or the button goes to the next rustle and Enter searches the focused spot, after which focus
 * passes to another spot in view or back to the map. A held key does not repeat. Every find is
 * announced with the coins and the total of the day. The grass can be frozen, and stays still when
 * motion is reduced.
 *
 * @param dwellers - Pokemon that can peek out, by habitat, built on the server
 */
export function Meadow({ dwellers }: MeadowProps) {
    const meadow = useMeadow(SPOTS.length, HOME_SPOTS);
    const { prefersReducedMotion } = useSettings();
    const camera = useCamera(WORLD, OPENING, prefersReducedMotion);
    const [pops, setPops] = useState<Pop[]>([]);
    const [announcement, setAnnouncement] = useState("");
    const [chain, setChain] = useState(0);
    const [still, setStill] = useState(false);
    const popKey = useRef(0);
    const timers = useRef(new Set<number>());

    const { view, showAt, panBy, size, viewportRef } = camera;
    const capped = meadow.ready && meadow.earned >= MEADOW_DAY_LIMIT;

    const rustling = useMemo(
        () =>
            meadow.active
                .flatMap(({ id, seed }) => {
                    const spot = SPOTS[id];

                    if (!spot) return [];

                    const { kind, pick } = lootOf(seed);
                    const dweller =
                        kind === "peek" ? dwellerOf(dwellers, spot.habitat, pick) : undefined;

                    return [{ ...spot, kind, dweller }];
                })
                .sort((a, b) => a.y - b.y || a.x - b.x),
        [meadow.active, dwellers],
    );

    const focusSpot = useCallback(
        (id?: number) => {
            const viewport = viewportRef.current;
            const button = viewport?.querySelector<HTMLElement>(`[data-spot="${id}"]`);

            (button ?? viewport)?.focus({ preventScroll: true });
            viewport?.scrollIntoView({ block: "nearest" });
        },
        [viewportRef],
    );

    const later = useCallback((task: () => void, delay: number) => {
        const timer = window.setTimeout(() => {
            timers.current.delete(timer);
            task();
        }, delay);

        timers.current.add(timer);
    }, []);

    const goToNext = (keyboard: boolean) => {
        if (!view) return;

        const focused = document.activeElement?.getAttribute("data-spot");
        const others = rustling.filter((spot) => String(spot.id) !== focused);
        const outside = others.filter((spot) => !isInView(spot, view, MARGIN));
        const target = nearestTo(outside, middleOf(view)) ?? nearestTo(others, middleOf(view));

        if (!target) {
            setAnnouncement("Rien ne bruisse pour l’instant, patientez un instant.");

            return;
        }

        showAt(target);

        if (keyboard) focusSpot(target.id);
    };

    const show = (spot: MeadowSpot) => {
        if (!view) return;

        const root = viewportRef.current?.parentElement;
        const panels = [...(root?.querySelectorAll<HTMLElement>("[data-panel]") ?? [])].map(
            (panel) => ({
                x: panel.offsetLeft,
                y: panel.offsetTop,
                width: panel.offsetWidth,
                height: panel.offsetHeight,
            }),
        );

        if (isUnder(spot, view, SPOT_HALF, panels) || !isInView(spot, view, MARGIN)) showAt(spot);
    };

    const search = (id: number, keyboard: boolean) => {
        const spot = rustling.find((entry) => entry.id === id);
        const find = spot && meadow.search(id, spot.dweller?.id);

        if (!spot || !find) return;

        const key = ++popKey.current;

        setAnnouncement(findAnnouncement(find, spot.dweller));
        setChain(find.chain.count);
        setPops((current) => [
            ...current,
            {
                key,
                x: spot.x,
                y: spot.y,
                coins: find.coins,
                kind: find.kind,
                dweller: spot.dweller,
            },
        ]);
        later(() => setPops((current) => current.filter((pop) => pop.key !== key)), POP_MS);
        later(() => {
            if (popKey.current === key) setChain(0);
        }, CHAIN_MS);

        if (!keyboard || !view) return;

        const visible = rustling.filter(
            (entry) => entry.id !== id && isInView(entry, view, MARGIN),
        );

        focusSpot(nearestTo(visible, spot)?.id);
    };

    const handleKeys = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;

        if (event.repeat && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();

            return;
        }

        const arrow = ARROWS[event.key];

        if (arrow) {
            event.preventDefault();
            panBy(...arrow);
        } else if (event.key.toLowerCase() === "n") {
            event.preventDefault();
            goToNext(true);
        } else if (
            event.target === event.currentTarget &&
            (event.key === "Enter" || event.key === " ")
        ) {
            event.preventDefault();
            goToNext(true);
        }
    };

    useEffect(() => {
        const pending = timers.current;

        return () => pending.forEach((timer) => window.clearTimeout(timer));
    }, []);

    const step = chain % CHAIN_LENGTH;

    return (
        <div className="game-surface grid gap-3">
            <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
                {announcement}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-1">
                <div className="grid min-w-0 grow basis-40 gap-1 sm:max-w-72">
                    <p className="text-sm font-semibold">
                        Récolte du jour :{" "}
                        <span className="tabular-nums">
                            {meadow.ready ? formatCount(meadow.earned) : "-"} sur{" "}
                            {formatCount(MEADOW_DAY_LIMIT)}
                        </span>
                    </p>
                    <span
                        aria-hidden="true"
                        className="h-2.5 overflow-hidden rounded-full bg-secondary ring-1 ring-border ring-inset"
                    >
                        <span
                            style={{ width: `${(meadow.earned / MEADOW_DAY_LIMIT) * 100}%` }}
                            className="block h-full rounded-full bg-primary-text transition-[width] duration-300"
                        />
                    </span>
                </div>
                <CoinBalance />
            </div>
            <Field
                camera={camera}
                pops={pops}
                still={still}
                onKeyDown={handleKeys}
                overlay={
                    <>
                        <p
                            data-panel
                            className="pointer-events-none absolute top-2 left-2 flex max-w-[calc(100%-7.5rem)] max-[18rem]:max-w-[calc(100%-1rem)] flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border-2 bg-card px-3 py-1 text-sm font-semibold tabular-nums shadow-card"
                        >
                            Série : {chain}
                            <span aria-hidden="true" className="flex gap-1">
                                {Array.from({ length: CHAIN_LENGTH }, (_, index) => (
                                    <span
                                        key={index}
                                        data-seen={
                                            index < step || (chain > 0 && step === 0)
                                                ? ""
                                                : undefined
                                        }
                                        className="meadow-pip size-2.5 rounded-full transition-[background-color,scale] duration-200"
                                    />
                                ))}
                            </span>
                        </p>
                        {view ? <Minimap spots={rustling} view={size()} onJump={showAt} /> : null}
                    </>
                }
            >
                {rustling.map((spot) => (
                    <Spot
                        key={`${spot.id}-${spot.kind}`}
                        spot={spot}
                        kind={spot.kind}
                        dweller={spot.dweller}
                        reachable={view !== null && isInView(spot, view, MARGIN)}
                        onSearch={search}
                        onShow={show}
                    />
                ))}
            </Field>
            <div className="flex flex-wrap justify-center gap-2">
                <Button
                    size="lg"
                    onClick={(event) => goToNext(event.detail === 0)}
                    disabled={!view}
                    className="grow sm:grow-0"
                >
                    <Compass aria-hidden="true" />
                    Bruissement suivant
                </Button>
                {prefersReducedMotion ? null : (
                    <Button
                        size="lg"
                        variant="outline"
                        onClick={() => setStill((value) => !value)}
                        className="max-sm:size-13 max-sm:px-0 max-sm:has-[>svg]:px-0 max-[18rem]:has-[>svg]:px-0 max-[18rem]:[&>svg]:block"
                    >
                        {still ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
                        <span className="max-sm:sr-only">
                            {still ? "Animer les herbes" : "Figer les herbes"}
                        </span>
                    </Button>
                )}
            </div>
            {capped ? (
                <p className="flex items-start gap-2 rounded-2xl border-2 border-success bg-card p-3 text-sm font-medium">
                    <CircleCheck
                        aria-hidden="true"
                        className="mt-0.5 size-5 shrink-0 text-success"
                    />
                    <span>
                        Vous avez ramassé les {formatCount(MEADOW_DAY_LIMIT)} pièces du jour. Les
                        herbes bruissent toujours, sans pièces, jusqu’à demain.
                    </span>
                </p>
            ) : null}
            <p className="mx-auto max-w-prose px-1 text-center text-sm text-muted-foreground">
                Glissez la carte et touchez ce qui bruisse. Herbe : {LOOT_COINS.plain} pièce,
                Pokémon caché : {LOOT_COINS.peek}, reflets dorés : {LOOT_COINS.rare}. Toutes les{" "}
                {CHAIN_LENGTH} fouilles rapprochées : {CHAIN_BONUS} de plus.
            </p>
        </div>
    );
}
