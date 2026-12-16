import {
    CLIFFS,
    footOf,
    ISLAND,
    PATH_HALF,
    PATHS,
    RIVER,
    RIVER_HALF,
    TRAIL_HALF,
    TRAILS,
    WATERS,
    WORLD,
} from "@/lib/meadowMap";
import { blob, type Oval, toPath } from "@/lib/shape";

// Soft patches of lighter and darker grass, so no large area stays flat
const LIGHT_PATCHES = (
    [
        [260, 560, 300, 130],
        [1010, 330, 210, 150],
        [1330, 640, 250, 110],
        [1800, 640, 230, 120],
        [760, 1330, 200, 150],
        [1430, 1440, 320, 110],
        [620, 120, 150, 120],
    ] as const
).map(([x, y, rx, ry], index) => toPath(blob({ x, y, rx, ry }, 60 + index, 0.26)));

// Meadows of richer grass
const MEADOWS = (
    [
        [940, 750, 320, 250],
        [430, 720, 370, 170],
        [950, 1230, 290, 220],
        [430, 440, 340, 140],
        [1030, 220, 170, 190],
        [1180, 990, 150, 110],
        [1900, 950, 180, 200],
    ] as const
).map(([x, y, rx, ry], index) => toPath(blob({ x, y, rx, ry }, 80 + index, 0.2)));

// Floor of the forest, a wide dark patch
const FOREST = toPath(blob({ x: 1570, y: 250, rx: 480, ry: 330 }, 92, 0.16));

// Darker hollows inside the forest
const HOLLOWS = (
    [
        [1360, 150, 160, 100],
        [1800, 210, 180, 120],
        [1780, 440, 170, 90],
        [1380, 410, 120, 80],
    ] as const
).map(([x, y, rx, ry], index) => toPath(blob({ x, y, rx, ry }, 95 + index, 0.3)));

// Bare sandy ground of the hills
const SCREE = toPath(blob({ x: 330, y: 1220, rx: 390, ry: 270 }, 99, 0.15));

// The clearing of the old oak and the mound of the windmill
const CLEARING: Oval = { x: 1566, y: 248, rx: 160, ry: 118 };
const MOUND: Oval = { x: 1852, y: 790, rx: 124, ry: 92 };

// Outlines of the waters, and of the island of the big lake
const WATER_PATHS = WATERS.map((water) => toPath(water));
const RIVER_PATH = toPath(RIVER, false);
const ISLAND_PATH = toPath(blob(ISLAND, 17, 0.2));

// Short strokes of light on the water
const GLINTS =
    "M1390 1060q18-10 36 0t36 0M1680 1210q18-10 36 0t36 0M1500 1010q14-8 28 0t28 0M300 290q14-8 28 0t28 0M778 176q10-6 20 0t20 0M1150 640q10-6 20 0t20 0M880 380q10-6 20 0t20 0M1420 1250q18-10 36 0t36 0";

/**
 * The ground of the map: grass patches, forest floor, hills and their rock faces, water and roads.
 *
 * Every outline is irregular and each water has a sandy shore, a shallow rim and a deep middle. The
 * cliffs are seen from the south, their face falls below the edge of their top.
 */
