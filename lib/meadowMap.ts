import type { Point, Size } from "./camera";
import type { Habitat, MeadowSpot } from "./meadow";
import { createRandom, type Random } from "./random";
import { distanceToLine, isInOval, isNearPolygon, type Oval, roughen, smooth } from "./shape";

export interface Decoration extends Point {
    scale: number;
    variant: number;
}

export interface Cliff {
    top: readonly Point[];
    edge: readonly Point[];
    height: number;
}

export type PlaceId =
    | "camp"
    | "flowers"
    | "waterfall"
    | "pond"
    | "stones"
    | "oak"
    | "glade"
    | "mill"
    | "lake"
    | "orchard"
    | "hills";

export interface Place extends Point {
    id: PlaceId;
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

/**
 * Turns pairs of coordinates into points, to write the outlines of the map briefly.
 *
 * @param pairs - X and Y of every point
 * @returns The points
 */
function points(...pairs: readonly [number, number][]): Point[] {
    return pairs.map(([x, y]) => ({ x, y }));
}

// Big lake of the south east, pond of the north west and pool under the waterfall
export const WATERS: readonly (readonly Point[])[] = [
    smooth(
        points(
            [1236, 1092],
            [1270, 988],
            [1366, 952],
            [1446, 996],
            [1546, 936],
            [1668, 946],
            [1736, 1010],
            [1830, 1050],
            [1808, 1150],
            [1854, 1240],
            [1772, 1316],
            [1660, 1284],
            [1544, 1344],
            [1412, 1304],
            [1300, 1280],
            [1262, 1184],
        ),
        true,
    ),
    smooth(
        points(
            [190, 250],
            [262, 178],
            [352, 190],
            [436, 148],
            [496, 204],
            [462, 270],
            [490, 334],
            [406, 366],
            [322, 336],
            [228, 364],
            [178, 318],
        ),
        true,
    ),
    smooth(
        points([718, 138], [772, 112], [846, 116], [894, 152], [858, 200], [792, 214], [732, 188]),
        true,
    ),
];

// Island of the big lake, scenery only
export const ISLAND: Oval = { x: 1610, y: 1130, rx: 74, ry: 44 };

// River from the pool of the waterfall to the big lake
export const RIVER: readonly Point[] = smooth(
    points(
        [804, 170],
        [762, 252],
        [812, 338],
        [912, 398],
        [1046, 468],
        [1148, 548],
        [1186, 660],
        [1168, 784],
        [1232, 884],
        [1340, 952],
        [1420, 1016],
    ),
    false,
);

// Dirt paths, they all leave the camp
export const PATHS: readonly (readonly Point[])[] = [
    points(
        [CAMP.x, CAMP.y],
        [806, 742],
        [690, 700],
        [556, 624],
        [420, 560],
        [200, 560],
        [-40, 532],
    ),
    points(
        [CAMP.x, CAMP.y],
        [1058, 722],
        [1180, 694],
        [1320, 712],
        [1450, 692],
        [1590, 618],
        [1710, 552],
        [1870, 562],
        [2040, 532],
    ),
    points(
        [CAMP.x, CAMP.y],
        [930, 880],
        [894, 990],
        [784, 1062],
        [684, 1134],
        [636, 1300],
        [652, 1540],
    ),
    points(
        [CAMP.x, CAMP.y],
        [820, 830],
        [690, 866],
        [528, 872],
        [390, 904],
        [300, 986],
        [252, 1096],
    ),
].map((path) => smooth(path, false, 6));

// Narrow trails from the paths to the places worth the walk
export const TRAILS: readonly (readonly Point[])[] = [
    points([896, 988], [968, 1054], [1080, 1070], [1232, 1110]),
    points([566, 628], [540, 520], [602, 430], [612, 372]),
    points([612, 262], [668, 222], [722, 178]),
    points([1452, 692], [1470, 560], [1548, 452], [1562, 322]),
    points([1714, 552], [1808, 644], [1842, 764]),
    points([690, 1140], [838, 1140], [1000, 1246], [1104, 1340]),
    points([640, 1420], [520, 1440], [392, 1428], [318, 1398]),
].map((trail) => smooth(trail, false, 6));

// Highlands seen from the south: their ground and the edge their rock face hangs from
export const CLIFFS: readonly Cliff[] = [
    {
        edge: roughen(
            points(
                [496, -20],
                [536, 48],
                [604, 84],
                [690, 72],
                [764, 92],
                [842, 92],
                [928, 70],
                [1012, 88],
                [1076, 44],
                [1112, -20],
            ),
            3,
            14,
        ),
        top: points([1112, -60], [496, -60]),
        height: 56,
    },
    {
        edge: roughen(
            points(
                [30, 1190],
                [56, 1262],
                [104, 1310],
                [196, 1330],
                [300, 1318],
                [412, 1340],
                [516, 1318],
                [580, 1256],
                [608, 1180],
            ),
            5,
            16,
        ),
        top: points([606, 1120], [530, 1046], [396, 1010], [262, 1028], [150, 1016], [58, 1100]),
        height: 62,
    },
    {
        edge: roughen(
            points([86, 1134], [112, 1180], [172, 1204], [244, 1202], [300, 1170], [320, 1126]),
            8,
            10,
        ),
        top: points([296, 1092], [222, 1078], [140, 1090], [100, 1108]),
        height: 40,
    },
];

/**
 * Gives the line where the rock face of a cliff meets the ground, which thins out at both ends.
 *
 * @param cliff - Cliff with its edge and height
 * @returns One point under each point of the edge
 */
export function footOf({ edge, height }: Cliff): Point[] {
    return edge.map(({ x, y }, index) => {
        const thick = Math.min(1, Math.min(index, edge.length - 1 - index) / 5);

        return { x, y: y + height * thick };
    });
}

// Outline of the rock face of each cliff, nothing stands there
export const FACES: readonly (readonly Point[])[] = CLIFFS.map((cliff) => [
    ...cliff.edge,
    ...footOf(cliff).reverse(),
]);

// Ground kept for the places drawn on the map
export const FOOTPRINTS: readonly Oval[] = [
    { x: 1566, y: 236, rx: 124, ry: 106 },
    { x: 612, y: 316, rx: 88, ry: 70 },
    { x: 1852, y: 776, rx: 96, ry: 100 },
    { x: 1632, y: 838, rx: 132, ry: 84 },
    { x: 1170, y: 1390, rx: 118, ry: 82 },
    { x: 196, y: 1120, rx: 56, ry: 44 },
];

// Ground of each habitat, with the number of spots it gets
export const ZONES: readonly Zone[] = [
    { habitat: "meadow", x: 940, y: 760, rx: 260, ry: 270, count: 8 },
    { habitat: "meadow", x: 440, y: 730, rx: 370, ry: 130, count: 11 },
    { habitat: "meadow", x: 940, y: 1230, rx: 220, ry: 200, count: 9 },
    { habitat: "meadow", x: 450, y: 440, rx: 320, ry: 110, count: 7 },
    { habitat: "meadow", x: 990, y: 260, rx: 130, ry: 160, count: 3 },
    { habitat: "forest", x: 1500, y: 320, rx: 480, ry: 320, count: 22 },
    { habitat: "water", x: 1530, y: 1130, rx: 400, ry: 290, count: 11 },
    { habitat: "water", x: 330, y: 260, rx: 230, ry: 180, count: 4 },
    { habitat: "rocks", x: 330, y: 1190, rx: 300, ry: 250, count: 13 },
];

// Smallest distance between two spots
export const SPOT_SPACING = 104;

// Half width of the river, of a path and of a trail
export const RIVER_HALF = 42;
export const PATH_HALF = 27;
export const TRAIL_HALF = 10;

// Names of the parts of the map, the closest one to the middle of the view is shown
export const PLACES: readonly Place[] = [
    { id: "camp", x: CAMP.x, y: CAMP.y },
    { id: "flowers", x: 420, y: 720 },
    { id: "waterfall", x: 806, y: 150 },
    { id: "pond", x: 330, y: 260 },
    { id: "stones", x: 612, y: 330 },
    { id: "oak", x: 1560, y: 270 },
    { id: "glade", x: 1040, y: 330 },
    { id: "mill", x: 1790, y: 790 },
    { id: "lake", x: 1530, y: 1130 },
    { id: "orchard", x: 1100, y: 1330 },
    { id: "hills", x: 340, y: 1150 },
];

/**
 * Tells whether a point is dry ground off the paths and the places, away from the edges of the map.
 *
 * @param point - Point to test
 * @param margin - Room to keep around the water, the paths, the rock faces and the places
 * @returns True when something can stand there
 */
export function isFree(point: Point, margin: number): boolean {
    if (point.x < 56 || point.x > WORLD.width - 56) return false;
    if (point.y < 56 || point.y > WORLD.height - 56) return false;
    if (Math.hypot(point.x - CAMP.x, point.y - CAMP.y) < 110 + margin) return false;
    if (distanceToLine(point, RIVER) < RIVER_HALF + margin) return false;
    if (PATHS.some((path) => distanceToLine(point, path) < PATH_HALF + margin)) return false;
    if (TRAILS.some((trail) => distanceToLine(point, trail) < TRAIL_HALF + margin)) return false;
    if (FOOTPRINTS.some((place) => isInOval(point, place, margin))) return false;
    if (WATERS.some((water) => isNearPolygon(point, water, margin))) return false;

    return !FACES.some((face) => isNearPolygon(point, face, margin));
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
 * Tells whether a spot there could end up under the counter, the plan or the place name, which
 * cover the corners and the camera cannot move away from near the edges of the map.
 *
 * @param point - Candidate spot
 * @returns True when too close to the top, the bottom or the north east corner
 */
function isHidden({ x, y }: Point): boolean {
    return y < 120 || y > WORLD.height - 80 || (x > WORLD.width - 200 && y < 170);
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

            if (crowded || isHidden(point) || !isFree(point, 30)) continue;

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
 * Scatters decorations over an oval, leaving the spots, the water, the paths and the places clear.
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
            scale: Math.round((0.75 + rng() * 0.45) * 100) / 100,
            variant: Math.floor(rng() * 3),
        });
    }

    return placed.sort((a, b) => a.y - b.y);
}

