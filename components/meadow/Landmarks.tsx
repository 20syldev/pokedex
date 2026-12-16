import type { ReactNode } from "react";

import { CAMP } from "@/lib/meadowMap";

export interface Landmark {
    y: number;
    art: ReactNode;
}

// Standing stones of the circle: offset from its middle and height, the back ones first
const STONES = [
    [-30, -48, 52],
    [32, -46, 46],
    [-70, -14, 62],
    [70, -12, 56],
    [-52, 30, 44],
    [54, 32, 50],
] as const;

// Posts of the fence of the field, along its front edge
const POSTS = [1512, 1558, 1604, 1650, 1696, 1742];

/**
 * Wooden fence running from left to right.
 *
 * @param y - Ground line of the posts
 * @returns The rails and the posts
 */
function fence(y: number) {
    return (
        <g>
            <path
                d={`M${POSTS[0]} ${y - 20}H${POSTS[POSTS.length - 1]}M${POSTS[0]} ${y - 9}H${POSTS[POSTS.length - 1]}`}
                strokeWidth="5"
                className="stroke-(--meadow-plank)"
            />
            {POSTS.map((x) => (
                <g key={x}>
                    <rect
                        x={x - 4}
                        y={y - 28}
                        width="8"
                        height="30"
                        rx="2"
                        className="fill-(--meadow-trunk)"
                    />
                    <rect
                        x={x - 4}
                        y={y - 28}
                        width="3"
                        height="30"
                        rx="1.5"
                        className="fill-(--meadow-plank)"
                    />
                </g>
            ))}
        </g>
    );
}

