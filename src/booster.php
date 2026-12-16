<?php

require_once __DIR__ . '/rarity.php';

// Rarities from the most common to the rarest, this whole draw is lib/boosters.ts of the showcase in PHP: change both together
const RARITIES = ['common', 'uncommon', 'rare', 'ultra'];

// Relative weight of each rarity for one card, the weights add up to 100
const RARITY_WEIGHTS = ['common' => 60, 'uncommon' => 28, 'rare' => 10, 'ultra' => 2];

// Number of cards in one booster
const PACK_SIZE = 5;

// Price of one booster, in coins
const BOOSTER_PRICE = 100;

// A card is holographic once in HOLO_ODDS, rolled apart from the rarity
const HOLO_ODDS = 12;

// After PITY_LIMIT - 1 packs without a rare or better card, the next pack holds one
const PITY_LIMIT = 6;

// Base stat totals from which a Pokemon is at least ultra rare, rare and uncommon
const ULTRA_TOTAL = 600;
const RARE_TOTAL = 500;
const UNCOMMON_TOTAL = 400;

/**
 * Tells how rare a rarity is, so rarities can be compared.
 *
 * @param rarity - Any rarity
 * @returns 0 for common up to 3 for ultra rare
 */
function rarityRank(string $rarity): int
{
    return (int) array_search($rarity, RARITIES, true);
}

/**
 * Derives the rarity of a Pokemon from its data.
 *
 * @param total - Base stat total
 * @param legendary - True for a legendary or mythical Pokemon
 * @param baby - True for a baby Pokemon
 * @param stage - Number of evolutions from the first of the line
 * @returns The rarity
 */
function rarityOf(int $total, bool $legendary, bool $baby, int $stage): string
{
    if ($legendary || $total >= ULTRA_TOTAL) {
        return 'ultra';
    }
    if ($baby) {
        return 'common';
    }
    if ($total >= RARE_TOTAL || ($stage >= 2 && $total >= 450)) {
        return 'rare';
    }
    return $total >= UNCOMMON_TOTAL || $stage >= 1 ? 'uncommon' : 'common';
}

/**
 * Groups every Pokemon by rarity, whatever the database holds.
 *
 * @returns Pokemon numbers of each rarity, in ascending order
 */
function boosterPool(): array
{
    static $pool = null;
    if ($pool !== null) {
        return $pool;
    }
    $legendary = array_flip(LEGENDARY_IDS);
    $babies = array_flip(BABY_IDS);
    $stages = array_fill_keys(SECOND_STAGE_IDS, 1) + array_fill_keys(THIRD_STAGE_IDS, 2);
    $pool = array_fill_keys(RARITIES, []);
    foreach (STAT_TOTALS as $index => $total) {
        $id = $index + 1;
        $pool[rarityOf($total, isset($legendary[$id]), isset($babies[$id]), $stages[$id] ?? 0)][] = $id;
    }
    return $pool;
}

/**
 * Random number of the server, the counterpart of Math.random().
 *
 * @returns A number from 0 included to 1 excluded
 */
function boosterRandom(): float
{
    return random_int(0, (1 << 53) - 1) / (1 << 53);
}

/**
 * Picks a rarity for one card according to RARITY_WEIGHTS.
 *
 * @param rng - Returns a number from 0 included to 1 excluded
 * @param minimum - Lowest rarity allowed, the weights of the rarities above it are rescaled
 * @returns The picked rarity
 */
function pickRarity(callable $rng, string $minimum = 'common'): string
{
    $allowed = array_slice(RARITIES, rarityRank($minimum));
    $total = 0;
    foreach ($allowed as $rarity) {
        $total += RARITY_WEIGHTS[$rarity];
    }
    $roll = $rng() * $total;
    foreach ($allowed as $rarity) {
        $roll -= RARITY_WEIGHTS[$rarity];
        if ($roll < 0) {
            return $rarity;
        }
    }
    return $allowed[count($allowed) - 1];
}

/**
 * Picks one Pokemon of a rarity that is not already in the pack.
 *
 * A used up tier falls back to the closest rarity below, then above.
 *
 * @param pool - Numbers grouped by rarity
 * @param rarity - Wanted rarity
 * @param rng - Random source
 * @param taken - Numbers already drawn in this pack, as keys
 * @returns The number and its rarity, or null when the whole pool is used up
 */
function pickEntry(array $pool, string $rarity, callable $rng, array $taken): ?array
{
    $start = rarityRank($rarity);
    $order = array_merge(array_reverse(array_slice(RARITIES, 0, $start + 1)), array_slice(RARITIES, $start + 1));
    foreach ($order as $tier) {
        $candidates = array_values(array_filter($pool[$tier], fn (int $id) => !isset($taken[$id])));
        if ($candidates !== []) {
            return ['id' => $candidates[(int) floor($rng() * count($candidates))], 'rarity' => $tier];
        }
    }
    return null;
}

/**
 * Tells whether a pack holds at least one card of a rarity or better.
 *
 * @param rarities - Rarities of a pack
 * @param minimum - Lowest rarity that counts
 * @returns True when one card reaches it
 */
function hasAtLeast(array $rarities, string $minimum): bool
{
    foreach ($rarities as $rarity) {
        if (rarityRank($rarity) >= rarityRank($minimum)) {
            return true;
        }
    }
    return false;
}

/**
 * Draws one booster of PACK_SIZE distinct Pokemon, sorted from the weakest to the best.
 *
 * A pack without an uncommon card or better rolls its last slot again. On the pity limit, a pack without
 * a rare card or better rolls its weakest slot again.
 *
 * @param pool - Numbers grouped by rarity, see boosterPool()
 * @param rng - Random source
 * @param sinceRare - Packs opened since the last rare card
 * @returns The "cards" (id, rarity, holo), the "guarantee" applied and the new "sinceRare"
 */
function drawPack(array $pool, callable $rng, int $sinceRare): array
{
    $rarities = [];
    for ($slot = 0; $slot < PACK_SIZE; $slot++) {
        $rarities[] = pickRarity($rng);
    }
    $guarantee = 'none';

    if (!hasAtLeast($rarities, 'uncommon')) {
        $rarities[PACK_SIZE - 1] = pickRarity($rng, 'uncommon');
        $guarantee = 'uncommon';
    }
    if ($sinceRare >= PITY_LIMIT - 1 && !hasAtLeast($rarities, 'rare')) {
        $weakest = 0;
        foreach ($rarities as $index => $rarity) {
            if (rarityRank($rarity) < rarityRank($rarities[$weakest])) {
                $weakest = $index;
            }
        }
        $rarities[$weakest] = pickRarity($rng, 'rare');
        $guarantee = 'pity';
    }

    $taken = [];
    $cards = [];
    foreach ($rarities as $rarity) {
        $entry = pickEntry($pool, $rarity, $rng, $taken);
        if ($entry === null) {
            continue;
        }
        $taken[$entry['id']] = true;
        $cards[] = $entry + ['holo' => $rng() * HOLO_ODDS < 1];
    }
    usort($cards, fn (array $a, array $b) => [rarityRank($a['rarity']), $a['holo']] <=> [rarityRank($b['rarity']), $b['holo']]);

    $hit = hasAtLeast(array_column($cards, 'rarity'), 'rare');
    return ['cards' => $cards, 'guarantee' => $guarantee, 'sinceRare' => $hit ? 0 : $sinceRare + 1];
}
