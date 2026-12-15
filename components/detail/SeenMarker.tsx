"use client";

import { useEffect } from "react";

import { useCollection } from "@/hooks/useCollection";

interface SeenMarkerProps {
    id: number;
}

/**
 * Records the Pokemon as seen in the collection when its page opens, and renders nothing.
 *
 * @param id - National dex number of the page being shown
 */
export function SeenMarker({ id }: SeenMarkerProps) {
    const { markSeen } = useCollection();

    useEffect(() => {
        markSeen(id);
    }, [id, markSeen]);

    return null;
}