// Drawings of the places of the map, each sorted with the trees by the line it stands on
export const LANDMARKS: readonly Landmark[] = [
    {
        y: 150,
        art: (
            <g key="falls">
                <path
                    d="M776 76Q804 66 836 78L846 156Q806 172 768 156Z"
                    className="fill-(--meadow-water)"
                />
                <path
                    d="M786 82L781 150M798 80L797 158M812 80L815 156M826 84L832 150"
                    strokeWidth="5"
                    strokeLinecap="round"
                    className="stroke-(--meadow-foam)"
                />
                <path
                    d="M806 -20V70"
                    strokeWidth="46"
                    strokeLinecap="round"
                    className="stroke-(--meadow-water)"
                />
                <path
                    d="M776 78Q806 64 836 80"
                    fill="none"
                    strokeWidth="7"
                    strokeLinecap="round"
                    className="stroke-(--meadow-foam)"
                />
                <use href="#meadow-boulder" transform="translate(744 146) scale(0.8)" />
                <use href="#meadow-boulder" transform="translate(872 150) scale(0.9)" />
                <path
                    d="M764 156a14 10 0 1 0 28 0a14 10 0 1 0-28 0M788 164a18 12 0 1 0 36 0a18 12 0 1 0-36 0M820 157a14 10 0 1 0 28 0a14 10 0 1 0-28 0"
                    className="fill-(--meadow-foam)"
                />
            </g>
        ),
    },
    {
        y: 262,
        art: (
            <g key="oak" transform="translate(1566 262)">
                <ellipse cx="22" cy="10" rx="110" ry="34" className="fill-black/20" />
                <path
                    d="M-54 18Q-22 6-24-22L-30-86H30L24-22Q26 6 60 16Q34 16 24 10Q22 20 12 26Q10 10 0 8Q-8 18-22 24Q-18 8-24 10Q-34 20-54 18Z"
                    className="fill-(--meadow-trunk)"
                />
                <path
                    d="M6-86H30L24-22Q26 6 60 16Q34 16 24 10Q22 20 12 26Q10 10 8-20Z"
                    className="fill-black/25"
                />
                <path d="M-10 6Q-12-30 0-32T9 6Q0 2-10 6Z" className="fill-ink" />
                <path
                    d="M-104-92a46 46 0 0 1 30-58a54 54 0 0 1 80-34a50 50 0 0 1 74 40a44 44 0 0 1 22 62a44 44 0 0 1-52 30a56 40 0 0 1-72 4a48 48 0 0 1-82-44Z"
                    className="fill-(--meadow-tree-dark)"
                />
                <path
                    d="M-94-108a40 40 0 0 1 30-46a48 48 0 0 1 72-28a44 44 0 0 1 64 38a38 38 0 0 1 16 52a38 38 0 0 1-50 22a48 30 0 0 1-60 2a40 40 0 0 1-72-40Z"
                    className="fill-(--meadow-tree)"
                />
                <path
                    d="M-70-136a26 26 0 0 1 24-22a36 36 0 0 1 50-20a30 30 0 0 1-18 28a30 30 0 0 1-30 16a26 26 0 0 1-26-2ZM22-132a22 22 0 0 1 34-6a22 22 0 0 1-22 16a18 18 0 0 1-12-10Z"
                    className="fill-(--meadow-tree-light)"
                />
            </g>
        ),
    },
    {
        y: 340,
        art: (
            <g key="stones" transform="translate(612 326)">
                <ellipse rx="92" ry="60" className="fill-(--meadow-sand)" />
                <ellipse
                    rx="44"
                    ry="27"
                    fill="none"
                    strokeWidth="5"
                    strokeDasharray="12 9"
                    className="stroke-(--meadow-rock)"
                />
                {STONES.map(([x, y, height]) => (
                    <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
                        <ellipse cx="8" cy="3" rx="19" ry="7" className="fill-black/20" />
                        <path
                            d={`M-13 4L-11 ${-height + 8}L-3 ${-height}L9 ${-height + 5}L13 4Z`}
                            className="fill-(--meadow-rock)"
                        />
                        <path
                            d={`M-13 4L-11 ${-height + 8}L-3 ${-height}L-1 4Z`}
                            className="fill-(--meadow-stone)"
                        />
                        <path
                            d={`M-3 ${-height + 17}a5 5 0 1 0 .1 0M-8 ${-height + 34}q5 5 10 0`}
                            fill="none"
                            strokeWidth="2"
                            className="stroke-black/35"
                        />
                    </g>
                ))}
                <path d="M-18 2L-14-12H14L18 2Z" className="fill-(--meadow-stone)" />
                <path d="M-18 2H18V9H-18Z" className="fill-(--meadow-rock)" />
            </g>
        ),
    },
    {
        y: 724,
        art: (
            <g key="bridge" transform="translate(1180 700) rotate(-8)">
                <ellipse cy={40} rx="96" ry="14" className="fill-black/20" />
                <rect
                    x="-92"
                    y="-36"
                    width="184"
                    height="72"
                    rx="8"
                    className="fill-(--meadow-trunk)"
                />
                {[-84, -63, -42, -21, 0, 21, 42, 63].map((x) => (
                    <rect
                        key={x}
                        x={x + 2}
                        y="-30"
                        width="18"
                        height="60"
                        rx="2"
                        className="fill-(--meadow-plank)"
                    />
                ))}
                <path
                    d="M-88-38H88M-88 30H88"
                    strokeWidth="6"
                    strokeLinecap="round"
                    className="stroke-(--meadow-trunk)"
                />
                {[-84, -28, 28, 84].map((x) => (
                    <g key={x} className="fill-(--meadow-trunk)">
                        <rect x={x - 5} y="-52" width="10" height="20" rx="3" />
                        <rect x={x - 5} y="20" width="10" height="20" rx="3" />
                    </g>
                ))}
            </g>
        ),
    },
    {
        y: 790,
        art: (
            <g key="tent" transform={`translate(${CAMP.x - 62} ${CAMP.y - 14})`}>
                <ellipse cx="8" cy="30" rx="66" ry="13" className="fill-black/20" />
                <path d="M-56 30L-6-44L46 30Z" className="fill-(--shell-top)" />
                <path d="M-6-44L46 30H20Z" className="fill-black/25" />
                <path d="M-20 30L-6-18L12 30Z" className="fill-ink" />
                <path d="M-6-18L-20 30H-12Z" className="fill-(--meadow-wall)" />
                <path
                    d="M-56 30L-6-44L46 30M-6-44l-6-10M-6-44l6-10"
                    fill="none"
                    strokeWidth="4"
                    strokeLinecap="round"
                    className="stroke-white"
                />
            </g>
        ),
    },
    {
        y: 800,
        art: (
            <g key="fire" transform={`translate(${CAMP.x + 26} ${CAMP.y + 24})`}>
                <circle r="34" className="fill-(--meadow-glow)/25" />
                <path
                    d="M-17 8L17 -4M-17 -4L17 8"
                    strokeWidth="8"
                    strokeLinecap="round"
                    className="stroke-(--meadow-trunk)"
                />
                <path
                    d="M-22 6h.1M-14 14h.1M0 17h.1M14 14h.1M22 6h.1M-19 -5h.1M19 -5h.1"
                    strokeWidth="10"
                    strokeLinecap="round"
                    className="stroke-(--meadow-rock)"
                />
            </g>
        ),
    },
    {
        y: 804,
        art: (
            <g key="sign" transform={`translate(${CAMP.x + 88} ${CAMP.y + 8})`}>
                <ellipse cy="32" rx="20" ry="6" className="fill-black/20" />
                <rect
                    x="-4"
                    y="-24"
                    width="8"
                    height="56"
                    rx="3"
                    className="fill-(--meadow-trunk)"
                />
                <path d="M-24-26H18L28-17L18-8H-24Z" className="fill-(--meadow-plank)" />
                <path d="M24-2H-18L-28 7L-18 16H24Z" className="fill-(--meadow-plank)" />
                <path
                    d="M-15-17H10M-10 7H15"
                    strokeWidth="3"
                    strokeLinecap="round"
                    className="stroke-(--meadow-trunk)"
                />
            </g>
        ),
    },
    {
        y: 810,
        art: (
            <g key="mill" transform="translate(1852 810)">
                <ellipse cx="14" cy="2" rx="60" ry="15" className="fill-black/20" />
                <path d="M-38 0L-26-104H26L38 0Z" className="fill-(--meadow-wall)" />
                <path d="M6-104H26L38 0H14Z" className="fill-black/20" />
                <path d="M-34-30H34M-30-66H30" strokeWidth="3" className="stroke-black/15" />
                <path d="M-34-100Q-32-138 0-142T34-100Z" className="fill-(--shell-top)" />
                <path d="M0-142Q32-138 34-100H12Z" className="fill-black/25" />
                <path d="M-11 0V-24Q0-38 11-24V0Z" className="fill-(--meadow-trunk)" />
                <circle
                    cy="-58"
                    r="10"
                    strokeWidth="4"
                    className="fill-(--meadow-glow) stroke-(--meadow-trunk)"
                />
            </g>
        ),
    },
    {
        y: 868,
        art: (
            <g key="field">
                <path
                    d="M1520 778Q1632 764 1742 780L1754 880Q1630 894 1506 878Z"
                    className="fill-(--meadow-soil)"
                />
                {[800, 824, 848, 872].map((y) =>
                    Array.from({ length: 12 }, (_, index) => (
                        <use
                            key={`${y}-${index}`}
                            href="#meadow-wheat"
                            transform={`translate(${1532 + index * 18.5 + (y % 48 ? 6 : 0)} ${y})`}
                        />
                    )),
                )}
                {fence(894)}
            </g>
        ),
    },
    {
        y: 1140,
        art: (
            <g key="dock">
                {[1248, 1300, 1352].map((x) => (
                    <path
                        key={x}
                        d={`M${x} 1090v26M${x} 1124v26`}
                        strokeWidth="9"
                        strokeLinecap="round"
                        className="stroke-(--meadow-trunk)"
                    />
                ))}
                <rect
                    x="1218"
                    y="1096"
                    width="146"
                    height="36"
                    rx="3"
                    className="fill-(--meadow-trunk)"
                />
                {[1222, 1242, 1262, 1282, 1302, 1322, 1342].map((x) => (
                    <rect
                        key={x}
                        x={x}
                        y="1096"
                        width="16"
                        height="31"
                        rx="2"
                        className="fill-(--meadow-plank)"
                    />
                ))}
            </g>
        ),
    },
    {
        y: 1142,
        art: (
            <g key="island" transform="translate(1612 1138)">
                <use href="#meadow-rock" transform="translate(-40 6) scale(0.8)" />
                <use href="#meadow-birch" transform="translate(6 -2) scale(1.05)" />
                <use href="#meadow-reeds" transform="translate(38 14)" />
            </g>
        ),
    },
    {
        y: 1180,
        art: (
            <g key="lookout" transform="translate(196 1128)">
                <path
                    d="M-4 4v-78"
                    strokeWidth="6"
                    strokeLinecap="round"
                    className="stroke-(--meadow-trunk)"
                />
                <use href="#meadow-rock" transform="translate(-4 4)" />
                <use href="#meadow-pine" transform="translate(52 22) scale(0.8)" />
            </g>
        ),
    },
    {
        y: 1390,
        art: (
            <g key="cave" transform="translate(316 1378)">
                <path d="M-46 4Q-48-48-4-52T44 4Z" className="fill-(--meadow-cliff-dark)" />
                <path d="M-31 4Q-32-35-3-37T29 4Z" className="fill-ink" />
                <use href="#meadow-rock" transform="translate(-46 0)" />
                <use href="#meadow-rock" transform="translate(46 2) scale(1.2)" />
                <path d="M-14 4a16 5 0 1 0 32 0a16 5 0 1 0-32 0" className="fill-black/30" />
            </g>
        ),
    },
    {
        y: 1488,
        art: (
            <g key="crates" transform="translate(1292 1420)">
                <ellipse cx="6" cy="18" rx="30" ry="8" className="fill-black/20" />
                <rect
                    x="-22"
                    y="-14"
                    width="40"
                    height="30"
                    rx="3"
                    className="fill-(--meadow-plank)"
                />
                <path d="M-22-4H18M-22 6H18" strokeWidth="2" className="stroke-(--meadow-trunk)" />
                <path
                    d="M-14-16h.1M-3-19h.1M8-16h.1"
                    strokeWidth="10"
                    strokeLinecap="round"
                    className="stroke-(--meadow-berry)"
                />
            </g>
        ),
    },
];
