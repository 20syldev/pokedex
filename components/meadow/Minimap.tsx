import type { PointerEvent } from "react";

import type { Point } from "@/lib/camera";
import type { LootKind, MeadowSpot } from "@/lib/meadow";
import { LAKES, RIVER, WORLD, ZONES } from "@/lib/meadowMap";

interface MinimapProps {
    spots: readonly (MeadowSpot & { kind: LootKind })[];
    view: { width: number; height: number };
    onJump: (point: Point) => void;
}

/**
 * Small plan of the whole map in a corner: water, forest, rustling spots and the current view.
 *
 * A press moves the view there. It is a shortcut for the pointer only and hidden from assistive
 * technology, the arrow keys and the next rustle button do the same job.
 *
 * @param spots - Rustling spots
 * @param view - Size of the current view, in world units
 * @param onJump - Called with the pressed point of the world
 */
export function Minimap({ spots, view, onJump }: MinimapProps) {
    const handlePointer = (event: PointerEvent<HTMLDivElement>) => {
        event.stopPropagation();

        if (event.button !== 0) return;

        const box = event.currentTarget.getBoundingClientRect();

        onJump({
            x: ((event.clientX - box.left) / box.width) * WORLD.width,
            y: ((event.clientY - box.top) / box.height) * WORLD.height,
        });
    };

    return (
        <div
            aria-hidden="true"
            data-panel
            onPointerDown={handlePointer}
            className="meadow-mini absolute top-2 right-2 aspect-4/3 w-24 cursor-pointer overflow-hidden rounded-lg border-2 border-white bg-(--meadow-ground) shadow-card transition-[scale,opacity] duration-200 hover:opacity-100 active:scale-95 max-[18rem]:hidden sm:w-36 forced-colors:hidden"
        >
            <svg viewBox={`0 0 ${WORLD.width} ${WORLD.height}`} className="block size-full">
                {ZONES.filter((zone) => zone.habitat === "forest").map((zone) => (
                    <ellipse
                        key={zone.x}
                        cx={zone.x}
                        cy={zone.y}
                        rx={zone.rx + 40}
                        ry={zone.ry + 36}
                        className="fill-(--meadow-tree)"
                    />
                ))}
                <polyline
                    points={RIVER.map((point) => `${point.x},${point.y}`).join(" ")}
                    fill="none"
                    strokeWidth="80"
                    className="stroke-(--meadow-water)"
                />
                {LAKES.map((lake) => (
                    <ellipse
                        key={lake.x}
                        cx={lake.x}
                        cy={lake.y}
                        rx={lake.rx}
                        ry={lake.ry}
                        className="fill-(--meadow-water)"
                    />
                ))}
                {spots.map((spot) => (
                    <circle
                        key={spot.id}
                        cx={spot.x}
                        cy={spot.y}
                        r="34"
                        strokeWidth="14"
                        className={
                            spot.kind === "rare"
                                ? "fill-(--meadow-gold) stroke-ink"
                                : "fill-white stroke-ink"
                        }
                    />
                ))}
            </svg>
            <span
                style={{
                    width: `${Math.min(100, (view.width / WORLD.width) * 100)}%`,
                    height: `${Math.min(100, (view.height / WORLD.height) * 100)}%`,
                }}
                className="meadow-window pointer-events-none absolute rounded-xs border-2 border-white outline outline-ink"
            />
        </div>
    );
}
