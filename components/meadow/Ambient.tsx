import { type CSSProperties, memo } from "react";

import { isInView, type View } from "@/lib/camera";
import { CAMP } from "@/lib/meadowMap";

// Rings on the water: place and delay in seconds
const RIPPLES = [
    [1420, 1180, 0],
    [1710, 1010, 1.6],
    [1560, 1260, 3.1],
    [1660, 1190, 4.4],
    [1350, 1040, 2.3],
    [300, 290, 0.8],
    [420, 240, 3.6],
    [860, 372, 1.9],
    [1154, 610, 4.1],
    [1204, 846, 0.4],
] as const;

// Butterflies: place, wing color and delay in seconds
const BUTTERFLIES = [
    [360, 700, "#ffd447", 0],
    [520, 760, "#ff8fc4", 2.4],
    [1010, 1220, "#ffffff", 1.2],
    [960, 340, "#8fd0ff", 3.8],
    [860, 690, "#ffd447", 5.1],
    [1090, 860, "#ff8fc4", 0.7],
    [1880, 680, "#ffffff", 4.3],
] as const;

// Flocks crossing the sky: start and delay in seconds
const BIRDS = [
    [120, 470, 0],
    [700, 980, 14],
    [1100, 180, 27],
] as const;

// Shadows of passing clouds: place, width and delay in seconds
const CLOUDS = [
    [120, 300, 460, 0],
    [860, 820, 560, -24],
    [1300, 260, 420, -48],
] as const;

// Fireflies of the night, only drawn with the dark theme
const FIREFLIES = [
    [1480, 190],
    [1640, 210],
    [1600, 330],
    [1350, 260],
    [1770, 360],
    [1520, 420],
    [1220, 150],
    [300, 330],
    [420, 160],
    [640, 260],
    [880, 700],
    [1010, 690],
    [1110, 1300],
    [1420, 1080],
    [230, 1060],
    [700, 150],
] as const;

// Leaves falling from the old oak: place and delay in seconds
const LEAVES = [
    [1490, 150, 0],
    [1612, 138, 2.6],
    [1548, 168, 4.8],
] as const;

interface AmbientProps {
    view: View | null;
}

// How far out of the view a detail goes on moving, clouds and birds travel farther
const NEAR = 240;
const FAR = 760;

/**
 * Places one moving detail on the map, resting while it is far out of sight.
 *
 * @param view - Visible part of the world, null before the first measure
 * @param x - Left of the detail
 * @param y - Top of the detail
 * @param late - Delay of its movement in seconds
 * @param reach - Distance from the view within which it moves
 * @returns The inline style and the mark of rest
 */
function at(view: View | null, x: number, y: number, late = 0, reach = NEAR) {
    return {
        style: { left: x, top: y, "--late": `${late}s` } as CSSProperties,
        "data-rest": view && !isInView({ x, y }, view, -reach) ? "" : undefined,
    };
}

/**
 * Everything that moves on the map by itself: water, smoke, mill, boat, insects, birds and clouds.
 *
 * Each detail is its own HTML box and only moves, turns, grows or fades, which the browser does
 * without drawing the map again. A drawing animated by itself would repaint the map at every frame. All of them carry "meadow-live", stopped by the pause button and
 * by reduced motion, and those far out of the view rest, which keeps panning smooth on a phone.
 * Original art, decorative for assistive technology.
 *
 * @param view - Visible part of the world, where the map settled
 */
