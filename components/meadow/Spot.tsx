import Image from "next/image";
import type { CSSProperties } from "react";

import { Fringe, Plant } from "@/components/meadow/Plant";
import { useI18n } from "@/hooks/useI18n";
import { spriteUrl } from "@/lib/constants";
import { type Dweller, type LootKind, type MeadowSpot, spotLabel } from "@/lib/meadow";

interface SpotProps {
    spot: MeadowSpot;
    kind: LootKind;
    dweller?: Dweller;
    reachable: boolean;
    resting: boolean;
    onSearch: (id: number, keyboard: boolean) => void;
    onShow: (spot: MeadowSpot) => void;
}

/**
 * A rustling spot of the map: a button holding the plant, its rustle marks and what peeks out.
 *
 * The marks stay when motion is off, so a rustling spot never depends on movement alone. A golden
 * spot also shows a coin, so it is not told apart by color only, and a peeking one shows the
 * Pokemon. Only spots in view are in the tab order, and one focused by keyboard is brought into
 * view.
 *
 * @param spot - Place and habitat
 * @param kind - What the spot holds
 * @param dweller - Pokemon peeking out, for a peek spot
 * @param reachable - True when the spot is in view and so in the tab order
 * @param resting - True far out of the view, where its plant stops moving
 * @param onSearch - Called with the spot id, and whether the keyboard did it
 * @param onShow - Brings the spot into view
 */
export function Spot({ spot, kind, dweller, reachable, resting, onSearch, onShow }: SpotProps) {
    const i18n = useI18n();
    return (
        <button
            type="button"
            data-spot={spot.id}
            data-kind={kind}
            data-rest={resting ? "" : undefined}
            tabIndex={reachable ? 0 : -1}
            aria-label={spotLabel(spot.habitat, kind, dweller, i18n)}
            onClick={(event) => onSearch(spot.id, event.detail === 0)}
            onFocus={(event) => {
                if (event.currentTarget.matches(":focus-visible")) onShow(spot);
            }}
            style={{ left: spot.x - 36, top: spot.y - 36, "--beat": spot.id % 7 } as CSSProperties}
            className="meadow-spot group absolute size-18 rounded-full"
        >
            <span className="meadow-grow relative block size-full">
                <span className="absolute inset-x-1.5 bottom-0.5 h-3.5 rounded-[50%] bg-black/15" />
                <span className="meadow-live meadow-sway absolute inset-0">
                    <svg
                        aria-hidden="true"
                        viewBox="0 0 72 72"
                        className="block size-full overflow-visible"
                    >
                        <Plant habitat={spot.habitat} />
                    </svg>
                </span>
                {kind === "rare" ? (
                    <svg
                        aria-hidden="true"
                        viewBox="0 0 72 72"
                        className="absolute inset-0 size-full overflow-visible"
                    >
                        <circle
                            cx="36"
                            cy="40"
                            r="11"
                            strokeWidth="2"
                            className="fill-(--meadow-gold) stroke-ink"
                        />
                        <circle
                            cx="36"
                            cy="40"
                            r="6"
                            fill="none"
                            strokeWidth="2"
                            className="stroke-ink"
                        />
                        <path
                            d="M28.5 37Q30 32.5 35 31.5"
                            fill="none"
                            strokeWidth="2"
                            className="stroke-white"
                        />
                    </svg>
                ) : null}
                {kind === "peek" && dweller ? (
                    <>
                        <Image
                            src={spriteUrl(dweller.id)}
                            alt=""
                            width={96}
                            height={96}
                            unoptimized
                            draggable={false}
                            className="meadow-live meadow-peek pointer-events-none absolute -top-5 left-1/2 size-19 max-w-none -translate-x-1/2 [image-rendering:pixelated]"
                        />
                        <svg
                            aria-hidden="true"
                            viewBox="0 0 72 72"
                            className="absolute inset-0 size-full overflow-visible"
                        >
                            <Fringe habitat={spot.habitat} />
                        </svg>
                    </>
                ) : null}
                <span className="meadow-live meadow-marks absolute inset-0">
                    <svg
                        aria-hidden="true"
                        viewBox="0 0 72 72"
                        fill="none"
                        strokeLinecap="round"
                        className="block size-full overflow-visible"
                    >
                        <path
                            d="M5 14Q-2 24 3 36M13 20Q9 26 12 32M67 14Q74 24 69 36M59 20Q63 26 60 32"
                            strokeWidth="7"
                            className="stroke-(--meadow-halo)"
                        />
                        <path
                            d="M5 14Q-2 24 3 36M13 20Q9 26 12 32M67 14Q74 24 69 36M59 20Q63 26 60 32"
                            strokeWidth="3"
                            className="stroke-(--meadow-mark)"
                        />
                    </svg>
                </span>
            </span>
        </button>
    );
}
