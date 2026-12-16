import { memo } from "react";

import type { Point } from "@/lib/camera";
import {
    borderTrees,
    CAMP,
    LAKES,
    PATH_HALF,
    PATHS,
    RIVER,
    RIVER_HALF,
    scatter,
    SPOTS,
    WORLD,
    ZONES,
} from "@/lib/meadowMap";

// Trees of the forest and a few lone ones, then the fence of the border
const TREES = [
    ...scatter(11, { x: 1520, y: 270, rx: 480, ry: 290 }, 46, 58, 82),
    ...scatter(12, { x: 1000, y: 750, rx: 1000, ry: 750 }, 34, 120, 90),
    ...borderTrees(),
].sort((a, b) => a.y - b.y);

// Flowers of the meadows
const FLOWERS = ZONES.filter((zone) => zone.habitat === "meadow").flatMap((zone, index) =>
    scatter(40 + index, zone, 26, 30, 44),
);

// Short tufts that break the flat ground everywhere
const TUFTS = scatter(21, { x: 1000, y: 750, rx: 1400, ry: 1050 }, 320, 44, 50);

// Stones of the hills and a few elsewhere
const STONES = [
    ...scatter(51, { x: 330, y: 1230, rx: 330, ry: 250 }, 24, 60, 58),
    ...scatter(52, { x: 1000, y: 750, rx: 950, ry: 700 }, 22, 140, 60),
];

/**
 * Draws a smooth line through the middle of the segments of a polyline.
 *
 * @param points - Corners of the line
 * @returns The path data
 */
function curve(points: readonly Point[]): string {
    const [first, ...rest] = points;
    let data = `M${first.x} ${first.y}`;

    rest.forEach((point, index) => {
        const next = rest[index + 1];

        data += next
            ? ` Q${point.x} ${point.y} ${(point.x + next.x) / 2} ${(point.y + next.y) / 2}`
            : ` L${point.x} ${point.y}`;
    });

    return data;
}

/**
 * The fixed landscape of the map: ground, water, paths, bridge, camp, trees, stones and flowers.
 *
 * Original art drawn with a few shapes, decorative for assistive technology. It is drawn once, the
 * camera only moves the layer that holds it.
 */
