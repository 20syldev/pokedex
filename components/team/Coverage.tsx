"use client";

import { Ban, CircleCheck } from "lucide-react";

import { TypeBadge } from "@/components/TypeBadge";
import { useI18n } from "@/hooks/useI18n";
import type { PokemonType } from "@/types/pokemon";

interface CoverageProps {
    covered: readonly PokemonType[];
    missing: readonly PokemonType[];
}

interface TypeListProps {
    heading: string;
    types: readonly PokemonType[];
    kind: "covered" | "missing";
}

/**
 * Labelled list of type badges, each with an icon that tells covered from missing.
 *
 * @param heading - Sentence introducing the list, with its count
 * @param types - Types to list
 * @param kind - "covered" shows a check icon, "missing" a barred icon
 */
function TypeList({ heading, types, kind }: TypeListProps) {
    const i18n = useI18n();
    const Icon = kind === "covered" ? CircleCheck : Ban;

    return (
        <div className="grid gap-2">
            <h4 className="text-sm font-bold">{heading}</h4>
            {types.length > 0 ? (
                <ul className="flex flex-wrap gap-2">
                    {types.map((type) => (
                        <li key={type} className="inline-flex items-center gap-1">
                            <Icon
                                className={
                                    kind === "covered"
                                        ? "size-4 text-success"
                                        : "size-4 text-destructive-text"
                                }
                                aria-hidden="true"
                            />
                            <TypeBadge type={type} />
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-sm text-muted-foreground">{i18n.t("team.nothing")}</p>
            )}
        </div>
    );
}

/**
 * Offensive coverage of the team through its own types.
 *
 * Splits the 18 types into those the team hits super effectively with a same-type attack and those
 * it does not. Each list carries a count in its heading and an icon on every badge.
 *
 * @param covered - Types hit super effectively
 * @param missing - Types the team cannot hit super effectively
 */
export function Coverage({ covered, missing }: CoverageProps) {
    const i18n = useI18n();

    return (
        <div className="grid gap-4">
            <TypeList
                heading={i18n.t("team.covered", { number: covered.length })}
                types={covered}
                kind="covered"
            />
            <TypeList
                heading={i18n.t("team.uncovered", { number: missing.length })}
                types={missing}
                kind="missing"
            />
        </div>
    );
}
