"use client";

import { SearchX } from "lucide-react";
import { useState } from "react";

import { Backup } from "@/components/collection/Backup";
import { Filters } from "@/components/collection/Filters";
import { Grid } from "@/components/collection/Grid";
import { Summary } from "@/components/collection/Summary";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { collectionStore, useCollection } from "@/hooks/useCollection";
import { useI18n } from "@/hooks/useI18n";
import { usePersistentStore } from "@/hooks/usePersistentStore";
import {
    filterEntries,
    type GenerationFilter,
    statusCounts,
    type StatusFilter,
    type TrackEntry,
} from "@/lib/progress";

interface TrackerProps {
    entries: readonly TrackEntry[];
}

// Cards revealed per page, divisible by every column count of the grid
const PAGE_SIZE = 60;

/**
 * Collection tracker: progress summary, filtered grid of every Pokemon and the backup tools.
 *
 * The filters live in memory and any change brings the grid back to its first page. The result
 * count sits in a polite status region, so a filter change is announced. While the saved
 * collection is read, a placeholder of the same height replaces the grid, which avoids showing
 * every Pokemon as unseen for a moment.
 *
 * @param entries - Every Pokemon with id, slug, French name, types and generation, built on the server
 */
export function Tracker({ entries }: TrackerProps) {
    const state = usePersistentStore(collectionStore);
    const { ready } = useCollection();
    const i18n = useI18n();
    const [status, setStatus] = useState<StatusFilter>("all");
    const [generation, setGeneration] = useState<GenerationFilter>("all");
    const [page, setPage] = useState({ key: "all|all", count: PAGE_SIZE });

    const key = `${status}|${generation}`;
    const named = i18n.localize(entries);
    const matches = filterEntries(named, state, { status, generation });
    const visible = Math.min(matches.length, page.key === key ? page.count : PAGE_SIZE);

    const resetFilters = () => {
        setStatus("all");
        setGeneration("all");
    };

    return (
        <div className="grid gap-6">
            <Summary entries={entries} />
            <section aria-labelledby="collection-list-title" className="grid gap-4">
                <h2 id="collection-list-title" className="text-xl font-bold">
                    {i18n.t("collection.all")}
                </h2>
                <Filters
                    status={status}
                    generation={generation}
                    counts={statusCounts(entries, state, generation)}
                    onStatusChange={setStatus}
                    onGenerationChange={setGeneration}
                />
                <p role="status" className="text-sm font-semibold text-muted-foreground">
                    {ready
                        ? i18n.t("collection.matching", { matching: matches.length, visible })
                        : i18n.t("collection.loading")}
                </p>
                {!ready ? (
                    <div
                        aria-hidden="true"
                        className="h-96 rounded-2xl bg-secondary motion-safe:animate-pulse"
                    />
                ) : matches.length === 0 ? (
                    <EmptyState
                        icon={SearchX}
                        title={i18n.t("collection.emptyTitle")}
                        description={i18n.t("collection.emptyText")}
                        action={
                            <Button size="lg" onClick={resetFilters}>
                                {i18n.t("collection.resetFilters")}
                            </Button>
                        }
                    />
                ) : (
                    <Grid
                        entries={matches}
                        visible={visible}
                        pageSize={PAGE_SIZE}
                        onShowMore={() => setPage({ key, count: visible + PAGE_SIZE })}
                    />
                )}
            </section>
            <Backup />
        </div>
    );
}
