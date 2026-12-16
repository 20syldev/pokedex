"use client";

import {
    PolarAngleAxis,
    PolarGrid,
    PolarRadiusAxis,
    Radar,
    RadarChart,
    ResponsiveContainer,
} from "recharts";

import { SERIES } from "@/components/compare/series";
import { SeriesMarker } from "@/components/compare/SeriesMarker";
import { useI18n } from "@/hooks/useI18n";
import type { CompareEntry } from "@/lib/compare";
import { STAT_KEYS, statLabel } from "@/lib/format";

interface StatsRadarProps {
    entries: readonly CompareEntry[];
    slots: readonly number[];
}

// Value at the outer ring of the radar, the same scale as the stat bars
const RADAR_MAX = 160;

/**
 * Radar chart of the base stats of up to three Pokemon, with a visible legend.
 *
 * The chart is a visual summary hidden from assistive technology, since the stat table next to it
 * carries every value as text. Series differ by color and by dash pattern. Colors come from the
 * chart tokens through CSS variables, so both themes work. Animation is off.
 *
 * @param entries - The compared Pokemon, in display order
 * @param slots - Slot index (0 for A) of each entry, to pick its color and dash
 */
export function StatsRadar({ entries, slots }: StatsRadarProps) {
    const i18n = useI18n();
    const data = STAT_KEYS.map((key) => {
        const point: Record<string, string | number> = { label: statLabel(key, "short", i18n) };

        entries.forEach((entry, index) => {
            point[`v${index}`] = entry.stats[key];
        });

        return point;
    });

    return (
        <div className="grid gap-2">
            <div aria-hidden="true" className="h-72 w-full">
                <ResponsiveContainer
                    width="100%"
                    height="100%"
                    initialDimension={{ width: 320, height: 288 }}
                >
                    <RadarChart data={data} outerRadius="68%" accessibilityLayer={false}>
                        <PolarGrid stroke="var(--border)" />
                        <PolarAngleAxis
                            dataKey="label"
                            tick={{ fill: "var(--foreground)", fontSize: 12, fontWeight: 600 }}
                        />
                        <PolarRadiusAxis
                            domain={[0, RADAR_MAX]}
                            tick={false}
                            axisLine={false}
                            tickCount={5}
                        />
                        {entries.map((entry, index) => {
                            const series = SERIES[slots[index]];

                            return (
                                <Radar
                                    key={entry.id}
                                    name={entry.name}
                                    dataKey={`v${index}`}
                                    stroke={series.colorVar}
                                    strokeWidth={2.5}
                                    strokeDasharray={series.dash}
                                    fill={series.colorVar}
                                    fillOpacity={0.12}
                                    isAnimationActive={false}
                                />
                            );
                        })}
                    </RadarChart>
                </ResponsiveContainer>
            </div>
            <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm font-semibold">
                {entries.map((entry, index) => (
                    <li key={entry.id} className="inline-flex items-center gap-2">
                        <SeriesMarker slot={slots[index]} />
                        {i18n.t("common.prefix", { label: SERIES[slots[index]].letter })}
                        {entry.name}
                    </li>
                ))}
            </ul>
        </div>
    );
}
