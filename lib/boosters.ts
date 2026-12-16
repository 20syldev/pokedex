import type { Pokemon, PokemonType } from "@/types/pokemon";

import { formatDecimal, statTotal } from "./format";
import { DEFAULT_LANGUAGE, FRENCH, type Language, type Translator } from "./i18n";
import type { Random } from "./random";

export type Rarity = "common" | "uncommon" | "rare" | "ultra";

export type BoosterGuarantee = "none" | "uncommon" | "pity";

export interface RarityInput {
    stats: Pokemon["stats"];
    isLegendary: boolean;
    isMythical: boolean;
    isBaby: boolean;
    evolution: Pokemon["evolution"];
}

export interface BoosterEntry {
    id: number;
    name: string;
    types: PokemonType[];
    rarity: Rarity;
}

export type BoosterPool = Record<Rarity, BoosterEntry[]>;

export interface BoosterState {
    sinceRare: number;
    opened: number;
}

export interface DrawnCard {
    entry: BoosterEntry;
    holo: boolean;
}

export interface OpenedCard extends DrawnCard {
    isNew: boolean;
    copies: number;
}

export interface PackResult {
    cards: DrawnCard[];
    state: BoosterState;
    guarantee: BoosterGuarantee;
}

export interface RarityShare {
    rarity: Rarity;
    weight: number;
    chance: number;
    count: number;
}

// Rarities from the most common to the rarest, the index is the rank used for comparisons
export const RARITIES: readonly Rarity[] = ["common", "uncommon", "rare", "ultra"];

// Number of cards in one booster
export const PACK_SIZE = 5;

// Relative weight of each rarity for one card, the weights add up to 100 so they read as percents
export const RARITY_WEIGHTS: Record<Rarity, number> = {
    common: 60,
    uncommon: 28,
    rare: 10,
    ultra: 2,
};

// A card is holographic once in HOLO_ODDS, rolled apart from the rarity
export const HOLO_ODDS = 12;

// Pity counter: after PITY_LIMIT - 1 packs without a rare or better card, the next pack holds one
export const PITY_LIMIT = 6;

// Base stat total from which a Pokemon is at least ultra rare (pseudo legendary lines reach 600)
export const ULTRA_TOTAL = 600;

// Base stat total from which a Pokemon is at least rare
export const RARE_TOTAL = 500;

// Base stat total from which a Pokemon is at least uncommon
export const UNCOMMON_TOTAL = 400;

// Booster state of a new visitor: no pack opened yet
export const EMPTY_BOOSTER_STATE: BoosterState = { sinceRare: 0, opened: 0 };

/**
 * Tells how rare a rarity is, so rarities can be compared.
 *
 * @param rarity - Any rarity
 * @returns 0 for common up to 3 for ultra rare
 */
export function rarityRank(rarity: Rarity): number {
    return RARITIES.indexOf(rarity);
}

/**
 * Tells whether a value names a rarity, for data that comes from outside the app.
 *
 * @param value - Any value
 * @returns True for the four rarities
 */
export function isRarity(value: unknown): value is Rarity {
    return RARITIES.includes(value as Rarity);
}

/**
 * Derives the rarity of a Pokemon from its data, never from its id.
 *
 * Legendary and mythical Pokemon, and anything with a base stat total of 600 or more (the
 * pseudo legendary lines), are ultra rare. Babies are always common. Then the base stat total
 * decides, and a last stage of a three stage line counts a little higher so that fully evolved
 * starters and the like are not left as commons.
 *
 * @param pokemon - Stats, legendary, mythical and baby flags and evolution stage of the Pokemon
 * @returns The rarity tier of the Pokemon
 */
export function rarityOf(pokemon: RarityInput): Rarity {
    const total = statTotal(pokemon.stats);

    if (pokemon.isLegendary || pokemon.isMythical || total >= ULTRA_TOTAL) return "ultra";

    if (pokemon.isBaby) return "common";

    const stage = pokemon.evolution.stage;

    if (total >= RARE_TOTAL || (stage >= 2 && total >= 450)) return "rare";

    if (total >= UNCOMMON_TOTAL || stage >= 1) return "uncommon";

    return "common";
}

/**
 * Builds the booster entries of a list of Pokemon, with their rarity.
 *
 * Run it on the server and hand the result to the client, so the client never needs the whole
 * Pokemon dataset to draw a pack.
 *
 * @param list - Pokemon to draw from, normally all of them
 * @returns One entry per Pokemon, in the same order
 */
export function buildEntries(
    list: readonly (RarityInput & Pick<Pokemon, "id" | "name" | "types">)[],
): BoosterEntry[] {
    return list.map((pokemon) => ({
        id: pokemon.id,
        name: pokemon.name,
        types: pokemon.types,
        rarity: rarityOf(pokemon),
    }));
}

/**
 * Groups entries by rarity.
 *
 * @param entries - Booster entries, see buildEntries
 * @returns The entries of each rarity, in their original order
 */
export function groupPool(entries: readonly BoosterEntry[]): BoosterPool {
    const pool: BoosterPool = { common: [], uncommon: [], rare: [], ultra: [] };

    for (const entry of entries) pool[entry.rarity].push(entry);

    return pool;
}

