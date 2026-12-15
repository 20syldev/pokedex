import { TEAM_SIZE } from "@/lib/constants";
import { formatDecimal, STAT_KEYS, type StatKey, statTotal, typeName } from "@/lib/format";
import {
    bestMultiplier,
    multiplier,
    POKEMON_TYPES,
    teamDefense,
    type TeamDefenseRow,
    uncovered,
} from "@/lib/typechart";
import type { Pokemon, PokemonType, Stats } from "@/types/pokemon";

export type TeamMember = Pick<Pokemon, "id" | "name" | "types" | "stats">;

export type Candidate = TeamMember & Pick<Pokemon, "isLegendary" | "isMythical" | "isBaby">;

export interface DefenseRow extends TeamDefenseRow {
    danger: boolean;
}

export interface TeamStats {
    average: Stats;
    averageTotal: number;
    sumTotal: number;
}

export interface Verdict {
    strengths: string[];
    weaknesses: string[];
}

export interface TeamAnalysis {
    count: number;
    defense: DefenseRow[];
    dangerTypes: PokemonType[];
    covered: PokemonType[];
    uncovered: PokemonType[];
    stats: TeamStats;
    verdict: Verdict;
}

export interface Suggestion {
    pokemon: Candidate;
    score: number;
    resists: PokemonType[];
    hits: PokemonType[];
}

// Members weak to one attacking type at which the type becomes a threat for the whole team
export const DANGER_THRESHOLD = 3;

// Candidates below this base stat total are skipped as suggestions, they are mostly unevolved
export const MIN_SUGGESTION_TOTAL = 400;

// Number of types of the dataset, used in sentences such as "12 types sur 18"
const TYPE_COUNT = POKEMON_TYPES.length;

/**
 * Joins French type names in a sentence: "Feu", "Feu et Eau", "Feu, Eau et Glace".
 *
 * @param types - Types to name, in the order to display
 * @param limit - Maximum number of names written, the rest is summed up as "et N autres"
 * @returns The French enumeration
 */
export function listTypes(types: readonly PokemonType[], limit = types.length): string {
    const shown = types.slice(0, limit).map(typeName);
    const hidden = types.length - shown.length;

    if (hidden > 0) return `${shown.join(", ")} et ${hidden} autre${hidden > 1 ? "s" : ""}`;
    if (shown.length <= 1) return shown.join("");

    return `${shown.slice(0, -1).join(", ")} et ${shown[shown.length - 1]}`;
}

/**
 * Lists the distinct types carried by a team, which are the types its moves get a same-type bonus on.
 *
 * @param members - The team
 * @returns Unique types in canonical order
 */
export function teamTypes(members: readonly TeamMember[]): PokemonType[] {
    const present = new Set(members.flatMap((member) => member.types));

    return POKEMON_TYPES.filter((type) => present.has(type));
}

/**
 * Computes the defensive table of a team and flags the types that threaten it.
 *
 * @param members - The team
 * @returns One row per attacking type, danger is true when at least DANGER_THRESHOLD members are weak to it
 */
export function defenseRows(members: readonly TeamMember[]): DefenseRow[] {
    return teamDefense(members.map((member) => member.types)).map((row) => ({
        ...row,
        danger: row.weak >= DANGER_THRESHOLD,
    }));
}

/**
 * Averages the base stats of a team and sums their totals.
 *
 * @param members - The team, an empty team gives zeros
 * @returns Average of each stat, average and sum of the base stat totals
 */
export function teamStats(members: readonly TeamMember[]): TeamStats {
    const average = {} as Stats;

    for (const key of STAT_KEYS) {
        const sum = members.reduce((total, member) => total + member.stats[key], 0);

        average[key] = members.length > 0 ? sum / members.length : 0;
    }

    const sumTotal = members.reduce((total, member) => total + statTotal(member.stats), 0);

    return {
        average,
        averageTotal: members.length > 0 ? sumTotal / members.length : 0,
        sumTotal,
    };
}

/**
 * Averages a group of stat keys, used for the speed, bulk and power remarks of the verdict.
 *
 * @param stats - Average stats of the team
 * @param keys - Stats to average
 * @returns The mean of the selected stats
 */
function meanOf(stats: Stats, keys: readonly StatKey[]): number {
    return keys.reduce((total, key) => total + stats[key], 0) / keys.length;
}

/**
 * Finds the types carried by at least DANGER_THRESHOLD members, a sign of low variety.
 *
 * @param members - The team
 * @returns The over-represented types in canonical order
 */
function crowdedTypes(members: readonly TeamMember[]): PokemonType[] {
    return POKEMON_TYPES.filter(
        (type) =>
            members.filter((member) => member.types.includes(type)).length >= DANGER_THRESHOLD,
    );
}

