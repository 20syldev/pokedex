"use client";

import type { CSSProperties } from "react";

import { useI18n } from "@/hooks/useI18n";
import { useTear } from "@/hooks/useTear";
import { PACK_SIZE } from "@/lib/boosters";
import { cn } from "@/lib/utils";

interface PackArtProps {
    torn: boolean;
    pending: boolean;
    onTear: () => boolean;
    className?: string;
}

// Number of slices of the strip, each one peels on its own as the tear passes
const SLICES = 12;

/**
 * Builds a zigzag edge, the crimped seal of a foil pack.
 *
 * @param from - X of the first point
 * @param to - X of the last point, the edge goes from "from" to "to" in steps of 12
 * @param base - Y of the valleys
 * @param tip - Y of the peaks
 * @returns SVG path commands, to append to an open path
 */
function crimp(from: number, to: number, base: number, tip: number): string {
    const direction = to > from ? 1 : -1;
    const teeth = Math.abs(to - from) / 12;

    return Array.from({ length: teeth }, (_, index) => {
        const x = from + direction * 12 * index;

        return `L${x + direction * 6} ${tip} L${x + direction * 12} ${base}`;
    }).join(" ");
}

// Ragged tear line at y = 46, shared by the strip and the body so the closed pack has no gap
const TEAR_POINTS = Array.from(
    { length: 17 },
    (_, index) => `${24 + index * 12} ${index % 2 ? 43 : 49}`,
);

// Outlines of the strip that tears off and of the body it leaves
const FLAP_PATH = `M12 46 V18 ${crimp(12, 228, 18, 8)} V46 L${[...TEAR_POINTS].reverse().join(" L")} Z`;
const BODY_PATH = `M12 46 L${TEAR_POINTS.join(" L")} L228 46 V306 ${crimp(228, 12, 306, 316)} Z`;

/**
 * Booster pack drawn in SVG in the Dex style, with a strip that tears off under the finger.
 *
 * The body keeps the red foil, the crimped seals, the ball and the name. The strip is cut into
 * slices that peel one after the other, the cards rise and light pours out of the mouth, all driven
 * by the "--tear" custom property. The pack is hidden from assistive technology and needs no
 * gesture: the button under it opens it just the same (WCAG 2.5.7).
 *
 * @param torn - True once the pack is being opened
 * @param pending - True while the draw is running, the strip then stays where the finger left it
 * @param onTear - Called when a drag asks to open, returns false when the pack cannot be opened
 * @param className - Extra classes, the pack keeps a 12 to 17 ratio
 */
export function PackArt({ torn, pending, onTear, className }: PackArtProps) {
    const i18n = useI18n();
    const tear = useTear(torn, pending, onTear);

    return (
        <div
            {...tear}
            aria-hidden="true"
            data-side="left"
            className={cn(
                "pack-body relative mx-auto aspect-[12/17] w-[min(68%,clamp(9rem,calc((100dvh-31rem)*0.7),15rem))]",
                !torn && !pending && "cursor-grab active:cursor-grabbing",
                className,
            )}
        >
            <span className="pack-light pointer-events-none absolute -inset-x-[12%] bottom-[87%] h-[48%]" />
            <svg
                viewBox="0 0 240 340"
                focusable="false"
                className="relative h-full w-full overflow-visible drop-shadow-pack"
            >
                <defs>
                    <linearGradient id="pack-foil" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" className="[stop-color:var(--shell-top)]" />
                        <stop offset="0.55" className="[stop-color:var(--shell-mid)]" />
                        <stop offset="1" className="[stop-color:var(--shell-bottom)]" />
                    </linearGradient>
                </defs>
                <path d="M14 36 H226 V54 H14 Z" className="fill-[#3d0410]" />
                <g className="[transform:translateY(calc(var(--tear,0)*-26px))]">
                    {[-7, 6, -1].map((angle) => (
                        <rect
                            key={angle}
                            x="46"
                            y="42"
                            width="148"
                            height="80"
                            rx="12"
                            transform={`rotate(${angle} 120 82)`}
                            className="fill-shell-top stroke-white"
                            strokeWidth="4"
                        />
                    ))}
                </g>
                <path d={BODY_PATH} fill="url(#pack-foil)" className="stroke-ink" strokeWidth="3" />
                <path d="M60 50 H98 L52 306 H14 Z" className="fill-white/15" />
                <path d="M120 50 H134 L88 306 H74 Z" className="fill-white/10" />
                <path d="M19 54 V300 M221 54 V300" className="stroke-white/25" strokeWidth="2" />
                <text
                    x="120"
                    y="78"
                    textAnchor="middle"
                    className="fill-white text-[11px] font-bold tracking-[0.2em]"
                >
                    {i18n.t("site.name").toUpperCase()}
                </text>
                <text
                    x="120"
                    y="116"
                    textAnchor="middle"
                    className="fill-white text-[34px] font-extrabold tracking-[0.12em]"
                >
                    {i18n.t("boosters.packBadge")}
                </text>
                <circle
                    cx="120"
                    cy="196"
                    r="58"
                    className="fill-white stroke-ink"
                    strokeWidth="6"
                />
                <path d="M62 196a58 58 0 0 1 116 0Z" className="fill-shell-bottom" />
                <circle cx="120" cy="196" r="58" className="fill-none stroke-ink" strokeWidth="6" />
                <path d="M62 196h116" className="stroke-ink" strokeWidth="10" />
                <circle
                    cx="120"
                    cy="196"
                    r="19"
                    className="fill-white stroke-ink"
                    strokeWidth="6"
                />
                <circle cx="120" cy="196" r="7" className="fill-muted stroke-ink" strokeWidth="2" />
                <text
                    x="120"
                    y="294"
                    textAnchor="middle"
                    className="fill-white text-[17px] font-bold tracking-[0.18em]"
                >
                    {i18n.t("boosters.packCards", { size: PACK_SIZE })}
                </text>
            </svg>
            <span className="absolute inset-x-0 top-0 flex h-[14.7%]">
                {Array.from({ length: SLICES }, (_, index) => (
                    <svg
                        key={index}
                        viewBox={`${index * (240 / SLICES)} 0 ${240 / SLICES + 0.6} 50`}
                        preserveAspectRatio="none"
                        focusable="false"
                        className="pack-slice h-full min-w-0 flex-1 overflow-hidden"
                        style={
                            {
                                "--at-left": index / SLICES,
                                "--at-right": (SLICES - 1 - index) / SLICES,
                            } as CSSProperties
                        }
                    >
                        <path d={FLAP_PATH} className="fill-shell-top stroke-ink" strokeWidth="3" />
                        <path
                            d="M12 36 H228"
                            className="stroke-white/70"
                            strokeWidth="2"
                            strokeDasharray="5 4"
                        />
                        <path d="M24 21 l9 6 -9 6 Z M38 21 l9 6 -9 6 Z" className="fill-white" />
                    </svg>
                ))}
            </span>
            <span className="pack-rip pointer-events-none absolute inset-x-[5%] top-[11%] block">
                <span className="absolute -top-4 -left-4 block size-8 rounded-full bg-[radial-gradient(closest-side,#ffffff,rgb(255_244_194/0.85)_40%,transparent)]" />
            </span>
        </div>
    );
}
