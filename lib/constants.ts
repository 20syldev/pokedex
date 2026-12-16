// Public URL of the deployed site, used for metadata only (the base path is part of it)
export const SITE_URL = "https://dex.sylvain.sh/";

// Product name shown in the header, the browser title and the social metadata
export const SITE_NAME = "Pokédex de poche";

// Author identity of the signature and the legal notices: personal site and its contact page
export const AUTHOR = {
    name: "Sylvain L.",
    url: "https://sylvain.sh",
    contact: "https://sylvain.sh/contact/",
} as const;

// Author logo, a file of public/: next/image does not add the GitHub Pages base path to it
export const LOGO_SRC = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/logo.png`;

// Number of Pokemon in the dataset, ids are contiguous from 1 to this value
export const POKEMON_COUNT = 1025;

/**
 * Tells whether a value can be a Pokemon id of the dataset.
 *
 * @param value - Any value
 * @returns True for integers from 1 to POKEMON_COUNT
 */
export function isPokemonId(value: unknown): value is number {
    return (
        typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= POKEMON_COUNT
    );
}

// Maximum number of Pokemon in a team
export const TEAM_SIZE = 6;

// Price of one booster pack, in coins
export const BOOSTER_PRICE = 100;

// Coins granted once per local day, the price of three booster packs
export const DAILY_COINS = 300;

// Official artwork and small sprite hosts, both keyed by Pokemon id
export const ARTWORK_BASE =
    "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork";
export const SPRITE_BASE =
    "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon";

/**
 * Builds the URL of the official artwork of a Pokemon.
 *
 * @param id - National dex number, 1 to POKEMON_COUNT
 * @returns Absolute URL of a 475 px square PNG
 */
export function artworkUrl(id: number): string {
    return `${ARTWORK_BASE}/${id}.png`;
}

/**
 * Builds the URL of the small front sprite of a Pokemon.
 *
 * @param id - National dex number, 1 to POKEMON_COUNT
 * @returns Absolute URL of a 96 px square PNG
 */
export function spriteUrl(id: number): string {
    return `${SPRITE_BASE}/${id}.png`;
}