/**
 * Writes the plain French strengths of a team from its numbers.
 *
 * @param members - The team
 * @param defense - Rows of the defensive table
 * @param covered - Types hit super effectively by the team's own types
 * @param stats - Team stats
 * @returns Short sentences, possibly none
 */
function writeStrengths(
    members: readonly TeamMember[],
    defense: readonly DefenseRow[],
    covered: readonly PokemonType[],
    stats: TeamStats,
): string[] {
    const sentences: string[] = [];
    const solid = defense.filter((row) => row.resist + row.immune >= 3 && row.weak <= 1);
    const distinct = teamTypes(members).length;

    if (covered.length >= 14) {
        sentences.push(
            `Très bonne couverture offensive : ${covered.length} types sur ${TYPE_COUNT} touchés par un coup super efficace.`,
        );
    } else if (covered.length >= 11) {
        sentences.push(
            `Bonne couverture offensive : ${covered.length} types sur ${TYPE_COUNT} touchés par un coup super efficace.`,
        );
    }

    if (solid.length > 0) {
        sentences.push(
            `Solide face à ${listTypes(
                solid.map((row) => row.type),
                4,
            )} : au moins trois membres résistent ou sont immunisés.`,
        );
    }

    if (members.length >= 3 && !defense.some((row) => row.danger)) {
        sentences.push("Aucun type d’attaque ne menace trois membres ou plus à la fois.");
    }

    if (members.length > 0 && stats.average.speed >= 80) {
        sentences.push(
            `Équipe rapide : vitesse moyenne de ${formatDecimal(stats.average.speed, 0)}.`,
        );
    }

    if (members.length > 0 && meanOf(stats.average, ["hp", "defense", "specialDefense"]) >= 80) {
        sentences.push("Équipe robuste : points de vie et défenses moyens élevés.");
    }

    if (members.length > 0 && meanOf(stats.average, ["attack", "specialAttack"]) >= 85) {
        sentences.push("Forte puissance offensive : attaques moyennes élevées.");
    }

    if (members.length >= 4 && distinct >= 8) {
        sentences.push(`Grande variété : ${distinct} types différents dans l’équipe.`);
    }

    return sentences;
}

/**
 * Writes the plain French weaknesses of a team from its numbers.
 *
 * @param members - The team
 * @param defense - Rows of the defensive table
 * @param missing - Types the team cannot hit super effectively
 * @param stats - Team stats
 * @returns Short sentences, possibly none
 */
function writeWeaknesses(
    members: readonly TeamMember[],
    defense: readonly DefenseRow[],
    missing: readonly PokemonType[],
    stats: TeamStats,
): string[] {
    const sentences: string[] = [];
    const danger = defense.filter((row) => row.danger).map((row) => row.type);
    const exposed = defense
        .filter((row) => !row.danger && row.weak > row.resist + row.immune)
        .map((row) => row.type);
    const crowded = crowdedTypes(members);

    if (danger.length > 0) {
        sentences.push(`Trois membres ou plus sont faibles face à ${listTypes(danger)}.`);
    }

    if (exposed.length > 0) {
        sentences.push(`Peu de résistances face à ${listTypes(exposed, 5)}.`);
    }

    if (members.length > 0 && missing.length > 0) {
        sentences.push(
            `Aucun coup super efficace avec les types de l’équipe contre ${listTypes(missing, 5)}.`,
        );
    }

    if (crowded.length > 0) {
        sentences.push(`Trois membres ou plus partagent le type ${listTypes(crowded)}.`);
    }

    if (members.length > 0 && stats.average.speed < 60) {
        sentences.push(
            `Équipe lente : vitesse moyenne de ${formatDecimal(stats.average.speed, 0)}.`,
        );
    }

    if (members.length > 0 && meanOf(stats.average, ["hp", "defense", "specialDefense"]) < 60) {
        sentences.push("Équipe fragile : points de vie et défenses moyens faibles.");
    }

    if (members.length < TEAM_SIZE) {
        const free = TEAM_SIZE - members.length;

        sentences.push(
            `Il reste ${free} emplacement${free > 1 ? "s" : ""} libre${free > 1 ? "s" : ""}.`,
        );
    }

    return sentences;
}

/**
 * Builds the strengths and weaknesses of a team as plain French sentences.
 *
 * @param members - The team
 * @returns Strengths and weaknesses, each list has at least one sentence
 */