/**
 * Picks a rarity for one card according to RARITY_WEIGHTS.
 *
 * @param rng - Random source, from 0 included to 1 excluded
 * @param minimum - Lowest rarity allowed, the weights of the rarities above it are rescaled
 * @returns The picked rarity
 */
export function pickRarity(rng: Random, minimum: Rarity = "common"): Rarity {
    const allowed = RARITIES.filter((rarity) => rarityRank(rarity) >= rarityRank(minimum));
    const total = allowed.reduce((sum, rarity) => sum + RARITY_WEIGHTS[rarity], 0);

    let roll = rng() * total;

    for (const rarity of allowed) {
        roll -= RARITY_WEIGHTS[rarity];

        if (roll < 0) return rarity;
    }

    return allowed[allowed.length - 1];
}

/**
 * Picks one Pokemon of a rarity that is not already in the pack.
 *
 * When the tier is used up (only possible with a tiny pool) it falls back to the closest rarity
 * below, then above.
 *
 * @param pool - Entries grouped by rarity
 * @param rarity - Wanted rarity
 * @param rng - Random source
 * @param taken - Ids already drawn in this pack
 * @returns A fresh entry, or undefined when the whole pool is used up
 */
export function pickEntry(
    pool: BoosterPool,
    rarity: Rarity,
    rng: Random,
    taken: ReadonlySet<number>,
): BoosterEntry | undefined {
    const start = rarityRank(rarity);
    const order = [...RARITIES.slice(0, start + 1).reverse(), ...RARITIES.slice(start + 1)];

    for (const tier of order) {
        const candidates = pool[tier].filter((entry) => !taken.has(entry.id));

        if (candidates.length > 0) return candidates[Math.floor(rng() * candidates.length)];
    }

    return undefined;
}

/**
 * Tells whether a list of rarities holds at least one of the given rarity or better.
 *
 * @param rarities - Rarities of a pack
 * @param minimum - Lowest rarity that counts
 * @returns True when one card reaches the minimum
 */
function hasAtLeast(rarities: readonly Rarity[], minimum: Rarity): boolean {
    return rarities.some((rarity) => rarityRank(rarity) >= rarityRank(minimum));
}

/**
 * Draws one booster pack of PACK_SIZE distinct Pokemon.
 *
 * Each slot rolls a rarity by RARITY_WEIGHTS. If the pack has no uncommon card or better, its last
 * slot is rolled again among uncommon and better. If the player is on the pity limit and the pack
 * has no rare card or better, its weakest slot is rolled again among rare and better. Each card also
 * rolls the holographic variant, 1 in HOLO_ODDS, apart from its rarity. The cards come out sorted
 * from the weakest to the best so the reveal ends on the highlight.
 *
 * @param pool - Entries grouped by rarity, see groupPool
 * @param rng - Random source, Math.random in the app and a seeded generator in tests
 * @param state - Persisted pity counter before this pack
 * @returns The cards in reveal order, the counter after this pack and which guarantee was applied
 */
export function drawPack(pool: BoosterPool, rng: Random, state: BoosterState): PackResult {
    const rarities = Array.from({ length: PACK_SIZE }, () => pickRarity(rng));

    let guarantee: BoosterGuarantee = "none";

    if (!hasAtLeast(rarities, "uncommon")) {
        rarities[PACK_SIZE - 1] = pickRarity(rng, "uncommon");
        guarantee = "uncommon";
    }

    if (state.sinceRare >= PITY_LIMIT - 1 && !hasAtLeast(rarities, "rare")) {
        const weakest = rarities.reduce(
            (low, rarity, index) => (rarityRank(rarity) < rarityRank(rarities[low]) ? index : low),
            0,
        );

        rarities[weakest] = pickRarity(rng, "rare");
        guarantee = "pity";
    }

    const taken = new Set<number>();
    const cards: DrawnCard[] = [];

    for (const rarity of rarities) {
        const entry = pickEntry(pool, rarity, rng, taken);

        if (!entry) continue;

        taken.add(entry.id);
        cards.push({ entry, holo: rng() * HOLO_ODDS < 1 });
    }

    cards.sort(
        (a, b) =>
            rarityRank(a.entry.rarity) - rarityRank(b.entry.rarity) ||
            Number(a.holo) - Number(b.holo),
    );

    const hit = cards.some((card) => rarityRank(card.entry.rarity) >= rarityRank("rare"));

    return {
        cards,
        guarantee,
        state: { sinceRare: hit ? 0 : state.sinceRare + 1, opened: state.opened + 1 },
    };
}

/**
 * Validates the booster state read from storage.
 *
 * @param raw - Parsed JSON of any shape
 * @returns A valid state, anything unusable falls back to the empty state
 */
export function sanitizeBoosterState(raw: unknown): BoosterState {
    if (typeof raw !== "object" || raw === null) return EMPTY_BOOSTER_STATE;

    const value = raw as Record<string, unknown>;
    const count = (input: unknown) =>
        typeof input === "number" && Number.isSafeInteger(input) && input >= 0 ? input : 0;

    return {
        sinceRare: Math.min(count(value.sinceRare), PITY_LIMIT),
        opened: count(value.opened),
    };
}

