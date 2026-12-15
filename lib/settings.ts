export type ReducedMotionSetting = "system" | "reduce" | "full";

export interface SettingsState {
    reducedMotion: ReducedMotionSetting;
}

// Settings of a new visitor: follow the operating system
export const DEFAULT_SETTINGS: SettingsState = { reducedMotion: "system" };

/**
 * Validates settings read from storage.
 *
 * @param raw - Parsed JSON of any shape
 * @returns Valid settings, unknown values fall back to the defaults
 */
export function sanitizeSettings(raw: unknown): SettingsState {
    const value = (raw as { reducedMotion?: unknown } | null)?.reducedMotion;

    return value === "reduce" || value === "full" || value === "system"
        ? { reducedMotion: value }
        : DEFAULT_SETTINGS;
}

/**
 * Resolves the effective motion preference.
 *
 * @param setting - Value chosen in the settings
 * @param systemPrefersReduced - Result of the prefers-reduced-motion media query
 * @returns True when animations must be reduced
 */
export function resolveReducedMotion(
    setting: ReducedMotionSetting,
    systemPrefersReduced: boolean,
): boolean {
    if (setting === "system") return systemPrefersReduced;

    return setting === "reduce";
}
