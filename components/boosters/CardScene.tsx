import type { PokemonType } from "@/types/pokemon";

interface CardSceneProps {
    type: PokemonType;
}

type Motif =
    "hills" | "woods" | "waves" | "peaks" | "embers" | "night" | "clouds" | "shards" | "rings";

// Landscape drawn behind the artwork for each type
const MOTIFS: Record<PokemonType, Motif> = {
    normal: "hills",
    fire: "embers",
    water: "waves",
    grass: "woods",
    electric: "clouds",
    ice: "shards",
    fighting: "peaks",
    poison: "night",
    ground: "peaks",
    flying: "clouds",
    psychic: "rings",
    bug: "woods",
    rock: "peaks",
    ghost: "night",
    dragon: "peaks",
    dark: "night",
    steel: "shards",
    fairy: "hills",
};

// Far, middle and near layers of each landscape, in a box of 120 by 100
const LAYERS: Record<Motif, readonly [string, string, string]> = {
    hills: [
        "M0 62C18 46 34 46 52 58S92 44 120 52V100H0Z",
        "M0 74C24 60 46 62 66 72S100 66 120 70V100H0Z",
        "M0 86C30 76 58 82 80 86S106 80 120 82V100H0Z",
    ],
    woods: [
        "M0 58L8 40L15 56L24 32L33 56L41 44L49 58L60 36L70 56L79 42L87 56L97 30L107 54L114 42L120 52V100H0Z",
        "M0 76C10 66 18 66 26 72C34 62 46 64 52 74C62 66 74 66 80 76C90 66 104 66 120 74V100H0Z",
        "M0 90C24 80 50 84 68 88S104 82 120 86V100H0Z",
    ],
    waves: [
        "M0 60Q10 54 20 60T40 60T60 60T80 60T100 60T120 60V100H0Z",
        "M0 74Q15 66 30 74T60 74T90 74T120 74V100H0Z",
        "M0 87Q10 81 20 87T40 87T60 87T80 87T100 87T120 87V100H0Z",
    ],
    peaks: [
        "M0 66L22 34L38 56L58 24L82 60L96 42L120 66V100H0Z",
        "M0 80L16 62L32 74L50 58L72 80L94 64L120 78V100H0Z",
        "M0 90L28 82L52 90L80 80L104 88L120 84V100H0Z",
    ],
    embers: [
        "M0 70L26 62L46 30H62L84 64L120 58V100H0Z",
        "M0 80C14 70 26 82 40 74S70 82 86 72S108 78 120 72V100H0Z",
        "M0 90C20 82 34 94 54 88S90 82 120 90V100H0Z",
    ],
    night: [
        "M86 12a13 13 0 1 0 12 20a11 11 0 0 1-12-20ZM0 68C16 54 30 56 46 66S86 52 120 64V100H0Z",
        "M0 78C22 66 38 76 58 78S98 68 120 76V100H0Z",
        "M0 90L8 80L12 90L20 76L25 89C48 82 70 92 88 88L94 74L99 88L108 80L113 89L120 86V100H0Z",
    ],
    clouds: [
        "M8 34a10 10 0 0 1 14-9a13 13 0 0 1 24 2a9 9 0 0 1 4 17H14a9 9 0 0 1-6-10ZM74 24a8 8 0 0 1 11-6a11 11 0 0 1 19 4a8 8 0 0 1 2 15H79a8 8 0 0 1-5-13Z",
        "M0 72C10 62 22 62 30 70C36 58 56 58 62 70C72 60 88 62 92 72C100 66 112 66 120 72V100H0Z",
        "M0 86C16 78 28 80 40 86C52 76 74 78 82 86C94 80 108 80 120 84V100H0Z",
    ],
    shards: [
        "M0 68L12 52L20 66L34 28L48 66L58 54L70 68L86 36L100 66L110 52L120 64V100H0Z",
        "M0 80L18 70L30 80L44 62L56 80L76 72L92 82L106 66L120 78V100H0Z",
        "M0 92L24 84L40 92L66 82L88 92L106 86L120 90V100H0Z",
    ],
    rings: [
        "M60 6a40 40 0 1 1-.1 0ZM60 11a35 35 0 1 0 .1 0ZM60 20a26 26 0 1 1-.1 0ZM60 24a22 22 0 1 0 .1 0Z",
        "M0 78C30 66 90 66 120 78V100H0Z",
        "M0 90C30 82 90 82 120 90V100H0Z",
    ],
};

/**
 * Small landscape of the art window of a card, one per family of types, in shades of the type color.
 *
 * It is original art made of three flat layers, decorative and hidden from assistive technology:
 * the type is written under the window.
 *
 * @param type - First type of the Pokemon of the card
 */
export function CardScene({ type }: CardSceneProps) {
    const [far, middle, near] = LAYERS[MOTIFS[type]];

    return (
        <svg
            aria-hidden="true"
            focusable="false"
            viewBox="0 0 120 100"
            preserveAspectRatio="xMidYMax slice"
            className="card-scene absolute inset-0 size-full"
        >
            <path d={far} className="fill-(--scene-far)" />
            <path d={middle} className="fill-(--scene-middle)" />
            <path d={near} className="fill-(--scene-near)" />
        </svg>
    );
}