/**
 * Lines the edge of the map with a forest of uneven depth, as a natural fence.
 *
 * @returns The trees of the border, the river, the paths, the spots and the rock faces stay open
 */
export function borderTrees(): Decoration[] {
    const rng = createRandom(31);
    const trees: Decoration[] = [];
    const add = (x: number, y: number) => {
        const point = { x: Math.round(x), y: Math.round(y) };

        if (distanceToLine(point, RIVER) < 76) return;
        if (PATHS.some((path) => distanceToLine(point, path) < 62)) return;
        if (TRAILS.some((trail) => distanceToLine(point, trail) < 44)) return;
        if (SPOTS.some((spot) => Math.hypot(spot.x - x, spot.y - y) < 70)) return;
        if (FOOTPRINTS.some((place) => isInOval(point, place, 24))) return;
        if (WATERS.some((water) => isNearPolygon(point, water, 30))) return;
        if (FACES.some((face) => isNearPolygon(point, face, 40))) return;

        trees.push({
            ...point,
            scale: Math.round((0.8 + rng() * 0.4) * 100) / 100,
            variant: Math.floor(rng() * 3),
        });
    };

    // Depth of the fringe at some distance along an edge: waves of different lengths
    const rows = (along: number, side: number) => {
        const wave = Math.sin(along / 137 + side * 2.1) + Math.sin(along / 61 + side * 5.3) * 0.6;

        return wave > 0.8 ? 3 : wave > -0.5 ? 2 : 1;
    };

    for (let x = 20; x < WORLD.width; x += 52) {
        for (let row = 0; row < rows(x, 0); row++) {
            add(x + row * 23 + rng() * 22, 34 + row * 46 + rng() * 20);
        }

        for (let row = 0; row < rows(x, 1); row++) {
            add(x + row * 27 + rng() * 22, WORLD.height - 8 - row * 44 - rng() * 18);
        }
    }

    for (let y = 80; y < WORLD.height - 50; y += 52) {
        for (let row = 0; row < rows(y, 2); row++) {
            add(24 + row * 48 + rng() * 20, y + row * 21 + rng() * 22);
        }

        for (let row = 0; row < rows(y, 3); row++) {
            add(WORLD.width - 24 - row * 48 - rng() * 20, y + row * 25 + rng() * 22);
        }
    }

    return trees.sort((a, b) => a.y - b.y);
}
