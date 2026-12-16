import { borderTrees, type Decoration, scatter } from "./meadowMap";

export type FloraKind =
    | "oak"
    | "pine"
    | "birch"
    | "fruit"
    | "bush"
    | "berries"
    | "rock"
    | "boulder"
    | "pebbles"
    | "mushrooms"
    | "stump"
    | "log"
    | "fern"
    | "blades"
    | "reeds"
    | "daisies"
    | "buttercups"
    | "bells";

export interface Flora extends Decoration {
    kind: FloraKind;
}

type Cluster = readonly [readonly FloraKind[], number, number, number, number];

// Groves and lone trees with their undergrowth: kinds, middle, how many at most and how far they spread
const WOODS: readonly Cluster[] = [
    [["oak", "oak", "pine"], 1300, 130, 8, 120],
    [["pine"], 1460, 80, 8, 130],
    [["oak", "pine"], 1720, 120, 9, 130],
    [["pine", "pine", "oak"], 1890, 250, 8, 120],
    [["oak", "birch"], 1330, 300, 6, 110],
    [["oak"], 1700, 330, 6, 110],
    [["pine", "oak"], 1850, 420, 7, 120],
    [["birch"], 1230, 190, 5, 80],
    [["oak"], 1420, 470, 4, 100],
    [["oak", "pine"], 1660, 480, 4, 90],
    [["birch", "birch", "bush"], 1910, 960, 8, 100],
    [["oak", "bush"], 160, 660, 3, 80],
    [["pine"], 150, 870, 5, 100],
    [["oak", "bush"], 560, 990, 3, 70],
    [["birch", "bush"], 1010, 560, 3, 70],
    [["oak", "bush"], 760, 540, 3, 90],
    [["oak"], 620, 180, 3, 90],
    [["pine", "bush"], 1130, 120, 5, 90],
    [["oak", "bush"], 1340, 820, 3, 70],
    [["oak", "pine", "bush"], 820, 1380, 5, 110],
    [["oak", "bush"], 1500, 1420, 4, 120],
    [["pine", "bush"], 1900, 1400, 5, 100],
    [["birch"], 1960, 660, 4, 70],
    [["birch", "oak"], 1420, 900, 5, 110],
    [["oak", "bush"], 1330, 610, 3, 80],
    [["pine", "bush"], 830, 1080, 4, 80],
    [["birch", "bush"], 1720, 960, 4, 80],
    [["oak", "pine"], 560, 1470, 4, 80],
];

// Patches of flowers, one color each
const BLOOMS: readonly Cluster[] = [
    [["daisies"], 300, 690, 12, 90],
    [["buttercups"], 450, 760, 12, 90],
    [["bells"], 350, 800, 8, 60],
    [["daisies"], 620, 750, 7, 60],
    [["bells"], 240, 610, 6, 60],
    [["daisies"], 1040, 1190, 9, 80],
    [["buttercups"], 860, 1290, 10, 80],
    [["bells"], 980, 1360, 8, 70],
    [["daisies"], 440, 470, 9, 80],
    [["buttercups"], 290, 440, 7, 60],
    [["bells"], 970, 330, 9, 80],
    [["daisies"], 1090, 250, 6, 60],
    [["buttercups"], 830, 650, 6, 60],
    [["daisies"], 1060, 860, 7, 70],
    [["bells"], 1690, 440, 5, 70],
    [["buttercups"], 1900, 690, 8, 70],
    [["daisies"], 1420, 800, 8, 80],
    [["bells"], 1140, 1000, 7, 60],
];

// Ground cover of each corner: what grows or lies there
const COVER: readonly Cluster[] = [
    [["mushrooms"], 1640, 190, 4, 90],
    [["mushrooms"], 1390, 380, 3, 70],
    [["stump"], 1460, 200, 2, 60],
    [["log"], 1680, 260, 2, 90],
    [["stump", "log"], 1260, 430, 2, 80],
    [["fern"], 1350, 210, 9, 140],
    [["fern"], 1760, 300, 9, 150],
    [["fern"], 1540, 440, 7, 120],
    [["fern", "bush"], 1240, 90, 5, 90],
    [["boulder", "rock", "rock"], 110, 1210, 4, 80],
    [["boulder", "rock"], 500, 1120, 5, 100],
    [["rock", "pebbles"], 300, 1080, 8, 160],
    [["rock", "pebbles"], 420, 1260, 8, 150],
    [["pebbles", "rock"], 180, 1260, 6, 110],
    [["boulder", "pebbles"], 660, 1250, 5, 80],
    [["rock", "pebbles"], 700, 120, 6, 80],
    [["rock", "pebbles"], 940, 130, 6, 80],
    [["reeds"], 210, 380, 6, 80],
    [["reeds"], 500, 300, 5, 60],
    [["reeds"], 1250, 1260, 5, 70],
    [["reeds"], 1850, 1120, 5, 90],
    [["reeds"], 1600, 1356, 6, 130],
    [["reeds"], 1200, 440, 4, 60],
    [["reeds"], 1100, 850, 4, 60],
    [["berries"], 1150, 900, 3, 70],
    [["berries", "bush"], 700, 950, 4, 90],
    [["berries"], 640, 560, 3, 70],
    [["boulder"], 1500, 900, 1, 30],
    [["rock"], 1330, 620, 3, 80],
    [["bush", "berries"], 1960, 450, 4, 80],
    [["rock", "pebbles"], 1290, 830, 3, 70],
    [["stump", "mushrooms"], 1420, 980, 3, 80],
    [["blades"], 1360, 760, 5, 90],
    [["blades"], 780, 1150, 5, 90],
    [["blades"], 180, 760, 4, 70],
    [["blades"], 1700, 1000, 5, 80],
    [["fern"], 660, 90, 4, 70],
];

// Fruit trees of the orchard, planted in two rows
const ORCHARD: readonly [number, number][] = [
    [1094, 1352],
    [1172, 1340],
    [1250, 1356],
    [1130, 1430],
    [1212, 1426],
];

/**
 * Plants every cluster of a list, leaving the spots and the water clear.
 *
 * @param clusters - Kinds, middle, count and spread of each cluster
 * @param seed - Changes the layout
 * @param spacing - Smallest distance between two plants of a cluster
 * @param clearance - Smallest distance to a spot
 * @returns The plants
 */
function plant(
    clusters: readonly Cluster[],
    seed: number,
    spacing: number,
    clearance: number,
): Flora[] {
    return clusters.flatMap(([kinds, x, y, count, reach], index) =>
        scatter(seed + index, { x, y, rx: reach, ry: reach * 0.7 }, count, spacing, clearance).map(
            (place, at) => ({ ...place, kind: kinds[(at + place.variant) % kinds.length] }),
        ),
    );
}

// Short tufts that break the flat ground everywhere
export const TUFTS = scatter(21, { x: 1000, y: 750, rx: 1400, ry: 1050 }, 260, 46, 50);

// Flowers, under everything that stands
export const FLOWERS: readonly Flora[] = plant(BLOOMS, 40, 30, 46);

// Everything that stands on the ground, sorted from the back to the front
export const STANDING: readonly Flora[] = [
    ...plant(WOODS, 100, 52, 84),
    ...plant(COVER, 200, 36, 56),
    ...ORCHARD.map(([x, y]) => ({ x, y, scale: 0.95, variant: 0, kind: "fruit" as const })),
    ...borderTrees().map((tree) => ({
        ...tree,
        kind: tree.variant === 0 ? ("oak" as const) : ("pine" as const),
    })),
].sort((a, b) => a.y - b.y);
