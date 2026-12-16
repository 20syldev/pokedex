"use client";

import { CircleDot, Eye, EyeOff, List } from "lucide-react";

import { RadioCards } from "@/components/quiz/RadioCards";
import { SelectField } from "@/components/SelectField";
import { formatCount } from "@/lib/format";
import {
    type GenerationFilter,
    GENERATIONS,
    type StatusCounts,
    type StatusFilter,
} from "@/lib/progress";
import type { Generation } from "@/types/pokemon";

interface FiltersProps {
    status: StatusFilter;
    generation: GenerationFilter;
    counts: StatusCounts;
    onStatusChange: (status: StatusFilter) => void;
    onGenerationChange: (generation: GenerationFilter) => void;
}

/**
 * Filter controls of the collection grid: state as large radio chips and generation as a listbox.
 *
 * Each state choice shows how many Pokemon it holds for the chosen generation, so the visitor
 * knows the result before choosing. Both controls have a visible label and at least 44 px of
 * height.
 *
 * @param status - Chosen state, "all", "unseen", "seen" or "caught"
 * @param generation - Chosen generation, "all" or 1 to 9
 * @param counts - Pokemon per state for the chosen generation, shown on the chips
 * @param onStatusChange - Called with the new state
 * @param onGenerationChange - Called with the new generation
 */
export function Filters({
    status,
    generation,
    counts,
    onStatusChange,
    onGenerationChange,
}: FiltersProps) {
    return (
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <RadioCards
                legend="État"
                layout="wrap"
                value={status}
                onChange={onStatusChange}
                options={[
                    { value: "all", label: "Tous", icon: List, detail: formatCount(counts.all) },
                    {
                        value: "unseen",
                        label: "Non vus",
                        icon: EyeOff,
                        detail: formatCount(counts.unseen),
                    },
                    { value: "seen", label: "Vus", icon: Eye, detail: formatCount(counts.seen) },
                    {
                        value: "caught",
                        label: "Capturés",
                        icon: CircleDot,
                        detail: formatCount(counts.caught),
                    },
                ]}
            />
            <SelectField
                label="Génération"
                labelClassName="font-heading font-bold"
                className="sm:w-64"
                value={String(generation)}
                options={[
                    { value: "all", label: "Toutes les générations" },
                    ...GENERATIONS.map((item) => ({
                        value: String(item.generation),
                        label: `Génération ${item.generation} (${item.region})`,
                    })),
                ]}
                onChange={(next) =>
                    onGenerationChange(next === "all" ? "all" : (Number(next) as Generation))
                }
            />
        </div>
    );
}
