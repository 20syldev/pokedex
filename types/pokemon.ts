export type PokemonType =
    | "normal"
    | "fire"
    | "water"
    | "electric"
    | "grass"
    | "ice"
    | "fighting"
    | "poison"
    | "ground"
    | "flying"
    | "psychic"
    | "bug"
    | "rock"
    | "ghost"
    | "dragon"
    | "dark"
    | "steel"
    | "fairy";

export type PokemonColor =
    "black" | "blue" | "brown" | "gray" | "green" | "pink" | "purple" | "red" | "white" | "yellow";

export type PokemonHabitat =
    | "cave"
    | "forest"
    | "grassland"
    | "mountain"
    | "rare"
    | "rough-terrain"
    | "sea"
    | "urban"
    | "waters-edge";

export type EggGroup =
    | "monster"
    | "water1"
    | "bug"
    | "flying"
    | "ground"
    | "fairy"
    | "plant"
    | "humanshape"
    | "water3"
    | "mineral"
    | "indeterminate"
    | "water2"
    | "ditto"
    | "dragon"
    | "no-eggs";

export type Generation = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export interface Stats {
    hp: number;
    attack: number;
    defense: number;
    specialAttack: number;
    specialDefense: number;
    speed: number;
}

export interface Ability {
    name: string;
    hidden: boolean;
}

export interface Evolution {
    chain: number;
    index: number;
    stage: number;
}

export interface Pokemon {
    id: number;
    slug: string;
    name: string;
    genus: string;
    genusLang?: "en";
    flavor: string;
    flavorLang?: "en";
    types: PokemonType[];
    height: number;
    weight: number;
    stats: Stats;
    abilities: Ability[];
    generation: Generation;
    isLegendary: boolean;
    isMythical: boolean;
    isBaby: boolean;
    eggGroups?: EggGroup[];
    captureRate: number;
    baseExperience: number;
    color: PokemonColor;
    habitat?: PokemonHabitat;
    evolution: Evolution;
}

export interface EvolutionNode {
    id: number;
    trigger?: string;
    children: EvolutionNode[];
}

export interface EvolutionChain {
    id: number;
    chain: EvolutionNode;
}

export type TypeNames = Record<PokemonType, string>;

export interface Labels {
    colors: Record<PokemonColor, string>;
    habitats: Record<PokemonHabitat, string>;
    eggGroups: Record<EggGroup, string>;
}
