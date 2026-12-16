<?php

require_once __DIR__ . '/typechart.php';

// Members weak to one attacking type at which it becomes a threat for the whole team
const DANGER_THRESHOLD = 3;

// Candidates below this base stat total are not suggested, they are mostly unevolved
const MIN_SUGGESTION_TOTAL = 400;

/**
 * Type keys of a Pokemon.
 *
 * @param pokemon - Pokemon as built by toPokemon()
 * @returns One or two keys, in slot order
 */
function typeKeys(array $pokemon): array
{
    return array_column($pokemon['types'], 'key');
}

/**
 * Sum of the six base stats.
 *
 * @param pokemon - Pokemon as built by toPokemon()
 * @returns The total
 */
function statTotal(array $pokemon): int
{
    return array_sum(array_column($pokemon['stats'], 'value'));
}

/**
 * Counts, for each attacking type, how many members are weak to it, resist it or are immune.
 *
 * @param members - Team members
 * @returns One row per type, "danger" from DANGER_THRESHOLD weak members
 */
function defenseRows(array $members): array
{
    $rows = [];
    foreach (TYPE_NAMES as $type => $label) {
        $row = ['type' => $type, 'label' => $label, 'weak' => 0, 'resist' => 0, 'immune' => 0];
        foreach ($members as $member) {
            $value = typeMultiplier($type, typeKeys($member));
            if ($value === 0.0) {
                $row['immune']++;
            } elseif ($value < 1) {
                $row['resist']++;
            } elseif ($value > 1) {
                $row['weak']++;
            }
        }
        $row['danger'] = $row['weak'] >= DANGER_THRESHOLD;
        $rows[] = $row;
    }
    return $rows;
}

/**
 * Sentence that sums up the threats of a defensive table.
 *
 * @param rows - Rows of defenseRows()
 * @returns A French sentence
 */
function dangerSentence(array $rows): string
{
    $types = array_column(array_filter($rows, fn (array $row) => $row['danger']), 'type');
    if ($types === []) {
        return 'Aucun type ne touche ' . DANGER_THRESHOLD . ' membres ou plus à la fois.';
    }
    $many = count($types) > 1;
    return ($many ? 'Menaces : ' : 'Menace : ') . listTypes($types) . ($many ? ' touchent chacun' : ' touche')
        . ' au moins ' . DANGER_THRESHOLD . " membres de l'équipe.";
}

/**
 * Types the team cannot hit super effectively with its own types.
 *
 * @param members - Team members
 * @returns Type keys
 */
function uncoveredTypes(array $members): array
{
    $own = array_merge(...array_map('typeKeys', $members));
    return array_values(array_filter(array_keys(TYPE_NAMES), function (string $target) use ($own) {
        foreach ($own as $attack) {
            if (typeMultiplier($attack, [$target]) > 1) {
                return false;
            }
        }
        return true;
    }));
}

/**
 * Picks the Pokemon that best patch the weaknesses of a team.
 *
 * Legendary and baby Pokemon, weak ones and members are left out. Two suggestions never share the same types.
 *
 * @param members - Team members, none gives no suggestion
 * @param pool - Candidates, normally every Pokemon
 * @param limit - Number of suggestions wanted
 * @returns Best first, each with the "id" and a French "reason"
 */
function suggestPatches(array $members, array $pool, int $limit = 3): array
{
    if ($members === []) {
        return [];
    }
    $gaps = array_values(array_filter(defenseRows($members), fn (array $row) => $row['weak'] > $row['resist'] + $row['immune']));
    usort($gaps, fn (array $a, array $b) => ($b['weak'] - $b['resist'] - $b['immune']) <=> ($a['weak'] - $a['resist'] - $a['immune']));
    $blind = uncoveredTypes($members);
    $taken = array_column($members, 'id');

    $ranked = [];
    foreach ($pool as $candidate) {
        if (in_array($candidate['id'], $taken, true) || $candidate['legendary'] || $candidate['baby']) {
            continue;
        }
        $total = statTotal($candidate);
        if ($total < MIN_SUGGESTION_TOTAL) {
            continue;
        }
        $types = typeKeys($candidate);
        $score = 0.0;
        $resists = $hits = [];
        foreach ($gaps as $row) {
            $value = typeMultiplier($row['type'], $types);
            $severity = $row['weak'] - $row['resist'] - $row['immune'];
            if ($value < 1) {
                $score += $value === 0.0 ? $severity * 1.5 : $severity;
                $resists[] = $row['type'];
            } elseif ($value > 1) {
                $score -= $severity * 1.5;
            }
        }
        foreach ($blind as $target) {
            foreach ($types as $attack) {
                if (typeMultiplier($attack, [$target]) > 1) {
                    $score += 0.6;
                    $hits[] = $target;
                    break;
                }
            }
        }
        if ($score > 0 && ($resists !== [] || $hits !== [])) {
            sort($types);
            $ranked[] = ['id' => $candidate['id'], 'score' => $score + $total / 1000, 'types' => implode('/', $types),
                'resists' => $resists, 'hits' => $hits];
        }
    }
    usort($ranked, fn (array $a, array $b) => [$b['score'], $a['id']] <=> [$a['score'], $b['id']]);

    $picked = [];
    foreach ($ranked as $entry) {
        if (isset($picked[$entry['types']])) {
            continue;
        }
        $reason = $entry['resists'] === [] ? '' : 'Résiste à ' . listTypes($entry['resists'], 4) . '. ';
        $reason .= $entry['hits'] === [] ? '' : 'Touche ' . listTypes($entry['hits'], 4) . ' en coup super efficace.';
        $picked[$entry['types']] = ['id' => $entry['id'], 'reason' => trim($reason)];
        if (count($picked) >= $limit) {
            break;
        }
    }
    return array_values($picked);
}
