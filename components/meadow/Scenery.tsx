import { memo, type ReactNode } from "react";

import { FloraDefs } from "@/components/meadow/FloraDefs";
import { LANDMARKS } from "@/components/meadow/Landmarks";
import { Terrain } from "@/components/meadow/Terrain";
import { type Flora, FLOWERS, STANDING, TUFTS } from "@/lib/meadowDecor";
import { SPOTS, WORLD } from "@/lib/meadowMap";

// Drawing used by each kind of plant, when its name differs
const DRAWINGS: Partial<Record<Flora["kind"], string>> = { bush: "shrub" };

// Lily pads of the pond and the big lake: place, turn and whether it blooms
const LILIES = [
    [262, 232, 20, true],
    [296, 214, -60, false],
    [412, 312, 140, true],
    [386, 334, 60, false],
    [1352, 1216, 0, false],
    [1388, 1238, 100, true],
    [1736, 1204, -40, false],
    [1700, 1232, 40, true],
    [1754, 1232, 170, false],
] as const;

/**
 * Places one plant.
 *
 * @param flora - Kind, position, size and variant, which mirrors some drawings
 * @returns A reference to the drawing of its kind
 */
function place({ kind, x, y, scale, variant }: Flora): ReactNode {
    return (
        <use
            key={`${kind}-${x}-${y}`}
            href={`#meadow-${DRAWINGS[kind] ?? kind}`}
            transform={`translate(${x} ${y}) scale(${variant === 1 ? -scale : scale} ${scale})`}
        />
    );
}

// Trees, stones and places, from the back to the front so the nearer ones cover the farther
const UPRIGHT: readonly ReactNode[] = [
    ...STANDING.map((flora) => ({ y: flora.y, art: place(flora) })),
    ...LANDMARKS,
]
    .sort((a, b) => a.y - b.y)
    .map(({ art }) => art);

/**
 * The fixed landscape of the map: the ground, the places worth a walk, the plants and the trees.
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
            <FloraDefs />
            <Terrain />
            {TUFTS.map((tuft) => (
                <use
                    key={`${tuft.x}-${tuft.y}`}
                    href="#meadow-tuft"
                    transform={`translate(${tuft.x} ${tuft.y}) scale(${tuft.scale})`}
                />
            ))}
            {LILIES.map(([x, y, turn, bloom]) => (
                <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
                    <path
                        d="M0 0L16-7A17 12 0 1 1 16 6Z"
                        transform={`rotate(${turn})`}
                        className="fill-(--meadow-tree-light)"
                    />
                    {bloom ? (
                        <path
                            d="M-6-1a4 4 0 0 1 4-6a4 4 0 0 1 7 1a4 4 0 0 1 1 7a7 5 0 0 1-12-2Z"
                            className="fill-(--meadow-petal)"
                        />
                    ) : null}
                </g>
            ))}
            {SPOTS.map((spot) => (
                <path
                    key={spot.id}
                    transform={`translate(${spot.x} ${spot.y + 26})`}
                    d={
                        spot.habitat === "rocks"
                            ? "M-18 0L-14-8L-8-3L-3-12L3-4L9-10L13-3L18 0Z"
                            : "M-18 0L-15-11L-9-3L-5-15L1-4L7-13L11-3L16-9L18 0Z"
                    }
                    className={
                        spot.habitat === "rocks" ? "fill-(--meadow-bush)" : "fill-(--meadow-tuft)"
                    }
                />
            ))}
            {FLOWERS.map(place)}
            {UPRIGHT}
        </svg>
    );
});
