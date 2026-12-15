import { isPokemonId, TEAM_SIZE } from "./constants";

export interface TeamState {
    ids: number[];
}

export type TeamAddResult = "added" | "full" | "duplicate" | "invalid";

// Team of a new visitor
export const EMPTY_TEAM: TeamState = { ids: [] };

/**
 * Validates a team read from storage or from a shared link.
 *
 * @param raw - Parsed JSON of any shape
 * @returns A team with unique valid ids, at most TEAM_SIZE of them, in the stored order
 */
export function sanitizeTeam(raw: unknown): TeamState {
    const ids = (raw as { ids?: unknown } | null)?.ids;

    if (!Array.isArray(ids)) return EMPTY_TEAM;

    const unique = [...new Set(ids.filter(isPokemonId))];

    return { ids: unique.slice(0, TEAM_SIZE) };
}

/**
 * Tries to add a Pokemon at the end of the team.
 *
 * @param state - Current team
 * @param id - National dex number to add
 * @returns The new state (the same object when nothing changed) and why: added, full, duplicate or invalid
 */
export function tryAddMember(
    state: TeamState,
    id: number,
): { state: TeamState; result: TeamAddResult } {
    if (!isPokemonId(id)) return { state, result: "invalid" };
    if (state.ids.includes(id)) return { state, result: "duplicate" };
    if (state.ids.length >= TEAM_SIZE) return { state, result: "full" };

    return { state: { ids: [...state.ids, id] }, result: "added" };
}

/**
 * Removes a Pokemon from the team.
 *
 * @param state - Current team
 * @param id - National dex number to remove
 * @returns The new state, the same object when the Pokemon was not in the team
 */
export function removeMember(state: TeamState, id: number): TeamState {
    return state.ids.includes(id) ? { ids: state.ids.filter((member) => member !== id) } : state;
}

/**
 * Moves a member from one slot to another, shifting the others. This is the keyboard and button
 * alternative to dragging.
 *
 * @param state - Current team
 * @param from - Zero-based slot of the member to move
 * @param to - Zero-based destination slot, clamped to the team
 * @returns The new state, the same object when the move changes nothing
 */
export function moveMember(state: TeamState, from: number, to: number): TeamState {
    const last = state.ids.length - 1;

    if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || from > last) return state;

    const target = Math.min(Math.max(to, 0), last);

    if (target === from) return state;

    const ids = [...state.ids];
    const [moved] = ids.splice(from, 1);

    ids.splice(target, 0, moved);

    return { ids };
}

/**
 * Replaces the whole team, for example when loading a saved or shared team.
 *
 * @param ids - Ids in the wanted order, invalid, duplicate and surplus ids are dropped
 * @returns The sanitised team
 */
export function replaceTeam(ids: readonly number[]): TeamState {
    return sanitizeTeam({ ids });
}
