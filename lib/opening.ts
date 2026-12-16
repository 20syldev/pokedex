import type { DrawnCard, Rarity } from "./boosters";
import { createRandom, type Random } from "./random";

export interface CardEffect {
    wait: number;
    flip: number;
    sparks: number;
    rays: boolean;
    flash: boolean;
}

export interface Spark {
    x: number;
    y: number;
    turn: number;
    delay: number;
    size: number;
}

// Length of the two animated steps between the press and the first card, in milliseconds
export const OPENING_MS = { tear: 950, deal: 1100 } as const;

// A draw slower than this shows its waiting state, a faster one never flashes it
export const PENDING_MS = 200;

// Shortest delay between two presses of the main button, keeps the card flashes under three a second
export const LOCK_MS = 350;

// Longer delay after the summary shows, so one press too many does not buy another pack
export const SUMMARY_LOCK_MS = 800;

// Share of the pack width a finger travels to tear the whole strip
export const TEAR_SPAN = 0.85;

// Progress from which releasing the pointer finishes the tear
export const TEAR_COMMIT = 0.55;

// Suspense and reveal effects of each rarity, the rarer the longer and the brighter
export const CARD_EFFECTS: Record<Rarity, CardEffect> = {
    common: { wait: 60, flip: 420, sparks: 0, rays: false, flash: false },
    uncommon: { wait: 120, flip: 480, sparks: 10, rays: false, flash: false },
    rare: { wait: 480, flip: 560, sparks: 18, rays: true, flash: false },
    ultra: { wait: 850, flip: 700, sparks: 32, rays: true, flash: true },
};

/**
 * Tells how a drawn card is revealed, the holographic variant getting at least the effects of its shine.
 *
 * @param card - Drawn card with its rarity and holo flag
 * @returns Delays in milliseconds, number of sparks and whether rays and a flash are shown
 */
export function cardEffect(card: DrawnCard): CardEffect {
    const effect = CARD_EFFECTS[card.entry.rarity];

    if (!card.holo) return effect;

    return {
        ...effect,
        wait: Math.max(effect.wait, 320),
        sparks: Math.max(effect.sparks, 18),
    };
}

/**
 * Turns the horizontal distance of a drag into a tear progress, in either direction.
 *
 * @param distance - Pixels travelled since the pointer went down, negative towards the left
 * @param width - Width of the pack in pixels
 * @returns Progress from 0 (closed) to 1 (torn)
 */
export function tearProgress(distance: number, width: number): number {
    if (width <= 0) return 0;

    return Math.min(1, Math.abs(distance) / (width * TEAR_SPAN));
}

/**
 * Tells whether releasing the pointer finishes the tear: far enough, or a quick enough swipe.
 *
 * @param progress - Tear progress at release, from 0 to 1
 * @param speed - Average speed of the drag in pixels per millisecond
 * @returns True when the pack opens
 */
export function tearCommits(progress: number, speed: number): boolean {
    return progress >= TEAR_COMMIT || (progress >= 0.2 && speed >= 0.7);
}

/**
 * Tells whether a drag on a card is a sideways swipe rather than a tap or a vertical scroll.
 *
 * @param dx - Horizontal movement in pixels
 * @param dy - Vertical movement in pixels
 * @returns True for a clear horizontal movement of 48 px or more
 */
export function isSwipe(dx: number, dy: number): boolean {
    return Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.5;
}

/**
 * Converts a pointer position over a card into the two tilt factors.
 *
 * @param x - Pointer position from the left edge of the card in pixels
 * @param y - Pointer position from the top edge of the card in pixels
 * @param width - Card width in pixels
 * @param height - Card height in pixels
 * @returns x and y from -1 to 1, both 0 at the center
 */
export function tiltOf(x: number, y: number, width: number, height: number) {
    const factor = (value: number, size: number) =>
        size > 0 ? Math.max(-1, Math.min(1, (value / size) * 2 - 1)) : 0;

    return { x: factor(x, width), y: factor(y, height) };
}

/**
 * Lays out a ring of sparks around a point, the same at every call so renders stay stable.
 *
 * @param count - Number of sparks
 * @param seed - Changes the layout
 * @returns End position in percent of the burst box from its center, rotation in degrees, delay in milliseconds and size factor of each spark
 */
export function sparkRing(count: number, seed = 1): Spark[] {
    const random: Random = createRandom(seed);

    return Array.from({ length: count }, (_, index) => {
        const angle = ((index + random() * 0.6) / count) * Math.PI * 2;
        const reach = 32 + random() * 24;

        return {
            x: Math.round(Math.cos(angle) * reach),
            y: Math.round(Math.sin(angle) * reach),
            turn: Math.round(random() * 360),
            delay: Math.round(random() * 120),
            size: Math.round((0.6 + random() * 0.8) * 100) / 100,
        };
    });
}
