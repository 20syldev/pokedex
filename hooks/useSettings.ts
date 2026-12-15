import { useCallback, useMemo } from "react";

import { useMediaQuery } from "@/hooks/useMediaQuery";
import { usePersistentStore } from "@/hooks/usePersistentStore";
import {
    DEFAULT_SETTINGS,
    type ReducedMotionSetting,
    resolveReducedMotion,
    sanitizeSettings,
    type SettingsState,
} from "@/lib/settings";
import { createPersistentStore } from "@/lib/store";

// Settings store, persisted under "pokedex:settings:v1"
export const settingsStore = createPersistentStore<SettingsState>({
    name: "settings",
    version: 1,
    initial: DEFAULT_SETTINGS,
    sanitize: sanitizeSettings,
});

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Reads the visitor settings and the resolved motion preference.
 *
 * The user can force reduced motion on or off; "system" follows the operating system. Use
 * prefersReducedMotion to switch off or shorten any JavaScript driven animation. The CSS side is
 * handled globally by the data-motion attribute that MotionSync sets on the html element.
 *
 * @returns reducedMotion (the chosen setting: "system", "reduce" or "full"), setReducedMotion(value) and prefersReducedMotion (the effective boolean)
 */
export function useSettings() {
    const { reducedMotion } = usePersistentStore(settingsStore);
    const systemReduced = useMediaQuery(REDUCED_QUERY);

    const setReducedMotion = useCallback((value: ReducedMotionSetting) => {
        settingsStore.update((state) => ({ ...state, reducedMotion: value }));
    }, []);

    return useMemo(
        () => ({
            reducedMotion,
            setReducedMotion,
            prefersReducedMotion: resolveReducedMotion(reducedMotion, systemReduced),
        }),
        [reducedMotion, setReducedMotion, systemReduced],
    );
}
