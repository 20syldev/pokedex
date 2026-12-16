import Image from "next/image";
import { type KeyboardEvent, type ReactNode, useId } from "react";

import { Ambient } from "@/components/meadow/Ambient";
import { Scenery } from "@/components/meadow/Scenery";
import { Sparks } from "@/components/Sparks";
import type { useCamera } from "@/hooks/useCamera";
import { useI18n } from "@/hooks/useI18n";
import { spriteUrl } from "@/lib/constants";
import type { Dweller, LootKind } from "@/lib/meadow";
import { WORLD } from "@/lib/meadowMap";
import { cn } from "@/lib/utils";

export interface Pop {
    key: number;
    x: number;
    y: number;
    coins: number;
    kind: LootKind;
    dweller?: Dweller;
}

interface FieldProps {
    camera: ReturnType<typeof useCamera>;
    pops: readonly Pop[];
    still: boolean;
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
    overlay: ReactNode;
    children: ReactNode;
}

/**
 * The window onto the map: the landscape, the rustling spots and what flies out of a searched one.
 *
 * The window is one keyboard stop, the arrow keys move it, and it is panned by drag or swipe. It
 * clips without scrolling, so focusing a spot out of sight never shifts it behind the camera. One
 * finger pans the map and two still zoom the page.
 *
 * @param camera - Position of the view, see useCamera
 * @param pops - Rewards still showing
 * @param still - Freezes every movement of the map
 * @param onKeyDown - Keys pressed in the window or on a spot
 * @param overlay - Counter and plan drawn over the corners of the window
 * @param children - The rustling spots
 */
export function Field({ camera, pops, still, onKeyDown, overlay, children }: FieldProps) {
    const i18n = useI18n();
    const hintId = useId();
    const { rootRef, viewportRef, worldRef, handlers } = camera;
    const ready = camera.view !== null;

    return (
        <div ref={rootRef} data-still={still ? "" : undefined} className="meadow relative">
            <p id={hintId} className="sr-only">
                {i18n.t("meadow.keys")}
            </p>
            <div
                ref={viewportRef}
                role="group"
                tabIndex={0}
                aria-label={i18n.t("meadow.map")}
                aria-describedby={hintId}
                onKeyDown={onKeyDown}
                onDragStart={(event) => event.preventDefault()}
                {...handlers}
                className="meadow-view relative h-[clamp(14rem,calc(100dvh-27rem),38rem)] cursor-grab touch-pinch-zoom overflow-clip rounded-3xl bg-(--meadow-ground) shadow-screen active:cursor-grabbing lg:h-[clamp(14rem,calc(100dvh-23.5rem),38rem)] min-[150rem]:h-[clamp(14rem,calc(100dvh-23.5rem),48rem)]"
            >
                <div
                    ref={worldRef}
                    style={{ width: WORLD.width, height: WORLD.height }}
                    className={cn("meadow-world absolute top-0 left-0", !ready && "opacity-0")}
                >
                    <Scenery />
                    <Ambient view={camera.view} />
                    {children}
                    {pops.map((pop) => (
                        <span
                            key={pop.key}
                            aria-hidden="true"
                            style={{ left: pop.x - 48, top: pop.y - 48 }}
                            className="pointer-events-none absolute grid size-24 place-items-center"
                        >
                            {pop.dweller ? (
                                <Image
                                    src={spriteUrl(pop.dweller.id)}
                                    alt=""
                                    width={96}
                                    height={96}
                                    unoptimized
                                    draggable={false}
                                    className="meadow-hop absolute size-19 [image-rendering:pixelated]"
                                />
                            ) : null}
                            {pop.kind === "plain" ? null : (
                                <Sparks
                                    count={pop.kind === "rare" ? 14 : 8}
                                    seed={pop.key}
                                    color="var(--meadow-gold)"
                                />
                            )}
                            {pop.coins > 0 ? (
                                <span
                                    className={cn(
                                        "meadow-coin relative rounded-full px-3 py-1 text-base font-extrabold tabular-nums shadow-card",
                                        pop.kind === "rare"
                                            ? "bg-accent text-accent-foreground"
                                            : "bg-card text-card-foreground",
                                    )}
                                >
                                    +{pop.coins}
                                </span>
                            ) : null}
                        </span>
                    ))}
                </div>
            </div>
            {overlay}
        </div>
    );
}
