"use client";

import { ArrowRight, CircleDot } from "lucide-react";
import Link from "next/link";

import { Section } from "@/components/detail/Section";
import { PokemonImage } from "@/components/PokemonImage";
import { useI18n } from "@/hooks/useI18n";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface Stage {
    id: number;
    name: string;
    trigger?: string;
    children: Stage[];
}

interface EvolutionTreeProps {
    root: Stage;
    currentId: number;
}

interface BranchProps {
    node: Stage;
    currentId: number;
}

/**
 * One stage of the evolution tree: a link to the Pokemon and, below it, the stages it leads to.
 *
 * The stage is a 64 px tall link with the sprite, the name, the number and, for evolved stages,
 * the trigger (level, stone, happiness...) as text. The current Pokemon is marked with
 * aria-current="page", a thicker border and a word saying so, so it is told apart without color.
 * Children sit in a nested list with a rail on the left, which reads as a tree and keeps one
 * column on a 320 px screen.
 *
 * @param node - Tree node to draw
 * @param currentId - National dex number of the page being shown
 */
function Branch({ node, currentId }: BranchProps) {
    const i18n = useI18n();
    const name = i18n.name(node);
    const trigger = i18n.texts?.triggers[node.id] ?? node.trigger;
    const current = node.id === currentId;

    return (
        <li className="grid gap-2">
            <Link
                href={`/pokemon/${node.id}/`}
                aria-current={current ? "page" : undefined}
                className={cn(
                    "press group scroll-mb-28 flex min-h-16 flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border-2 bg-card p-2 pr-3 hover:border-type-text hover:bg-secondary active:bg-secondary-press",
                    current && "border-foreground bg-secondary",
                )}
            >
                <PokemonImage
                    id={node.id}
                    name={node.name}
                    variant="sprite"
                    decorative
                    className="size-14 transition-[scale] group-hover:zoom-art group-focus-visible:zoom-art"
                />
                <span className="grid min-w-20 flex-1 leading-tight [overflow-wrap:anywhere]">
                    <span className="font-bold">{name}</span>
                    <span className="text-xs font-semibold text-muted-foreground">
                        {formatNumber(node.id)}
                    </span>
                    {trigger ? (
                        <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-type-text">
                            <ArrowRight aria-hidden="true" className="size-3.5" />
                            {trigger}
                        </span>
                    ) : null}
                </span>
                {current ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border-2 border-foreground px-2.5 py-0.5 text-xs font-bold">
                        <CircleDot aria-hidden="true" className="size-3.5" />
                        {i18n.t("detail.current")}
                    </span>
                ) : null}
            </Link>
            {node.children.length > 0 ? (
                <ul className="ml-2 grid gap-2 border-l-4 border-border pl-2 min-[400px]:ml-6 min-[400px]:pl-4">
                    {node.children.map((child) => (
                        <Branch key={child.id} node={child} currentId={currentId} />
                    ))}
                </ul>
            ) : null}
        </li>
    );
}

/**
 * The evolution section of a detail page, drawn in the language on screen.
 *
 * A Pokemon without evolution gets a sentence instead of a lonely card.
 *
 * @param root - First stage of the chain, resolved on the server
 * @param currentId - National dex number of the page being shown
 */
export function EvolutionTree({ root, currentId }: EvolutionTreeProps) {
    const i18n = useI18n();

    return (
        <Section title={i18n.t("detail.evolutions")}>
            {root.children.length === 0 ? (
                <p className="rounded-2xl border-2 border-dashed bg-card p-4 text-sm font-semibold">
                    {i18n.t("detail.noEvolution")}
                </p>
            ) : (
                <ul aria-label={i18n.t("detail.chain")} className="grid gap-2">
                    <Branch node={root} currentId={currentId} />
                </ul>
            )}
        </Section>
    );
}
