"use client";

import { StatBar } from "@/components/StatBar";
import { useI18n } from "@/hooks/useI18n";
import type { TeamStats } from "@/lib/coverage";
import { formatCount, STAT_KEYS, statLabel } from "@/lib/format";

interface StatsPanelProps {
    stats: TeamStats;
    count: number;
}

/**
 * Average base stats of the team as labelled bars, with the average and the sum of the totals.
 *
 * Every bar row carries its value as text, the bar is a decorative echo, so the numbers are the
 * accessible alternative. Averages are rounded to whole points.
 *
 * @param stats - Average of each stat, average total and sum of totals
 * @param count - Number of members, used in the text
 */
export function StatsPanel({ stats, count }: StatsPanelProps) {
    const i18n = useI18n();
    return (
        <div className="grid gap-4">
            <div className="grid gap-2.5">
                {STAT_KEYS.map((key) => (
                    <StatBar
                        key={key}
                        label={statLabel(key, "short", i18n)}
                        value={Math.round(stats.average[key])}
                    />
                ))}
            </div>
            <dl className="grid grid-cols-2 gap-3 border-t pt-3">
                <div>
                    <dt className="text-xs font-semibold text-muted-foreground">
                        {i18n.t("team.averageTotal")}
                    </dt>
                    <dd className="text-xl font-extrabold tabular-nums max-[14rem]:text-sm">
                        {formatCount(Math.round(stats.averageTotal), i18n.lang)}
                    </dd>
                </div>
                <div>
                    <dt className="text-xs font-semibold text-muted-foreground">
                        {i18n.t("team.sumTotal", { members: count })}
                    </dt>
                    <dd className="text-xl font-extrabold tabular-nums max-[14rem]:text-sm">
                        {formatCount(stats.sumTotal, i18n.lang)}
                    </dd>
                </div>
            </dl>
        </div>
    );
}
