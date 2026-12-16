import type { Habitat } from "@/lib/meadow";

interface PlantProps {
    habitat: Habitat;
}

// Fronds of a fern: control point and tip of each curve, they all leave the middle of the base
const FRONDS = [
    { cx: 22, cy: 30, x: 5, y: 36 },
    { cx: 28, cy: 16, x: 13, y: 14 },
    { cx: 40, cy: 24, x: 36, y: 6 },
    { cx: 46, cy: 16, x: 60, y: 14 },
    { cx: 52, cy: 30, x: 67, y: 38 },
];

// Leaflets along every frond, computed once
const LEAFLETS = FRONDS.flatMap(({ cx, cy, x, y }, frond) =>
    [0.34, 0.52, 0.7, 0.86].flatMap((t, step) => {
        const px = (1 - t) * (1 - t) * 36 + 2 * (1 - t) * t * cx + t * t * x;
        const py = (1 - t) * (1 - t) * 62 + 2 * (1 - t) * t * cy + t * t * y;
        const dx = 2 * (1 - t) * (cx - 36) + 2 * t * (x - cx);
        const dy = 2 * (1 - t) * (cy - 62) + 2 * t * (y - cy);
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        const size = 7 - step;

        return [-1, 1].map((side) => ({
            key: `${frond}-${step}-${side}`,
            x: Math.round(px * 10) / 10,
            y: Math.round(py * 10) / 10,
            size,
            angle: Math.round(angle + side * 52),
        }));
    }),
);

/**
 * Draws the plant of a rustling spot, one shape per habitat, in a 72 by 72 box standing on y 62.
 *
 * The colors are the meadow tokens of globals.css, so a golden spot only has to redefine them.
 *
 * @param habitat - Habitat of the spot
 */
export function Plant({ habitat }: PlantProps) {
    if (habitat === "forest") {
        return (
            <g>
                {FRONDS.map(({ cx, cy, x, y }) => (
                    <path
                        key={x}
                        d={`M36 62 Q${cx} ${cy} ${x} ${y}`}
                        fill="none"
                        strokeWidth="3"
                        strokeLinecap="round"
                        className="stroke-(--meadow-blade-dark)"
                    />
                ))}
                {LEAFLETS.map((leaf) => (
                    <ellipse
                        key={leaf.key}
                        cx={leaf.size * 0.8}
                        rx={leaf.size}
                        ry={leaf.size / 2.6}
                        transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.angle})`}
                        className="plant-edge fill-(--meadow-blade)"
                    />
                ))}
            </g>
        );
    }

    if (habitat === "water") {
        return (
            <g>
                <path
                    d="M24 62Q22 36 16 16M36 62Q36 34 35 8M48 62Q50 40 57 24"
                    fill="none"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    className="stroke-(--meadow-blade-dark)"
                />
                <path
                    d="M18 62Q14 44 4 36Q22 40 27 62ZM30 62Q30 40 24 26Q40 40 39 62ZM44 62Q52 44 68 40Q56 50 54 62Z"
                    className="plant-edge fill-(--meadow-blade)"
                />
                {[
                    [17.5, 21, -15],
                    [35, 16, -1],
                    [55, 29, 24],
                ].map(([x, y, angle]) => (
                    <rect
                        key={x}
                        x={-4}
                        y={-9}
                        width="8"
                        height="18"
                        rx="4"
                        transform={`translate(${x} ${y}) rotate(${angle})`}
                        className="plant-edge fill-(--meadow-reed)"
                    />
                ))}
            </g>
        );
    }

    if (habitat === "rocks") {
        return (
            <g>
                <path
                    d="M13 62C2 58 4 40 17 40C13 26 30 18 38 28C46 18 64 26 57 40C70 40 70 58 59 62Z"
                    className="plant-edge fill-(--meadow-bush)"
                />
                <path
                    d="M36 62L27 46M36 62L38 38M36 62L49 46"
                    fill="none"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    className="stroke-(--meadow-trunk)"
                />
                <path
                    d="M20 48q8-8 12 0q-8 6-12 0ZM32 34q9-7 12 2q-8 5-12-2ZM44 44q9-8 13 0q-8 7-13 0ZM28 58q7-7 11 0q-7 5-11 0Z"
                    className="fill-(--meadow-bush-light)"
                />
            </g>
        );
    }

    return (
        <g>
            <path
                d="M9 62C11 46 8 36 3 29C16 36 21 48 22 62ZM24 62C23 38 21 24 16 13C30 24 35 42 36 62ZM45 62C46 40 52 24 62 15C57 30 55 46 57 62Z"
                className="plant-edge fill-(--meadow-blade-dark)"
            />
            <path
                d="M15 62C16 49 15 39 10 28C24 36 27 50 28 62ZM31 62C31 36 34 20 40 7C46 24 44 44 43 62ZM47 62C49 50 56 40 68 33C61 44 60 52 61 62Z"
                className="plant-edge fill-(--meadow-blade)"
            />
        </g>
    );
}

/**
 * Draws the low leaves in front of a peeking Pokemon, so it looks out from behind the plant.
 *
 * @param habitat - Habitat of the spot
 */
export function Fringe({ habitat }: PlantProps) {
    if (habitat === "rocks") {
        return (
            <path
                d="M10 62C4 52 16 46 22 50C24 40 38 40 40 50C46 42 60 46 56 54C68 52 68 60 60 62Z"
                className="plant-edge fill-(--meadow-bush)"
            />
        );
    }

    return (
        <path
            d="M8 62L6 44L16 54L20 40L27 53L34 42L40 54L48 39L52 53L62 43L61 55L67 50L64 62Z"
            strokeLinejoin="round"
            className="plant-edge fill-(--meadow-blade)"
        />
    );
}
