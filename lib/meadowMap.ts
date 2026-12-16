import type { Point, Size } from "./camera";
import type { Habitat, MeadowSpot } from "./meadow";
import { createRandom, type Random } from "./random";

export interface Oval extends Point {
    rx: number;
    ry: number;
}

export interface Decoration extends Point {
    scale: number;
    variant: number;
}

interface Zone extends Oval {
    habitat: Habitat;
    count: number;
}

// Size of the whole map, one unit is one CSS pixel
export const WORLD: Size = { width: 2000, height: 1500 };

// Crossroads of the paths
export const CAMP: Point = { x: 940, y: 760 };

// Middle of the view when the map opens: the camp, with a rustle under it even on a short screen
export const OPENING: Point = { x: CAMP.x - 20, y: CAMP.y + 64 };

// Lake of the south east and pond of the north west
export const LAKES: readonly Oval[] = [
    { x: 1520, y: 1100, rx: 290, ry: 195 },
    { x: 330, y: 260, rx: 150, ry: 105 },
];

// River from the north edge to the big lake
export const RIVER: readonly Point[] = [
    { x: 800, y: -40 },
    { x: 760, y: 190 },
    { x: 900, y: 390 },
    { x: 1150, y: 540 },
    { x: 1180, y: 780 },
    { x: 1340, y: 960 },
    { x: 1430, y: 1030 },
];

// Dirt paths, they all leave the camp
export const PATHS: readonly (readonly Point[])[] = [
    [CAMP, { x: 690, y: 700 }, { x: 420, y: 560 }, { x: -40, y: 540 }],
    [CAMP, { x: 1180, y: 690 }, { x: 1450, y: 700 }, { x: 1700, y: 560 }, { x: 2040, y: 540 }],
    [CAMP, { x: 900, y: 990 }, { x: 680, y: 1130 }, { x: 640, y: 1540 }],
    [CAMP, { x: 700, y: 860 }, { x: 380, y: 900 }, { x: 250, y: 1100 }],
];

// Ground of each habitat, with the number of spots it gets
export const ZONES: readonly Zone[] = [
    { habitat: "meadow", x: 940, y: 760, rx: 260, ry: 270, count: 8 },
    { habitat: "meadow", x: 440, y: 730, rx: 370, ry: 130, count: 11 },
    { habitat: "meadow", x: 940, y: 1240, rx: 210, ry: 200, count: 9 },
    { habitat: "meadow", x: 450, y: 420, rx: 320, ry: 110, count: 7 },
    { habitat: "meadow", x: 930, y: 180, rx: 120, ry: 140, count: 3 },
    { habitat: "forest", x: 1520, y: 270, rx: 440, ry: 240, count: 22 },
    { habitat: "water", x: 1520, y: 1100, rx: 370, ry: 265, count: 11 },
    { habitat: "water", x: 330, y: 260, rx: 215, ry: 165, count: 4 },
    { habitat: "rocks", x: 330, y: 1230, rx: 290, ry: 220, count: 13 },
];

// Smallest distance between two spots
export const SPOT_SPACING = 104;

// Half width of the river and of a path
export const RIVER_HALF = 38;
export const PATH_HALF = 27;

/**
 * Measures the distance from a point to a line made of segments.
 *
 * @param point - Point to measure from
 * @param line - Corners of the line, at least two
 * @returns The shortest distance
 */
export function distanceToLine(point: Point, line: readonly Point[]): number {
    let shortest = Infinity;

    for (let index = 1; index < line.length; index++) {
        const from = line[index - 1];
        const to = line[index];
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const length = dx * dx + dy * dy;
        const along = length
            ? Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / length))
            : 0;

        shortest = Math.min(
            shortest,
            Math.hypot(point.x - from.x - dx * along, point.y - from.y - dy * along),
        );
    }

    return shortest;
}

/**
 * Tells whether a point is inside an oval grown by a margin.
 *
 * @param point - Point to test
 * @param oval - Center and radii
 * @param margin - Added to both radii
 * @returns True when inside
 */
export function isInOval(point: Point, oval: Oval, margin = 0): boolean {
    const x = (point.x - oval.x) / (oval.rx + margin);
    const y = (point.y - oval.y) / (oval.ry + margin);

    return x * x + y * y <= 1;
}

/**
 * Tells whether a point is dry ground off the paths, away from the edges of the map.
 *
 * @param point - Point to test
 * @param margin - Room to keep around the water and the paths
 * @returns True when something can stand there
 */
