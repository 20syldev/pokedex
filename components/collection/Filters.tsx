"use client";

import { ChevronDown, CircleCheck, Eye, EyeOff, List } from "lucide-react";
import { useId } from "react";

import { RadioCards } from "@/components/quiz/RadioCards";
import { Label } from "@/components/ui/label";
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
 * Filter controls of the collection grid: state as large radio chips and generation as a native select.
 *
 * Each state choice shows how many Pokemon it holds for the chosen generation, so the visitor
 * knows the result before choosing. Both controls have a visible label, at least 44 px of height
 * and a 16 px font (no zoom on iOS). The select is the native one, so phones open their own picker.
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
    const selectId = useId();

    return (
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <RadioCards
                legend="État"
                name="collection-status"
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
                        icon: CircleCheck,
                        detail: formatCount(counts.caught),
                    },
                ]}
            />
            <div className="grid gap-1.5">
                <Label htmlFor={selectId} className="text-sm font-bold">
                    Génération
                </Label>
                <div className="relative sm:w-64">
                    <select
                        id={selectId}
                        value={String(generation)}
                        onChange={(event) =>
                            onGenerationChange(
                                event.target.value === "all"
                                    ? "all"
                                    : (Number(event.target.value) as Generation),
                            )
                        }
                        className="peer h-12 w-full appearance-none rounded-xl border-[1.5px] border-input bg-card pr-11 pl-4 text-base font-medium hover:border-foreground hover:bg-secondary active:bg-secondary-press"
                    >
                        <option value="all">Toutes les générations</option>
                        {GENERATIONS.map((item) => (
                            <option key={item.generation} value={String(item.generation)}>
                                Génération {item.generation} ({item.region})
                            </option>
                        ))}
                    </select>
                    <ChevronDown
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 transition-colors peer-hover:text-primary-text peer-focus:text-primary-text"
                    />
                </div>
            </div>
        </div>
    );
}
