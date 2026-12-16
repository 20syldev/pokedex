"use client";

import { CircleDot, Eye, EyeOff, List } from "lucide-react";

import { RadioCards } from "@/components/quiz/RadioCards";
import { SelectField } from "@/components/SelectField";
import { useI18n } from "@/hooks/useI18n";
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

// State choices in order, each with its icon
const STATUSES = [
    { value: "all", icon: List },
    { value: "unseen", icon: EyeOff },
    { value: "seen", icon: Eye },
    { value: "caught", icon: CircleDot },
] as const;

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
    const i18n = useI18n();
    return (
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <RadioCards
                legend={i18n.t("collection.state")}
                layout="wrap"
                value={status}
                onChange={onStatusChange}
                options={STATUSES.map(({ value, icon }) => ({
                    value,
                    icon,
                    label: i18n.t(`collection.statuses.${value}`),
                    detail: formatCount(counts[value], i18n.lang),
                }))}
            />
            <SelectField
                label={i18n.t("collection.generation")}
                labelClassName="font-heading font-bold"
                className="sm:w-64"
                value={String(generation)}
                options={[
                    { value: "all", label: i18n.t("collection.allGenerations") },
                    ...GENERATIONS.map((id) => ({
                        value: String(id),
                        label: i18n.t("collection.generationRegion", {
                            id,
                            region: i18n.t(`regions.${id}`),
                        }),
                    })),
                ]}
                onChange={(next) =>
                    onGenerationChange(next === "all" ? "all" : (Number(next) as Generation))
                }
            />
        </div>
    );
}