export const Scenery = memo(function Scenery() {
    return (
        <svg
            aria-hidden="true"
            focusable="false"
            width={WORLD.width}
            height={WORLD.height}
            viewBox={`0 0 ${WORLD.width} ${WORLD.height}`}
            className="pointer-events-none block"
        >
            <defs>
                <g id="meadow-tree">
                    <ellipse cy="22" rx="30" ry="9" className="fill-black/20" />
                    <rect
                        x="-6"
                        y="0"
                        width="12"
                        height="24"
                        rx="4"
                        className="fill-(--meadow-trunk)"
                    />
                    <circle cx="-16" cy="-8" r="22" className="fill-(--meadow-tree)" />
                    <circle cx="16" cy="-8" r="22" className="fill-(--meadow-tree)" />
                    <circle cy="-24" r="25" className="fill-(--meadow-tree)" />
                    <circle cx="-7" cy="-30" r="13" className="fill-(--meadow-tree-light)" />
                </g>
                <g id="meadow-pine">
                    <ellipse cy="24" rx="26" ry="8" className="fill-black/20" />
                    <rect
                        x="-5"
                        y="6"
                        width="10"
                        height="20"
                        rx="3"
                        className="fill-(--meadow-trunk)"
                    />
                    <path d="M-28 14L0-22L28 14Z" className="fill-(--meadow-tree)" />
                    <path d="M-23-6L0-40L23-6Z" className="fill-(--meadow-tree)" />
                    <path d="M-17-24L0-52L17-24Z" className="fill-(--meadow-tree-light)" />
                </g>
                <g id="meadow-flower">
                    <path
                        d="M0-7a4 4 0 0 1 4 4a4 4 0 0 1 3 7a4 4 0 0 1-7 2a4 4 0 0 1-7-2a4 4 0 0 1 3-7a4 4 0 0 1 4-4Z"
                        className="fill-(--meadow-petal)"
                    />
                    <circle cy="1" r="2.5" className="fill-(--meadow-gold)" />
                </g>
                <path
                    id="meadow-tuft"
                    d="M-9 5L-7-4L-3 3L0-7L3 3L7-4L9 5Z"
                    className="fill-(--meadow-tuft)"
                />
                <g id="meadow-stone">
                    <path
                        d="M-20 10L-16-6L-4-13L12-10L20 4L16 11Z"
                        className="fill-(--meadow-rock)"
                    />
                    <path d="M-16-6L-4-13L12-10L2-3Z" className="fill-white/25" />
                </g>
            </defs>

            <rect width={WORLD.width} height={WORLD.height} className="fill-(--meadow-ground)" />
            {ZONES.filter((zone) => zone.habitat !== "water").map((zone) => (
                <ellipse
                    key={`${zone.x}-${zone.y}`}
                    cx={zone.x}
                    cy={zone.y}
                    rx={zone.rx + 40}
                    ry={zone.ry + 36}
                    className={
                        zone.habitat === "rocks"
                            ? "fill-(--meadow-sand)"
                            : zone.habitat === "forest"
                              ? "fill-(--meadow-shade)"
                              : "fill-(--meadow-patch)"
                    }
                />
            ))}
            {TUFTS.map((tuft) => (
                <use
                    key={`${tuft.x}-${tuft.y}`}
                    href="#meadow-tuft"
                    transform={`translate(${tuft.x} ${tuft.y}) scale(${tuft.scale})`}
                />
            ))}

            <g className="fill-(--meadow-shore) stroke-(--meadow-shore)">
                <path
                    d={curve(RIVER)}
                    fill="none"
                    strokeWidth={RIVER_HALF * 2 + 20}
                    strokeLinecap="round"
                />
                {LAKES.map((lake) => (
                    <ellipse
                        key={lake.x}
                        cx={lake.x}
                        cy={lake.y}
                        rx={lake.rx + 12}
                        ry={lake.ry + 12}
                    />
                ))}
            </g>
            <g className="fill-(--meadow-water) stroke-(--meadow-water)">
                <path
                    d={curve(RIVER)}
                    fill="none"
                    strokeWidth={RIVER_HALF * 2}
                    strokeLinecap="round"
                />
                {LAKES.map((lake) => (
                    <ellipse key={lake.x} cx={lake.x} cy={lake.y} rx={lake.rx} ry={lake.ry} />
                ))}
            </g>
            {LAKES.map((lake) => (
                <ellipse
                    key={lake.x}
                    cx={lake.x + 8}
                    cy={lake.y + 6}
                    rx={lake.rx * 0.58}
                    ry={lake.ry * 0.55}
                    className="fill-(--meadow-deep)"
                />
            ))}
            <path
                d="M1390 1060q18-10 36 0t36 0M1580 1150q18-10 36 0t36 0M1500 1010q14-8 28 0t28 0M300 290q14-8 28 0t28 0M790 150q10-6 20 0t20 0M1150 640q10-6 20 0t20 0"
                fill="none"
                strokeWidth="4"
                strokeLinecap="round"
                className="stroke-white/45"
            />

            {PATHS.map((path, index) => (
                <path
                    key={index}
                    d={curve(path)}
                    fill="none"
                    strokeWidth={PATH_HALF * 2}
                    strokeLinecap="round"
                    className="stroke-(--meadow-path)"
                />
            ))}
            <circle cx={CAMP.x} cy={CAMP.y} r="84" className="fill-(--meadow-path)" />

            <g transform="translate(1180 700) rotate(-8)">
                <rect
                    x="-70"
                    y={-PATH_HALF - 6}
                    width="140"
                    height={PATH_HALF * 2 + 12}
                    rx="6"
                    className="fill-(--meadow-trunk)"
                />
                {[-60, -40, -20, 0, 20, 40].map((x) => (
                    <rect
                        key={x}
                        x={x + 2}
                        y={-PATH_HALF}
                        width="16"
                        height={PATH_HALF * 2}
                        rx="2"
                        className="fill-(--meadow-plank)"
                    />
                ))}
            </g>

            <g transform={`translate(${CAMP.x - 34} ${CAMP.y - 30})`}>
                <ellipse cy="28" rx="52" ry="10" className="fill-black/20" />
                <path d="M-48 28L0-42L48 28Z" className="fill-(--shell-top)" />
                <path d="M-13 28L0-22L13 28Z" className="fill-(--meadow-trunk)" />
                <path d="M-48 28L0-42L48 28" fill="none" strokeWidth="4" className="stroke-white" />
            </g>
            <g transform={`translate(${CAMP.x + 62} ${CAMP.y + 12})`}>
                <ellipse cy="30" rx="20" ry="6" className="fill-black/20" />
                <rect
                    x="-4"
                    y="-22"
                    width="8"
                    height="52"
                    rx="3"
                    className="fill-(--meadow-trunk)"
                />
                <path d="M-24-24H18L28-15L18-6H-24Z" className="fill-(--meadow-plank)" />
                <path d="M24 0H-18L-28 9L-18 18H24Z" className="fill-(--meadow-plank)" />
            </g>

            {SPOTS.map((spot) => (
                <path
                    key={spot.id}
                    transform={`translate(${spot.x} ${spot.y + 26})`}
                    d={
                        spot.habitat === "rocks"
                            ? "M-18 0C-20-12-6-14-2-9C4-16 20-10 18 0Z"
                            : "M-18 0L-15-11L-9-3L-5-15L1-4L7-13L11-3L16-9L18 0Z"
                    }
                    className={
                        spot.habitat === "rocks" ? "fill-(--meadow-bush)" : "fill-(--meadow-tuft)"
                    }
                />
            ))}

            {FLOWERS.map((flower) => (
                <use
                    key={`${flower.x}-${flower.y}`}
                    href="#meadow-flower"
                    transform={`translate(${flower.x} ${flower.y}) scale(${flower.scale})`}
                />
            ))}
            {STONES.map((stone) => (
                <use
                    key={`${stone.x}-${stone.y}`}
                    href="#meadow-stone"
                    transform={`translate(${stone.x} ${stone.y}) scale(${stone.scale})`}
                />
            ))}
            {TREES.map((tree) => (
                <use
                    key={`${tree.x}-${tree.y}`}
                    href={tree.variant === 2 ? "#meadow-pine" : "#meadow-tree"}
                    transform={`translate(${tree.x} ${tree.y}) scale(${tree.scale})`}
                />
            ))}
        </svg>
    );
});
