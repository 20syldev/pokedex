import { useMemo } from "react";

import { useAccount } from "@/hooks/useAccount";
import { localBoosterStore } from "@/hooks/useBoosters";
import { localCollectionStore } from "@/hooks/useCollection";
import { usePersistentStore } from "@/hooks/usePersistentStore";
import { localQuizStore } from "@/hooks/useQuizPrefs";
import { hasAccountGame, hasGuestGame, importFields } from "@/lib/account";
import { collectionCounts } from "@/lib/collection";

/**
 * Tells whether the game of this browser can be copied to the account, and what it holds.
 *
 * Only a member whose account has no game yet can import, and only a browser that played has
 * something to give.
 *
 * @returns null when there is nothing to import, else the fields of import.php and the figures to show
 */
export function useGuestGame() {
    const { server } = useAccount();
    const collection = usePersistentStore(localCollectionStore);
    const boosters = usePersistentStore(localBoosterStore);
    const prefs = usePersistentStore(localQuizStore);

    return useMemo(() => {
        if (!server || hasAccountGame(server)) return null;

        if (!hasGuestGame(collection, boosters, prefs)) return null;

        const { caught, seen } = collectionCounts(collection);

        return {
            fields: importFields(collection, boosters, prefs),
            caught,
            seen,
            coins: collection.coins,
        };
    }, [server, collection, boosters, prefs]);
}
