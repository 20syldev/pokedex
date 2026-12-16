import type { PointerEvent, Ref } from "react";

import { markOffset, type Point, type View } from "@/lib/camera";
import type { LootKind, MeadowSpot } from "@/lib/meadow";
import { CAMP, FACES, PATHS, RIVER, WATERS, WORLD } from "@/lib/meadowMap";
import { toPath } from "@/lib/shape";

interface MinimapProps {
    spots: readonly (MeadowSpot & { kind: LootKind })[];
    view: View;
    markRef: Ref<HTMLSpanElement>;
    onJump: (point: Point) => void;
}

// Fixed drawing of the plan: forest, sand, meadows of the hills, paths, rock faces and water
const PLAN = (
    <>
        <ellipse cx="1570" cy="250" rx="470" ry="320" className="fill-(--meadow-shade)" />
        <ellipse cx="330" cy="1220" rx="380" ry="260" className="fill-(--meadow-sand)" />
        {PATHS.map((path, index) => (
            <path
                key={index}
                d={toPath(path, false)}
                fill="none"
                strokeWidth="56"
                className="stroke-(--meadow-path)"
            />
        ))}
        {FACES.map((face, index) => (
            <path key={index} d={toPath(face)} className="fill-(--meadow-cliff)" />
        ))}
        <path
            d={toPath(RIVER, false)}
            fill="none"
            strokeWidth="80"
            className="stroke-(--meadow-water)"
        />
        {WATERS.map((water, index) => (
            <path key={index} d={toPath(water)} className="fill-(--meadow-water)" />
        ))}
        <path d={`M${CAMP.x - 70} ${CAMP.y + 40}l70-110l70 110Z`} className="fill-(--shell-top)" />
        <circle cx="1566" cy="236" r="96" className="fill-(--meadow-tree)" />
        <path d="M1814 812l14-110h48l14 110Z" className="fill-(--meadow-wall)" />
        <path d="M1806 706q46-84 92 0Z" className="fill-(--shell-top)" />
    </>
);

/**
 * Small plan of the whole map in a corner: water, forest, places, rustling spots and the current view.
 *
 * A press moves the view there. It is a shortcut for the pointer only and hidden from assistive
 * technology, the arrow keys and the next rustle button do the same job.
 *
 * @param spots - Rustling spots
 * @param view - Current view, in world units
 * @param markRef - Mark of the view, moved by the camera
 * @param onJump - Called with the pressed point of the world
 */
export function Minimap({ spots, view, markRef, onJump }: MinimapProps) {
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
                {PLAN}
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
                ref={markRef}
                style={{
                    translate: markOffset(view, view, WORLD),
                    width: `${Math.min(100, (view.width / WORLD.width) * 100)}%`,
                    height: `${Math.min(100, (view.height / WORLD.height) * 100)}%`,
                }}
                className="meadow-window pointer-events-none absolute rounded-xs border-2 border-white outline outline-ink"
            />
        </div>
    );
}
