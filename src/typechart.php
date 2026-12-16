<?php

// The 18 types with their French name, in the order every list shows them
const TYPE_NAMES = [
    'normal' => 'Normal',
    'fire' => 'Feu',
    'water' => 'Eau',
    'electric' => 'Électrik',
    'grass' => 'Plante',
    'ice' => 'Glace',
    'fighting' => 'Combat',
    'poison' => 'Poison',
    'ground' => 'Sol',
    'flying' => 'Vol',
    'psychic' => 'Psy',
    'bug' => 'Insecte',
    'rock' => 'Roche',
    'ghost' => 'Spectre',
    'dragon' => 'Dragon',
    'dark' => 'Ténèbres',
    'steel' => 'Acier',
    'fairy' => 'Fée',
];

// Chart of generation 6 and later, attacker then defender, neutral (x1) entries left out
const TYPE_CHART = [
    'normal' => ['rock' => 0.5, 'ghost' => 0, 'steel' => 0.5],
    'fire' => ['fire' => 0.5, 'water' => 0.5, 'grass' => 2, 'ice' => 2, 'bug' => 2, 'rock' => 0.5, 'dragon' => 0.5,
        'steel' => 2],
    'water' => ['fire' => 2, 'water' => 0.5, 'grass' => 0.5, 'ground' => 2, 'rock' => 2, 'dragon' => 0.5],
    'electric' => ['water' => 2, 'electric' => 0.5, 'grass' => 0.5, 'ground' => 0, 'flying' => 2, 'dragon' => 0.5],
    'grass' => ['fire' => 0.5, 'water' => 2, 'grass' => 0.5, 'poison' => 0.5, 'ground' => 2, 'flying' => 0.5,
        'bug' => 0.5, 'rock' => 2, 'dragon' => 0.5, 'steel' => 0.5],
    'ice' => ['fire' => 0.5, 'water' => 0.5, 'grass' => 2, 'ice' => 0.5, 'ground' => 2, 'flying' => 2, 'dragon' => 2,
        'steel' => 0.5],
    'fighting' => ['normal' => 2, 'ice' => 2, 'poison' => 0.5, 'flying' => 0.5, 'psychic' => 0.5, 'bug' => 0.5,
        'rock' => 2, 'ghost' => 0, 'dark' => 2, 'steel' => 2, 'fairy' => 0.5],
    'poison' => ['grass' => 2, 'poison' => 0.5, 'ground' => 0.5, 'rock' => 0.5, 'ghost' => 0.5, 'steel' => 0,
        'fairy' => 2],
    'ground' => ['fire' => 2, 'electric' => 2, 'grass' => 0.5, 'poison' => 2, 'flying' => 0, 'bug' => 0.5, 'rock' => 2,
        'steel' => 2],
    'flying' => ['electric' => 0.5, 'grass' => 2, 'fighting' => 2, 'bug' => 2, 'rock' => 0.5, 'steel' => 0.5],
    'psychic' => ['fighting' => 2, 'poison' => 2, 'psychic' => 0.5, 'dark' => 0, 'steel' => 0.5],
    'bug' => ['fire' => 0.5, 'grass' => 2, 'fighting' => 0.5, 'poison' => 0.5, 'flying' => 0.5, 'psychic' => 2,
        'ghost' => 0.5, 'dark' => 2, 'steel' => 0.5, 'fairy' => 0.5],
    'rock' => ['fire' => 2, 'ice' => 2, 'fighting' => 0.5, 'ground' => 0.5, 'flying' => 2, 'bug' => 2, 'steel' => 0.5],
    'ghost' => ['normal' => 0, 'psychic' => 2, 'ghost' => 2, 'dark' => 0.5],
    'dragon' => ['dragon' => 2, 'steel' => 0.5, 'fairy' => 0],
    'dark' => ['fighting' => 0.5, 'psychic' => 2, 'ghost' => 2, 'dark' => 0.5, 'fairy' => 0.5],
    'steel' => ['fire' => 0.5, 'water' => 0.5, 'electric' => 0.5, 'ice' => 2, 'rock' => 2, 'steel' => 0.5,
        'fairy' => 2],
    'fairy' => ['fire' => 0.5, 'fighting' => 2, 'poison' => 0.5, 'dragon' => 2, 'dark' => 2, 'steel' => 0.5],
];

/**
 * Damage multiplier of one attacking type against a Pokemon with one or two types.
 *
 * @param attack - Attacking type key
 * @param defenders - Type keys of the defender
 * @returns 0, 0.25, 0.5, 1, 2 or 4
 */
function typeMultiplier(string $attack, array $defenders): float
{
    $value = 1.0;
    foreach ($defenders as $defender) {
        $value *= TYPE_CHART[$attack][$defender] ?? 1;
    }
    return $value;
}

/**
 * Attacking types that hit a Pokemon harder than usual, the worst ones first.
 *
 * @param defenders - Type keys of the defender
 * @returns Multipliers (4 or 2) indexed by type key
 */
function typeWeaknesses(array $defenders): array
{
    $weak = [];
    foreach (array_keys(TYPE_NAMES) as $type) {
        $value = typeMultiplier($type, $defenders);
        if ($value > 1) {
            $weak[$type] = $value;
        }
    }
    arsort($weak);
    return $weak;
}

/**
 * Joins French type names in a sentence: "Feu", "Feu et Eau", "Feu, Eau et Glace".
 *
 * @param types - Type keys, in the order to write them
 * @param limit - Names written before the rest is summed up as "et N autres"
 * @returns The enumeration
 */
function listTypes(array $types, int $limit = 18): string
{
    $names = array_map(fn (string $type) => TYPE_NAMES[$type], array_slice($types, 0, $limit));
    $hidden = count($types) - count($names);
    if ($hidden > 0) {
        return implode(', ', $names) . " et $hidden autre" . ($hidden > 1 ? 's' : '');
    }
    $last = array_pop($names);
    return $names === [] ? (string) $last : implode(', ', $names) . " et $last";
}