export const Ambient = memo(function Ambient({ view }: AmbientProps) {
    return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {RIPPLES.map(([x, y, late]) => (
                <span
                    key={`${x}-${y}`}
                    {...at(view, x, y, late)}
                    className="meadow-live meadow-ripple absolute h-4 w-10"
                />
            ))}
            <span
                {...at(view, 779, 80)}
                className="absolute h-18 w-13 overflow-hidden rounded-b-2xl"
            >
                <span className="meadow-live meadow-fall absolute inset-x-0 -top-9 h-27" />
            </span>
            {[0, 0.7, 1.4].map((late, index) => (
                <span
                    key={late}
                    {...at(view, 766 + index * 24, 150 + (index % 2) * 6, late)}
                    className="meadow-live meadow-splash absolute size-8 rounded-full"
                />
            ))}

            <span
                {...at(view, CAMP.x + 11, CAMP.y - 6)}
                className="meadow-live meadow-flame absolute h-10 w-7.5"
            >
                <svg viewBox="0 0 30 40" className="block size-full">
                    <path
                        d="M15 1C18 12 28 15 27 27C27 35 21 39 15 39S3 35 3 27C3 19 9 18 10 11C13 15 16 9 15 1Z"
                        fill="#ff7a1a"
                    />
                    <path
                        d="M15 16C18 23 22 25 21 31C21 36 18 38 15 38S9 36 9 31C9 26 14 23 15 16Z"
                        fill="#ffd447"
                    />
                </svg>
            </span>
            {[0, 1.7, 3.4].map((late) => (
                <span
                    key={late}
                    {...at(view, CAMP.x + 18, CAMP.y - 12, late)}
                    className="meadow-live meadow-smoke absolute size-4 rounded-full"
                />
            ))}

            <span
                {...at(view, 1852 - 80, 700 - 80)}
                className="meadow-live meadow-blades absolute size-40"
            >
                <svg viewBox="-80 -80 160 160" className="block size-full">
                    {[0, 90, 180, 270].map((turn) => (
                        <g key={turn} transform={`rotate(${turn})`}>
                            <path
                                d="M0 0V-74"
                                strokeWidth="5"
                                strokeLinecap="round"
                                className="stroke-(--meadow-trunk)"
                            />
                            <path
                                d="M3-72H22L16-20H3Z"
                                strokeWidth="2"
                                className="fill-(--meadow-bark) stroke-(--meadow-trunk)"
                            />
                            <path
                                d="M3-58H20M3-44H18M3-32H17"
                                strokeWidth="1.5"
                                className="stroke-(--meadow-trunk)"
                            />
                        </g>
                    ))}
                    <circle r="8" className="fill-(--meadow-trunk)" />
                </svg>
            </span>

            <span {...at(view, 1352, 1136)} className="meadow-live meadow-boat absolute h-10 w-20">
                <svg viewBox="0 0 80 40" className="block size-full">
                    <ellipse cx="40" cy="30" rx="38" ry="8" className="fill-black/20" />
                    <path
                        d="M4 14Q40 4 76 14Q66 34 40 34T4 14Z"
                        className="fill-(--meadow-trunk)"
                    />
                    <path
                        d="M10 15Q40 8 70 15Q60 24 40 24T10 15Z"
                        className="fill-(--meadow-plank)"
                    />
                    <path
                        d="M28 12v11M52 12v11"
                        strokeWidth="4"
                        className="stroke-(--meadow-trunk)"
                    />
                </svg>
            </span>

            <span {...at(view, 194, 1052)} className="meadow-live meadow-flag absolute h-6.5 w-10">
                <svg viewBox="0 0 40 26" className="block size-full">
                    <path
                        d="M1 1Q12 7 24 3T39 7L34 17Q24 12 14 18T1 17Z"
                        className="fill-(--shell-top)"
                    />
                </svg>
            </span>

            {LEAVES.map(([x, y, late]) => (
                <span
                    key={x}
                    {...at(view, x, y, late)}
                    className="meadow-live meadow-leaf absolute h-2 w-3.5"
                />
            ))}

            {BUTTERFLIES.map(([x, y, color, late]) => (
                <span
                    key={`${x}-${y}`}
                    {...at(view, x, y, -late)}
                    className="meadow-live meadow-wander absolute"
                >
                    <span className="meadow-live meadow-wings block h-4 w-5">
                        <svg viewBox="-10 -8 20 16" className="block size-full">
                            <path
                                d="M0 0C-4-9-12-7-9 0C-11 6-4 9 0 2C4 9 11 6 9 0C12-7 4-9 0 0Z"
                                fill={color}
                                stroke="#1d1a1c"
                            />
                            <path
                                d="M0-4V5"
                                stroke="#1d1a1c"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                            />
                        </svg>
                    </span>
                </span>
            ))}

            {CLOUDS.map(([x, y, width, late]) => {
                const cloud = at(view, x, y, late, FAR);

                return (
                    <span
                        key={x}
                        {...cloud}
                        style={{ ...cloud.style, width, height: width * 0.55 }}
                        className="meadow-live meadow-cloud absolute"
                    />
                );
            })}

            {BIRDS.map(([x, y, late]) => (
                <span
                    key={x}
                    {...at(view, x, y, late, FAR)}
                    className="meadow-live meadow-birds absolute h-10 w-17.5"
                >
                    <svg viewBox="0 0 70 40" className="block size-full">
                        <path
                            d="M2 14q6-7 11 0q5-7 11 0M36 4q5-6 9 0q4-6 9 0M42 30q5-6 9 0q4-6 9 0"
                            fill="none"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="stroke-(--meadow-mark)"
                        />
                    </svg>
                </span>
            ))}

            {FIREFLIES.map(([x, y], index) => (
                <span
                    key={`${x}-${y}`}
                    {...at(view, x, y, -index * 0.55)}
                    className="meadow-live meadow-firefly absolute hidden size-3 rounded-full dark:block"
                />
            ))}
        </div>
    );
});