export function Terrain() {
    return (
        <g>
            <rect width={WORLD.width} height={WORLD.height} className="fill-(--meadow-ground)" />
            {LIGHT_PATCHES.map((path) => (
                <path key={path} d={path} className="fill-(--meadow-bright)" />
            ))}
            {MEADOWS.map((path) => (
                <path key={path} d={path} className="fill-(--meadow-patch)" />
            ))}
            <path
                d={FOREST}
                strokeWidth="30"
                className="fill-(--meadow-shade) stroke-(--meadow-patch)"
            />
            {HOLLOWS.map((path) => (
                <path key={path} d={path} className="fill-(--meadow-hollow)" />
            ))}
            <ellipse
                cx={CLEARING.x}
                cy={CLEARING.y}
                rx={CLEARING.rx}
                ry={CLEARING.ry}
                className="fill-(--meadow-bright)"
            />
            <path
                d={SCREE}
                strokeWidth="26"
                className="fill-(--meadow-sand) stroke-(--meadow-patch)"
            />
            <ellipse
                cx={MOUND.x}
                cy={MOUND.y + 16}
                rx={MOUND.rx}
                ry={MOUND.ry}
                className="fill-black/20"
            />
            <ellipse
                cx={MOUND.x}
                cy={MOUND.y}
                rx={MOUND.rx}
                ry={MOUND.ry}
                className="fill-(--meadow-highland)"
            />

            {CLIFFS.map((cliff, index) => {
                const { top, edge, height } = cliff;
                const foot = footOf(cliff);

                return (
                    <g key={index}>
                        <path
                            d={toPath(
                                foot.map(({ x, y }) => ({ x: x + 14, y: y + 12 })),
                                false,
                            )}
                            fill="none"
                            strokeWidth="20"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="stroke-black/20"
                        />
                        <path
                            d={toPath([...edge, ...[...foot].reverse()])}
                            className="fill-(--meadow-cliff)"
                        />
                        <path
                            d={edge
                                .slice(4, -4)
                                .filter((_, at) => at % 2 === 0)
                                .map(
                                    ({ x, y }, at) =>
                                        `M${x} ${y + 8 + (at % 3) * 5}l${(at % 2) * 6 - 3} ${height * 0.6}`,
                                )
                                .join("")}
                            fill="none"
                            strokeWidth="4"
                            strokeLinecap="round"
                            className="stroke-(--meadow-cliff-dark)"
                        />
                        <path
                            d={toPath(foot, false)}
                            fill="none"
                            strokeWidth="9"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="stroke-(--meadow-cliff-dark)"
                        />
                        <path d={toPath([...edge, ...top])} className="fill-(--meadow-highland)" />
                        <path
                            d={toPath(edge, false)}
                            fill="none"
                            strokeWidth="7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="stroke-(--meadow-rim)"
                        />
                    </g>
                );
            })}

            <g fill="none" strokeLinejoin="round" strokeLinecap="round">
                {WATER_PATHS.map((path) => (
                    <path
                        key={path}
                        d={path}
                        strokeWidth="30"
                        className="stroke-(--meadow-shore)"
                    />
                ))}
                <path
                    d={RIVER_PATH}
                    strokeWidth={RIVER_HALF * 2 + 14}
                    className="stroke-(--meadow-shore)"
                />
            </g>
            {WATER_PATHS.map((path) => (
                <path key={path} d={path} className="fill-(--meadow-water)" />
            ))}
            <path
                d={RIVER_PATH}
                fill="none"
                strokeWidth={RIVER_HALF * 2 - 14}
                strokeLinecap="round"
                className="stroke-(--meadow-water)"
            />
            <path
                d={RIVER_PATH}
                fill="none"
                strokeWidth={RIVER_HALF - 6}
                strokeLinecap="round"
                className="stroke-(--meadow-deep)"
            />
            {WATER_PATHS.map((path, index) => (
                <g key={path}>
                    <clipPath id={`meadow-water-${index}`}>
                        <path d={path} />
                    </clipPath>
                    <g clipPath={`url(#meadow-water-${index})`} fill="none">
                        <path d={path} strokeWidth="34" className="stroke-(--meadow-shallow)" />
                        <path
                            d={path}
                            strokeWidth="7"
                            strokeDasharray="22 46 8 70"
                            className="stroke-(--meadow-foam)"
                        />
                    </g>
                </g>
            ))}
            {[
                [1520, 1150, 170, 96],
                [1690, 1070, 76, 46],
                [330, 268, 82, 52],
            ].map(([x, y, rx, ry], index) => (
                <path
                    key={x}
                    d={toPath(blob({ x, y, rx, ry }, 30 + index, 0.25))}
                    className="fill-(--meadow-deep)"
                />
            ))}
            <path
                d={ISLAND_PATH}
                strokeWidth="24"
                className="fill-(--meadow-shallow) stroke-(--meadow-shallow)"
            />
            <path
                d={ISLAND_PATH}
                strokeWidth="10"
                className="fill-(--meadow-highland) stroke-(--meadow-shore)"
            />
            <path
                d={GLINTS}
                fill="none"
                strokeWidth="4"
                strokeLinecap="round"
                className="stroke-white/45"
            />

            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                {TRAILS.map((trail, index) => (
                    <path
                        key={index}
                        d={toPath(trail, false)}
                        strokeWidth={TRAIL_HALF * 2}
                        strokeDasharray="14 22"
                        className="stroke-(--meadow-path)"
                    />
                ))}
                {PATHS.map((path, index) => (
                    <path
                        key={index}
                        d={toPath(path, false)}
                        strokeWidth={PATH_HALF * 2 + 10}
                        className="stroke-(--meadow-path-edge)"
                    />
                ))}
                {PATHS.map((path, index) => (
                    <path
                        key={index}
                        d={toPath(path, false)}
                        strokeWidth={PATH_HALF * 2}
                        className="stroke-(--meadow-path)"
                    />
                ))}
                {PATHS.map((path, index) => (
                    <path
                        key={index}
                        d={toPath(path, false)}
                        strokeWidth="7"
                        strokeDasharray="1 46 1 71 1 33"
                        className="stroke-(--meadow-path-edge)"
                    />
                ))}
            </g>
        </g>
    );
}
