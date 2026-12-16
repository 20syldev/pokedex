// Fronds of the ferns of the ground, each a curve from the foot of the plant
const FERN_FRONDS = [
    "M0 0Q-14 -20 -27 -12",
    "M0 0Q-8 -30 -18 -28",
    "M0 0Q2 -32 2 -34",
    "M0 0Q10 -30 20 -28",
    "M0 0Q16 -18 28 -11",
];

// Small flowers of one patch: where each stands and how tall it is
const BLOOM_HEADS = [
    [-16, -6],
    [-4, -12],
    [9, -5],
    [17, -13],
    [3, 2],
] as const;

// Colors of the three kinds of flower patches
const BLOOM_KINDS = [
    { id: "daisies", petal: "fill-(--meadow-petal)", heart: "fill-(--meadow-gold)" },
    { id: "buttercups", petal: "fill-(--meadow-gold)", heart: "fill-(--meadow-trunk)" },
    { id: "bells", petal: "fill-(--meadow-violet)", heart: "fill-(--meadow-petal)" },
] as const;

/**
 * Drawings of the plants and stones of the map, referenced by id and placed many times.
 *
 * Each one stands on its origin, lit from the upper left, with its own shadow on the ground.
 */
export function FloraDefs() {
    return (
        <defs>
            <g id="meadow-oak">
                <ellipse cx="10" cy="3" rx="36" ry="12" className="fill-black/20" />
                <path d="M-8 4Q-4 -4-5-24H5Q4 -4 9 4Z" className="fill-(--meadow-trunk)" />
                <path d="M1-24H5Q4 -4 9 4H2Z" className="fill-black/25" />
                <path
                    d="M-34-30a19 19 0 0 1 14-25a23 23 0 0 1 40-3a19 19 0 0 1 16 27a18 18 0 0 1-20 19a26 24 0 0 1-30 1a19 19 0 0 1-20-19Z"
                    className="fill-(--meadow-tree-dark)"
                />
                <path
                    d="M-31-36a17 17 0 0 1 14-20a21 21 0 0 1 36-3a16 16 0 0 1 14 22a16 16 0 0 1-20 14a22 18 0 0 1-28 1a16 16 0 0 1-16-14Z"
                    className="fill-(--meadow-tree)"
                />
                <path
                    d="M-22-46a12 12 0 0 1 12-10a15 15 0 0 1 22-7a13 13 0 0 1-8 11a14 14 0 0 1-13 8a12 12 0 0 1-13-2Z"
                    className="fill-(--meadow-tree-light)"
                />
            </g>
            <g id="meadow-pine">
                <ellipse cx="9" cy="3" rx="28" ry="10" className="fill-black/20" />
                <rect
                    x="-5"
                    y="-14"
                    width="10"
                    height="18"
                    rx="2"
                    className="fill-(--meadow-trunk)"
                />
                <path
                    d="M0-42L30-8L18-11L9-4L0-9L-9-4L-18-11L-30-8Z"
                    className="fill-(--meadow-tree)"
                />
                <path d="M0-42L30-8L18-11L9-4L0-9Z" className="fill-(--meadow-tree-dark)" />
                <path
                    d="M0-60L24-28L13-30L6-25L0-29L-7-25L-14-30L-24-28Z"
                    className="fill-(--meadow-tree)"
                />
                <path d="M0-60L24-28L13-30L6-25L0-29Z" className="fill-(--meadow-tree-dark)" />
                <path
                    d="M0-76L17-48L8-50L0-45L-8-50L-17-48Z"
                    className="fill-(--meadow-tree-light)"
                />
                <path d="M0-76L17-48L8-50L0-45Z" className="fill-(--meadow-tree)" />
            </g>
            <g id="meadow-birch">
                <ellipse cx="8" cy="3" rx="22" ry="8" className="fill-black/20" />
                <path d="M-4 4L-3-40H3L5 4Z" className="fill-(--meadow-bark)" />
                <path
                    d="M-4-6h5M0-18h4M-3-28h4"
                    strokeWidth="2.5"
                    className="stroke-(--meadow-trunk)"
                />
                <path
                    d="M-23-44a14 14 0 0 1 10-20a17 17 0 0 1 28-2a14 14 0 0 1 9 23a14 14 0 0 1-17 11a18 14 0 0 1-18 0a14 14 0 0 1-12-12Z"
                    className="fill-(--meadow-birch)"
                />
                <path
                    d="M22-52a14 14 0 0 1 2 9a14 14 0 0 1-17 11a18 14 0 0 1-18 0q26 1 33-20Z"
                    className="fill-black/15"
                />
                <path
                    d="M-15-56a9 9 0 0 1 9-9a11 11 0 0 1 13-4a9 9 0 0 1-7 9a12 12 0 0 1-15 4Z"
                    className="fill-white/25"
                />
            </g>
            <g id="meadow-fruit">
                <use href="#meadow-oak" />
                <path
                    d="M-21-33h.1M-8-48h.1M9-52h.1M22-38h.1M2-31h.1M-13-20h.1M17-21h.1"
                    strokeWidth="9"
                    strokeLinecap="round"
                    className="stroke-(--meadow-berry)"
                />
            </g>
            <g id="meadow-shrub">
                <ellipse cx="5" cy="2" rx="28" ry="8" className="fill-black/20" />
                <path
                    d="M-26 2a11 11 0 0 1 4-18a14 14 0 0 1 22-8a14 14 0 0 1 21 8a11 11 0 0 1 5 18Z"
                    className="fill-(--meadow-tree)"
                />
                <path
                    d="M-19-10a9 9 0 0 1 8-8a12 12 0 0 1 16-6a10 10 0 0 1-8 10a12 12 0 0 1-16 4Z"
                    className="fill-(--meadow-tree-light)"
                />
            </g>
            <g id="meadow-berries">
                <use href="#meadow-shrub" />
                <path
                    d="M-14-6h.1M-4-14h.1M9-8h.1M16-14h.1M2-3h.1"
                    strokeWidth="7"
                    strokeLinecap="round"
                    className="stroke-(--meadow-berry)"
                />
            </g>
            <g id="meadow-rock">
                <ellipse cx="4" cy="6" rx="22" ry="7" className="fill-black/20" />
                <path
                    d="M-20 6L-15-9L-3-16L12-12L21 3L17 9L-12 10Z"
                    className="fill-(--meadow-rock)"
                />
                <path d="M-15-9L-3-16L12-12L2-5Z" className="fill-(--meadow-stone)" />
                <path d="M2-5L12-12L21 3L17 9L6 9Z" className="fill-black/15" />
            </g>
            <g id="meadow-boulder">
                <ellipse cx="9" cy="10" rx="40" ry="12" className="fill-black/20" />
                <path
                    d="M-36 10L-32-18L-14-36L14-33L32-16L38 8L28 15L-24 16Z"
                    className="fill-(--meadow-rock)"
                />
                <path d="M-32-18L-14-36L14-33L4-17L-12-14Z" className="fill-(--meadow-stone)" />
                <path d="M4-17L14-33L32-16L38 8L28 15L12 14Z" className="fill-black/15" />
                <path
                    d="M-12-14L-6 2L-13 12"
                    fill="none"
                    strokeWidth="2"
                    className="stroke-black/30"
                />
            </g>
            <g id="meadow-pebbles">
                <path
                    d="M-16 2a6 4 0 1 0 12 0a6 4 0 1 0-12 0M2-6a5 3.5 0 1 0 10 0a5 3.5 0 1 0-10 0M6 7a4 3 0 1 0 8 0a4 3 0 1 0-8 0"
                    className="fill-(--meadow-rock)"
                />
                <path
                    d="M-13 0h5M4-8h4"
                    strokeWidth="2"
                    strokeLinecap="round"
                    className="stroke-(--meadow-stone)"
                />
            </g>
            <g id="meadow-mushrooms">
                <ellipse cx="2" cy="3" rx="17" ry="5" className="fill-black/20" />
                <path d="M-10 3L-9-9H-3L-2 3ZM6 4L7-3H11L12 4Z" className="fill-(--meadow-bark)" />
                <path d="M-17-8Q-16-22-6-22T5-8Q-6-4-17-8Z" className="fill-(--meadow-berry)" />
                <path d="M2-2Q3-11 9-11T16-2Q9 1 2-2Z" className="fill-(--meadow-berry)" />
                <path
                    d="M-11-15h.1M-3-12h.1M8-6h.1"
                    strokeWidth="4"
                    strokeLinecap="round"
                    className="stroke-(--meadow-bark)"
                />
            </g>
            <g id="meadow-stump">
                <ellipse cx="5" cy="6" rx="24" ry="9" className="fill-black/20" />
                <path
                    d="M-18-8V4Q-22 8-24 9Q-8 13 0 12T24 8Q18 6 17 3V-8Z"
                    className="fill-(--meadow-trunk)"
                />
                <ellipse cy="-8" rx="17.5" ry="8" className="fill-(--meadow-plank)" />
                <path
                    d="M-11-8a11 5 0 1 0 22 0a11 5 0 1 0-22 0M-4-8a4 2 0 1 0 8 0a4 2 0 1 0-8 0"
                    fill="none"
                    strokeWidth="1.5"
                    className="stroke-(--meadow-trunk)"
                />
            </g>
            <g id="meadow-log">
                <ellipse cx="4" cy="10" rx="46" ry="8" className="fill-black/20" />
                <rect
                    x="-36"
                    y="-10"
                    width="70"
                    height="20"
                    rx="9"
                    className="fill-(--meadow-trunk)"
                />
                <path
                    d="M-26-4H6M-12 3h30"
                    strokeWidth="2"
                    strokeLinecap="round"
                    className="stroke-black/30"
                />
                <ellipse cx="33" rx="7" ry="10" className="fill-(--meadow-plank)" />
                <ellipse
                    cx="33"
                    rx="3"
                    ry="5"
                    fill="none"
                    strokeWidth="1.5"
                    className="stroke-(--meadow-trunk)"
                />
            </g>
            <g id="meadow-fern">
                {FERN_FRONDS.map((frond) => (
                    <path
                        key={frond}
                        d={frond}
                        fill="none"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray="2 3"
                        className="stroke-(--meadow-tree-light)"
                    />
                ))}
                {FERN_FRONDS.map((frond) => (
                    <path
                        key={frond}
                        d={frond}
                        fill="none"
                        strokeWidth="2"
                        strokeLinecap="round"
                        className="stroke-(--meadow-tree)"
                    />
                ))}
            </g>
            <g id="meadow-blades">
                <path
                    d="M-20 2Q-19-12-26-22Q-12-14-11-2Q-10-22-4-32Q1-18 0-3Q4-24 14-30Q10-14 10-3Q16-16 26-18Q18-8 18 2Z"
                    className="fill-(--meadow-tuft)"
                />
            </g>
            <g id="meadow-reeds">
                <path
                    d="M-10 2Q-12-20-18-34M0 2Q0-24 2-44M9 2Q11-18 18-30"
                    fill="none"
                    strokeWidth="3"
                    strokeLinecap="round"
                    className="stroke-(--meadow-blade-dark)"
                />
                <path
                    d="M-17-32l-3-9M2-41v-11M17-28l5-8"
                    strokeWidth="6.5"
                    strokeLinecap="round"
                    className="stroke-(--meadow-reed)"
                />
                <path d="M-14 3Q-8-12 0 3Q6-16 16 3Z" className="fill-(--meadow-blade)" />
            </g>
            {BLOOM_KINDS.map(({ id, petal, heart }) => (
                <g key={id} id={`meadow-${id}`}>
                    <path
                        d="M-18 5q2-7 5-2M-2 1q1-9 5-3M9 6q1-8 6-4"
                        fill="none"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        className="stroke-(--meadow-blade)"
                    />
                    {BLOOM_HEADS.map(([x, y]) => (
                        <g key={x} transform={`translate(${x} ${y})`}>
                            <path
                                d="M0-6a3 3 0 0 1 3 3a3 3 0 0 1 2 5a3 3 0 0 1-5 2a3 3 0 0 1-5-2a3 3 0 0 1 2-5a3 3 0 0 1 3-3Z"
                                className={petal}
                            />
                            <circle r="1.8" className={heart} />
                        </g>
                    ))}
                </g>
            ))}
            <g id="meadow-wheat">
                <path
                    d="M0 6L-6-10M0 6V-13M0 6L6-9"
                    strokeWidth="2"
                    strokeLinecap="round"
                    className="stroke-(--meadow-wheat)"
                />
                <path
                    d="M-6-10l-1-4M0-13v-5M6-9l1-4"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    className="stroke-(--meadow-wheat)"
                />
            </g>
            <path
                id="meadow-tuft"
                d="M-9 5L-7-4L-3 3L0-7L3 3L7-4L9 5Z"
                className="fill-(--meadow-tuft)"
            />
        </defs>
    );
}
