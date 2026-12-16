<?php

// Letter and dash pattern of each compared slot, so no series relies on its color alone
const SERIES = [['letter' => 'A', 'dash' => ''], ['letter' => 'B', 'dash' => '7 4'], ['letter' => 'C', 'dash' => '2 4']];

// Value at the outer ring of the radar, pushed back when a stat goes further
const RADAR_MAX = 160;

/**
 * Positions holding the highest value.
 *
 * @param values - One number per compared Pokemon
 * @returns Every position of the maximum, none when all are level or there are fewer than two
 */
function bestIndexes(array $values): array
{
    if (count($values) < 2 || count(array_unique($values)) === 1) {
        return [];
    }
    return array_keys($values, max($values), true);
}

/**
 * One-line French verdict on speed, bulk and attack power.
 *
 * @param entries - Compared Pokemon, as built by toPokemon()
 * @returns The sentence
 */
function compareVerdict(array $entries): string
{
    $dimensions = [
        [['speed'], 'est plus rapide', 'est le plus rapide', 'sont à égalité en vitesse'],
        [['hp', 'defense', 'special-defense'], 'est plus résistant', 'est le plus résistant', 'sont à égalité en résistance'],
        [['attack', 'special-attack'], 'frappe plus fort', 'frappe le plus fort', 'sont à égalité en puissance'],
    ];
    $clauses = [];
    foreach ($dimensions as [$keys, $two, $many, $tie]) {
        $scores = array_map(function (array $entry) use ($keys) {
            $values = array_column($entry['stats'], 'value', 'key');
            return array_sum(array_intersect_key($values, array_flip($keys)));
        }, $entries);
        $winners = array_map(fn (int $index) => $entries[$index]['name'], bestIndexes($scores));
        if (count($winners) === 1) {
            $clauses[] = $winners[0] . ' ' . (count($entries) === 2 ? $two : $many);
        } elseif ($winners !== []) {
            $clauses[] = joinWords($winners) . ' ' . $tie;
        }
    }
    if ($clauses === []) {
        return 'Ces Pokémon sont à égalité en vitesse, en résistance et en puissance.';
    }
    return joinWords($clauses) . '.';
}

/**
 * Joins words in a French sentence: "A", "A et B", "A, B et C".
 *
 * @param words - At least one
 * @returns The enumeration
 */
function joinWords(array $words): string
{
    $last = array_pop($words);
    return $words === [] ? $last : implode(', ', $words) . " et $last";
}

/**
 * Query string of compare.php for a choice of Pokemon.
 *
 * @param chosen - Id or null for each of the three slots
 * @returns The address
 */
function compareUrl(array $chosen): string
{
    $query = http_build_query(array_filter(array_combine(['a', 'b', 'c'], $chosen)));
    return $query === '' ? 'compare.php' : "compare.php?$query";
}

/**
 * Point of the radar chart.
 *
 * @param axis - Stat position, 0 at the top, then clockwise
 * @param radius - Distance to the center
 * @returns x and y in the 320 by 270 drawing
 */
function radarPoint(int $axis, float $radius): array
{
    $angle = deg2rad($axis * 60 - 90);
    return [round(160 + $radius * cos($angle), 1), round(135 + $radius * sin($angle), 1)];
}

/**
 * Radar chart of the base stats, hidden from screen readers: the table next to it has every value.
 *
 * @param entries - Compared Pokemon, indexed by slot
 * @returns The SVG element
 */
function radarSvg(array $entries): string
{
    $outer = 92;
    $max = RADAR_MAX;
    foreach ($entries as $entry) {
        $max = max($max, ...array_column($entry['stats'], 'value'));
    }
    $polygon = fn (array $points) => implode(' ', array_map(fn (array $point) => implode(',', $point), $points));

    $svg = '<svg class="radar" viewBox="0 0 320 270" aria-hidden="true" focusable="false">';
    foreach ([0.25, 0.5, 0.75, 1] as $ring) {
        $svg .= '<polygon class="radar-grid" points="' . $polygon(array_map(fn (int $axis) => radarPoint($axis, $outer * $ring), range(0, 5))) . '"/>';
    }
    $labels = ['PV', 'Attaque', 'Défense', 'Att. spé.', 'Déf. spé.', 'Vitesse'];
    foreach ($labels as $axis => $label) {
        [$x, $y] = radarPoint($axis, $outer);
        $svg .= "<line class=\"radar-grid\" x1=\"160\" y1=\"135\" x2=\"$x\" y2=\"$y\"/>";
        [$x, $y] = radarPoint($axis, $outer + 16);
        $anchor = $axis % 3 === 0 ? 'middle' : ($axis < 3 ? 'start' : 'end');
        $svg .= "<text x=\"$x\" y=\"" . ($y + 4) . "\" text-anchor=\"$anchor\">$label</text>";
    }
    foreach ($entries as $slot => $entry) {
        $points = [];
        foreach ($entry['stats'] as $axis => $stat) {
            $points[] = radarPoint($axis, $outer * $stat['value'] / $max);
        }
        $svg .= '<polygon class="radar-series series-' . $slot . '" stroke-dasharray="' . SERIES[$slot]['dash'] . '" points="' . $polygon($points) . '"/>';
    }
    return $svg . '</svg>';
}

/**
 * Short line in the color and dash of a series, the key between chart, legend and table.
 *
 * @param slot - 0 for A, 1 for B, 2 for C
 * @returns The SVG element
 */
function seriesMarker(int $slot): string
{
    return '<svg class="marker series-' . $slot . '" width="28" height="10" viewBox="0 0 28 10" aria-hidden="true" focusable="false">'
        . '<line x1="2" y1="5" x2="26" y2="5" stroke-dasharray="' . SERIES[$slot]['dash'] . '"/></svg>';
}
