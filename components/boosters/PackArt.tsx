import { cn } from "@/lib/utils";

interface PackArtProps {
    tearing?: boolean;
    className?: string;
}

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

// Torn-off top strip of the pack and the rest of the pack, sharing the tear line at y = 46
const FLAP_PATH = `M12 46 V18 ${crimp(12, 228, 18, 8)} V46 Z`;
const BODY_PATH = `M12 46 H228 V306 ${crimp(228, 12, 306, 316)} Z`;

/**
 * Booster pack drawn in SVG in the Dex style: red foil, crimped seals, a Poke Ball and its name.
 *
 * It is purely decorative and hidden from assistive technology, the page text says what it is.
 * While tearing, the pack shakes, a flash lights up behind it and the top strip flies off. Those
 * animations run once and only when the visitor has not asked for reduced motion, the action
 * itself is the button next to the pack.
 *
 * @param tearing - Plays the tear animation
 * @param className - Size and extra classes, the pack keeps a 12 to 17 ratio
 */
export function PackArt({ tearing = false, className }: PackArtProps) {
    return (
        <div className={cn("relative mx-auto w-48 sm:w-64", className)}>
            <span
                aria-hidden="true"
                className={cn(
                    "absolute inset-[-18%] rounded-full bg-[radial-gradient(circle,var(--accent)_0%,transparent_65%)] opacity-0",
                    tearing && "motion-safe:animate-pack-flash",
                )}
            />
            <svg
                viewBox="0 0 240 340"
                aria-hidden="true"
                focusable="false"
                className={cn(
                    "relative h-auto w-full drop-shadow-pack",
                    tearing && "motion-safe:animate-pack-shake",
                )}
            >
                <defs>
                    <linearGradient id="pack-foil" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" className="[stop-color:var(--shell-top)]" />
                        <stop offset="0.55" className="[stop-color:var(--shell-mid)]" />
                        <stop offset="1" className="[stop-color:var(--shell-bottom)]" />
                    </linearGradient>
                </defs>
                <path d={BODY_PATH} fill="url(#pack-foil)" className="stroke-ink" strokeWidth="3" />
                <path d="M60 46 H98 L52 306 H14 Z" className="fill-white/15" />
                <path d="M120 46 H134 L88 306 H74 Z" className="fill-white/10" />
                <text
                    x="120"
                    y="78"
                    textAnchor="middle"
                    className="fill-white text-[11px] font-bold tracking-[0.2em]"
                >
                    POKÉDEX DE POCHE
                </text>
                <text
                    x="120"
                    y="116"
                    textAnchor="middle"
                    className="fill-white text-[34px] font-extrabold tracking-[0.12em]"
                >
                    BOOSTER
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
                    5 CARTES
                </text>
                <g
                    className={cn(
                        "origin-bottom-right [transform-box:fill-box]",
                        tearing && "motion-safe:animate-pack-flap",
                    )}
                >
                    <path
                        d={FLAP_PATH}
                        fill="url(#pack-foil)"
                        className="stroke-ink"
                        strokeWidth="3"
                    />
                    <path
                        d="M12 46 H228"
                        className="stroke-black/25"
                        strokeWidth="2"
                        strokeDasharray="5 4"
                    />
                </g>
            </svg>
        </div>
    );
}
