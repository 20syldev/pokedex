import { StatBar } from "@/components/StatBar";
import { formatCount, STAT_KEYS, statLabel, statTotal } from "@/lib/format";
import type { PokemonType, Stats } from "@/types/pokemon";

interface StatListProps {
    stats: Stats;
    type?: PokemonType;
    max?: number;
}

/**
 * The six base stats as a list of StatBar rows, followed by the total.
 *
 * @param stats - Base stats of a Pokemon
 * @param type - Type that colors the bars, the primary color when omitted
 * @param max - Value that fills a bar, see StatBar
 */
export function StatList({ stats, type, max }: StatListProps) {
    return (
        <ul className="grid gap-2.5">
            {STAT_KEYS.map((key) => (
                <li key={key}>
                    <StatBar label={statLabel(key)} value={stats[key]} max={max} type={type} />
                </li>
            ))}
            <li className="flex items-baseline justify-end gap-3 pt-1">
                <span className="text-sm font-semibold text-muted-foreground">Total</span>
                <span className="text-xl font-extrabold tabular-nums">
                    {formatCount(statTotal(stats))}
                </span>
            </li>
        </ul>
    );
}