export function isFree(point: Point, margin: number): boolean {
    if (point.x < 56 || point.x > WORLD.width - 56) return false;
    if (point.y < 56 || point.y > WORLD.height - 56) return false;
    if (LAKES.some((lake) => isInOval(point, lake, margin))) return false;
    if (distanceToLine(point, RIVER) < RIVER_HALF + margin) return false;
    if (Math.hypot(point.x - CAMP.x, point.y - CAMP.y) < 110 + margin) return false;

    return PATHS.every((path) => distanceToLine(point, path) >= PATH_HALF + margin);
}

/**
 * Draws a point inside an oval.
 *
 * @param oval - Center and radii
 * @param rng - Random source
 * @returns A point in whole units
 */
function pointIn(oval: Oval, rng: Random): Point {
    const angle = rng() * Math.PI * 2;
    const reach = Math.sqrt(rng());

    return {
        x: Math.round(oval.x + Math.cos(angle) * reach * oval.rx),
        y: Math.round(oval.y + Math.sin(angle) * reach * oval.ry),
    };
}

/**
 * Places the spots of every zone, apart from each other and on free ground.
 *
 * @returns The spots, their id is their index
 */
function placeSpots(): MeadowSpot[] {
    const rng = createRandom(7);
    const spots: MeadowSpot[] = [];

    for (const zone of ZONES) {
        let placed = 0;

        for (let tries = 0; placed < zone.count && tries < 4000; tries++) {
            const point = pointIn(zone, rng);
            const crowded = spots.some(
                (spot) => Math.hypot(spot.x - point.x, spot.y - point.y) < SPOT_SPACING,
            );

            if (crowded || !isFree(point, 30)) continue;

            spots.push({ id: spots.length, ...point, habitat: zone.habitat });
            placed++;
        }
    }

    return spots;
}

// Every place of the map that can rustle
export const SPOTS: readonly MeadowSpot[] = placeSpots();

// Spots around the camp, the first to rustle on an untouched map
export const HOME_SPOTS: readonly number[] = SPOTS.filter(
    (spot) => Math.hypot(spot.x - CAMP.x, spot.y - CAMP.y) < 320,
).map((spot) => spot.id);

/**
 * Scatters decorations over an oval, leaving the spots, the water and the paths clear.
 *
 * @param seed - Changes the layout
 * @param oval - Where to scatter
 * @param count - How many at most
 * @param spacing - Smallest distance between two of them
 * @param clearance - Smallest distance to a spot
 * @returns The decorations sorted from the back to the front
 */
export function scatter(
    seed: number,
    oval: Oval,
    count: number,
    spacing: number,
    clearance: number,
): Decoration[] {
    const rng = createRandom(seed);
    const placed: Decoration[] = [];

    for (let tries = 0; placed.length < count && tries < count * 30; tries++) {
        const point = pointIn(oval, rng);
        const near = (other: Point, distance: number) =>
            Math.hypot(other.x - point.x, other.y - point.y) < distance;

        if (!isFree(point, 14)) continue;
        if (SPOTS.some((spot) => near(spot, clearance))) continue;
        if (placed.some((other) => near(other, spacing))) continue;

        placed.push({
            ...point,
            scale: Math.round((0.8 + rng() * 0.45) * 100) / 100,
            variant: Math.floor(rng() * 3),
        });
    }

    return placed.sort((a, b) => a.y - b.y);
}

/**
 * Lines the edge of the map with trees, as a natural fence.
 *
 * @returns The trees of the border, the river and the paths stay open
 */
export function borderTrees(): Decoration[] {
    const rng = createRandom(31);
    const trees: Decoration[] = [];
    const add = (x: number, y: number) => {
        const point = { x: Math.round(x), y: Math.round(y) };

        if (distanceToLine(point, RIVER) < 70) return;
        if (PATHS.some((path) => distanceToLine(point, path) < 60)) return;
        if (SPOTS.some((spot) => Math.hypot(spot.x - x, spot.y - y) < 66)) return;

        trees.push({
            ...point,
            scale: Math.round((0.85 + rng() * 0.3) * 100) / 100,
            variant: Math.floor(rng() * 3),
        });
    };

    for (let x = 24; x < WORLD.width; x += 58) {
        add(x + rng() * 14, 26 + rng() * 16);
        add(x + rng() * 14, WORLD.height - 30 + rng() * 14);
    }

    for (let y = 90; y < WORLD.height - 60; y += 58) {
        add(24 + rng() * 14, y + rng() * 14);
        add(WORLD.width - 30 + rng() * 14, y + rng() * 14);
    }

    return trees.sort((a, b) => a.y - b.y);
}