export function buildVerdict(members: readonly TeamMember[]): Verdict {
    const defense = defenseRows(members);
    const own = teamTypes(members);
    const missing = uncovered(own);
    const covered = POKEMON_TYPES.filter((type) => !missing.includes(type));
    const stats = teamStats(members);
    const strengths = writeStrengths(members, defense, own.length > 0 ? covered : [], stats);
    const weaknesses = writeWeaknesses(members, defense, own.length > 0 ? missing : [], stats);

    return {
        strengths: strengths.length > 0 ? strengths : ["Aucun point fort marqué pour l’instant."],
        weaknesses: weaknesses.length > 0 ? weaknesses : ["Aucun point faible notable, bien joué."],
    };
}

/**
 * Runs the whole team analysis in one pass.
 *
 * Offensive coverage only considers the types of the members (same-type bonus), and single
 * defending types, as the type chart does.
 *
 * @param members - The team, from zero to six Pokemon
 * @returns Defensive table, dangerous types, offensive coverage, stats and the verdict
 */
export function analyzeTeam(members: readonly TeamMember[]): TeamAnalysis {
    const defense = defenseRows(members);
    const own = teamTypes(members);
    const missing = own.length > 0 ? uncovered(own) : [...POKEMON_TYPES];

    return {
        count: members.length,
        defense,
        dangerTypes: defense.filter((row) => row.danger).map((row) => row.type),
        covered: POKEMON_TYPES.filter((type) => !missing.includes(type)),
        uncovered: missing,
        stats: teamStats(members),
        verdict: buildVerdict(members),
    };
}

/**
 * Scores how much a candidate patches the defensive gaps of a team and covers its blind spots.
 *
 * @param candidate - Pokemon to evaluate
 * @param gaps - Rows of the defensive table where more members are weak than resistant or immune
 * @param blind - Types the team cannot hit super effectively
 * @returns The raw patch value, the score with a small base stat bonus, and the types that explain it, resisted gaps and newly hit types
 */
function scoreCandidate(
    candidate: Candidate,
    gaps: readonly DefenseRow[],
    blind: readonly PokemonType[],
): { raw: number; score: number; resists: PokemonType[]; hits: PokemonType[] } {
    let score = 0;
    const resists: PokemonType[] = [];
    const hits: PokemonType[] = [];

    for (const row of gaps) {
        const value = multiplier(row.type, candidate.types);
        const severity = row.weak - row.resist - row.immune;

        if (value === 0) {
            score += severity * 1.5;
            resists.push(row.type);
        } else if (value < 1) {
            score += severity;
            resists.push(row.type);
        } else if (value > 1) {
            score -= severity * 1.5;
        }
    }

    for (const type of blind) {
        if (bestMultiplier(candidate.types, [type]) >= 2) {
            score += 0.6;
            hits.push(type);
        }
    }

    return { raw: score, score: score + statTotal(candidate.stats) / 1000, resists, hits };
}

/**
 * Picks the Pokemon that best patch the weaknesses of a team.
 *
 * Legendary, mythical, baby and low stat Pokemon are left out, so are current members. Defensive
 * gaps weigh more than offensive blind spots. Two suggestions never share the exact same types.
 *
 * @param members - The team, an empty team gives no suggestion
 * @param pool - Candidates, normally the whole dataset
 * @param limit - Number of suggestions wanted, 3 by default
 * @returns Best candidates first, each with the types it resists and the new types it hits
 */
export function suggestPatches(
    members: readonly TeamMember[],
    pool: readonly Candidate[],
    limit = 3,
): Suggestion[] {
    if (members.length === 0) return [];

    const gaps = defenseRows(members)
        .filter((row) => row.weak > row.resist + row.immune)
        .sort((a, b) => b.weak - b.resist - b.immune - (a.weak - a.resist - a.immune));
    const blind = uncovered(teamTypes(members));
    const taken = new Set(members.map((member) => member.id));
    const ranked: Suggestion[] = [];

    for (const candidate of pool) {
        const eligible =
            !taken.has(candidate.id) &&
            !candidate.isLegendary &&
            !candidate.isMythical &&
            !candidate.isBaby &&
            statTotal(candidate.stats) >= MIN_SUGGESTION_TOTAL;

        if (!eligible) continue;

        const { raw, score, resists, hits } = scoreCandidate(candidate, gaps, blind);

        if (raw > 0 && (resists.length > 0 || hits.length > 0)) {
            ranked.push({ pokemon: candidate, score, resists, hits });
        }
    }

    ranked.sort((a, b) => b.score - a.score || a.pokemon.id - b.pokemon.id);

    const picked: Suggestion[] = [];
    const seen = new Set<string>();

    for (const suggestion of ranked) {
        const key = [...suggestion.pokemon.types].sort().join("/");

        if (seen.has(key)) continue;

        seen.add(key);
        picked.push(suggestion);

        if (picked.length >= limit) break;
    }

    return picked;
}