/**
 * Tells how many packs can still be opened before the pity guarantee kicks in.
 *
 * @param state - Persisted pity counter
 * @returns 0 when the next pack is guaranteed to hold a rare card or better, otherwise the number of packs without one after which it will
 */
export function packsUntilPity(state: BoosterState): number {
    return Math.max(0, PITY_LIMIT - 1 - state.sinceRare);
}

/**
 * Computes the chance of each rarity for one card, and how many Pokemon share it.
 *
 * @param pool - Entries grouped by rarity
 * @returns One row per rarity, chance is a fraction of 1
 */
export function rarityShares(pool: BoosterPool): RarityShare[] {
    const total = RARITIES.reduce((sum, rarity) => sum + RARITY_WEIGHTS[rarity], 0);

    return RARITIES.map((rarity) => ({
        rarity,
        weight: RARITY_WEIGHTS[rarity],
        chance: RARITY_WEIGHTS[rarity] / total,
        count: pool[rarity].length,
    }));
}

/**
 * Computes the chance that a pack holds at least one card of a rarity or better.
 *
 * Exact for the base rules, including the uncommon guarantee on the last slot. The pity counter is
 * left out, so the real chance is a little higher.
 *
 * @param minimum - Lowest rarity that counts
 * @returns A fraction of 1, always 1 for common and uncommon
 */
export function chanceOfAtLeast(minimum: Rarity): number {
    if (rarityRank(minimum) <= rarityRank("uncommon")) return 1;

    const total = RARITIES.reduce((sum, rarity) => sum + RARITY_WEIGHTS[rarity], 0);
    const common = RARITY_WEIGHTS.common / total;
    const hit =
        RARITIES.filter((rarity) => rarityRank(rarity) >= rarityRank(minimum)).reduce(
            (sum, rarity) => sum + RARITY_WEIGHTS[rarity],
            0,
        ) / total;

    const miss = Math.pow(1 - hit, PACK_SIZE) - (Math.pow(common, PACK_SIZE) * hit) / (1 - common);

    return 1 - miss;
}

/**
 * Formats a fraction as a percentage.
 *
 * @param fraction - Value from 0 to 1
 * @param digits - Decimal places kept, trailing zeros are dropped
 * @param lang - Language of the text, French by default
 * @returns For example "60 %" or "9,4 %" in French, "60%" or "9.4%" in English
 */
export function formatPercent(
    fraction: number,
    digits = 1,
    lang: Language = DEFAULT_LANGUAGE,
): string {
    const text = formatDecimal(fraction * 100, digits, lang).replace(/[.,]0+$/, "");

    return lang === "fr" ? `${text}\u00a0%` : `${text}%`;
}

/**
 * Tells, for each drawn card, whether it is new to the collection and how many copies the player owns once it is added.
 *
 * @param cards - Drawn cards in reveal order
 * @param caught - Copies owned per Pokemon id before the pack was added
 * @returns The same cards with isNew and the number of copies after the pack
 */
export function openCards(
    cards: readonly DrawnCard[],
    caught: Readonly<Record<number, number>>,
): OpenedCard[] {
    const owned = new Map<number, number>();

    return cards.map((card) => {
        const before = owned.get(card.entry.id) ?? caught[card.entry.id] ?? 0;

        owned.set(card.entry.id, before + 1);

        return { ...card, isNew: before === 0, copies: before + 1 };
    });
}

/**
 * Sums up a pack as the number of new cards and of duplicates.
 *
 * @param newCount - Cards of Pokemon not caught before
 * @param duplicateCount - Cards of Pokemon already caught
 * @param i18n - Translator, French by default
 * @returns The two counts, agreed in the plural, such as "1 nouveau Pokémon, 4 doublons"
 */
export function summaryText(
    newCount: number,
    duplicateCount: number,
    i18n: Translator = FRENCH,
): string {
    return i18n.t("boosters.summary", {
        fresh: i18n.t("boosters.newCount", { count: newCount }),
        duplicates: i18n.t("boosters.duplicateCount", { count: duplicateCount }),
    });
}

/**
 * Describes a revealed card for the live region.
 *
 * @param position - Place of the card in the pack, from 1
 * @param total - Number of cards of the pack
 * @param card - The revealed card
 * @param isNew - Whether the Pokemon was not caught before
 * @param i18n - Translator, French by default
 * @returns The sentence with the name, the rarity and the state of the card
 */
export function cardAnnouncement(
    position: number,
    total: number,
    card: DrawnCard,
    isNew: boolean,
    i18n: Translator = FRENCH,
): string {
    const parts = [i18n.name(card.entry), i18n.t(`rarity.${card.entry.rarity}`).toLowerCase()];

    if (card.holo) parts.push(i18n.t("boosters.announceHolo"));

    parts.push(i18n.t(isNew ? "boosters.announceNew" : "boosters.announceDuplicate"));

    return i18n.t("boosters.announce", { position, total, parts: parts.join(", ") });
}
