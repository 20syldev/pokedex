"use client";

import { useI18n } from "@/hooks/useI18n";
import { cn } from "@/lib/utils";

interface CardBackProps {
    className?: string;
}

// Turns of the ellipses whose crossings weave the rosette of the back, in degrees
const ROSETTE = Array.from({ length: 18 }, (_, index) => index * 10);

// Graduations around the medallion, every fifth one is longer
const TICKS = Array.from({ length: 60 }, (_, index) => ({
    angle: index * 6,
    length: index % 5 === 0 ? 8 : 4,
}));

/**
 * Face down side of a booster card: the red case of the Dex, engraved, with the emblem of the app.
 *
 * A rosette of fine lines covers the red, a notched double rule frames it, and the middle holds
 * the ball of the app inside a graduated dial under the lens and the three lights of the device.
 * It is decorative and hidden from assistive technology, the card behind it says everything.
 *
 * @param className - Size and position, the back takes the box it is given
 */
export function CardBack({ className }: CardBackProps) {
    const i18n = useI18n();
    return (
        <div aria-hidden="true" className={cn("card-back overflow-hidden rounded-2xl", className)}>
            <span className="relative block size-full">
                <svg
                    focusable="false"
                    viewBox="0 0 240 336"
                    preserveAspectRatio="xMidYMid slice"
                    className="absolute inset-0 size-full"
                >
                    <g fill="none" stroke="#ffffff" strokeOpacity="0.13">
                        {ROSETTE.map((angle) => (
                            <ellipse
                                key={angle}
                                cx="120"
                                cy="168"
                                rx="190"
                                ry="62"
                                transform={`rotate(${angle} 120 168)`}
                            />
                        ))}
                    </g>
                </svg>
                <svg focusable="false" viewBox="0 0 240 336" className="absolute inset-0 size-full">
                    <path
                        d="M34 12H228V302L206 324H12V34Z"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="3"
                    />
                    <path
                        d="M37 19H221V299L203 317H19V37Z"
                        fill="none"
                        stroke="#f2b705"
                        strokeWidth="1.5"
                    />
                    <circle cx="56" cy="52" r="15" fill="#ffffff" />
                    <circle cx="56" cy="52" r="11" fill="#28a8f2" />
                    <circle cx="52" cy="48" r="3.5" fill="#ffffff" />
                    <circle cx="84" cy="44" r="4.5" fill="#ff8a94" stroke="#ffffff" />
                    <circle cx="99" cy="44" r="4.5" fill="#ffd54a" stroke="#ffffff" />
                    <circle cx="114" cy="44" r="4.5" fill="#7ee08a" stroke="#ffffff" />
                    <circle cx="120" cy="168" r="80" fill="#8c0418" />
                    <circle cx="120" cy="168" r="80" fill="none" stroke="#f2b705" strokeWidth="3" />
                    <g stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.75">
                        {TICKS.map(({ angle, length }) => (
                            <path
                                key={angle}
                                d={`M120 ${94}v${length}`}
                                transform={`rotate(${angle} 120 168)`}
                            />
                        ))}
                    </g>
                    <circle cx="120" cy="168" r="56" fill="#ffffff" />
                    <circle cx="120" cy="168" r="47" fill="#ffffff" />
                    <path d="M73 168a47 47 0 0 1 94 0Z" fill="#dc0a2d" />
                    <circle cx="120" cy="168" r="47" fill="none" stroke="#1d1a1c" strokeWidth="6" />
                    <path d="M73 168h94" stroke="#1d1a1c" strokeWidth="8" />
                    <circle
                        cx="120"
                        cy="168"
                        r="16"
                        fill="#ffffff"
                        stroke="#1d1a1c"
                        strokeWidth="6"
                    />
                    <circle cx="120" cy="168" r="6" fill="#ebe3d6" />
                    <path d="M40 270H200L208 281L200 292H40L32 281Z" fill="#ffffff" />
                    <text
                        x="120"
                        y="286"
                        textAnchor="middle"
                        fill="#8c0418"
                        className="text-[13px] font-extrabold tracking-[0.14em] uppercase"
                    >
                        {i18n.t("site.name")}
                    </text>
                </svg>
            </span>
        </div>
    );
}
