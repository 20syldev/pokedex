"use client";

import { Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useTeam } from "@/hooks/useTeam";
import { cn } from "@/lib/utils";

interface TeamBarProps {
    id: number;
    name: string;
}

/**
 * Builds the sentence about free team slots.
 *
 * @param count - Pokemon in the team
 * @param max - Team size
 * @returns For example "Equipe : 4/6, il reste 2 emplacements"
 */
function slotsText(count: number, max: number): string {
    const left = max - count;

    if (left === 0) return `Équipe : ${count}/${max}, complète`;

    return `Équipe : ${count}/${max}, il reste ${left} emplacement${left > 1 ? "s" : ""}`;
}

/**
 * Sticky action bar of the detail page: add to or remove from the team, in the thumb zone.
 *
 * It is sticky (not fixed) and the last child of the page grid, so it is in view from the first
 * screen, floats above the tab bar through the bottom-dock offset while the page scrolls, and rests
 * in the flow at the end without hiding the footer credits. The button is 52 px tall and full width. A full team keeps the button
 * focusable and uses aria-disabled with a visible explanation and a link to the team page, so the
 * reason is available to everyone, not only on hover. The result of each action is announced twice
 * on purpose: by a sonner toast and by the polite slot counter.
 *
 * @param id - National dex number of the Pokemon
 * @param name - French name, used in the messages
 */
export function TeamBar({ id, name }: TeamBarProps) {
    const team = useTeam();
    const explanationId = useId();
    const [announced, setAnnounced] = useState("");
    const inTeam = team.has(id);
    const blocked = team.isFull && !inTeam;

    const onPress = () => {
        if (blocked) return;

        if (inTeam) {
            team.remove(id);
            toast.success(`${name} retiré de l’équipe`);
            setAnnounced(`${name} retiré de l’équipe.`);

            return;
        }

        const result = team.add(id);

        if (result === "added") {
            toast.success(`${name} ajouté à l’équipe`);
            setAnnounced(`${name} ajouté à l’équipe.`);
        } else if (result === "full") {
            toast.error("Votre équipe est complète");
        } else if (result === "duplicate") {
            toast.info(`${name} est déjà dans l’équipe`);
        }
    };

    return (
        <div
            data-bar=""
            className="sticky bottom-dock z-30 grid gap-1.5 rounded-3xl border-2 bg-card p-2.5 shadow-lift lg:col-start-2 short:p-1.5"
        >
            <Button
                type="button"
                size="lg"
                variant={inTeam ? "outline" : "default"}
                disabled={!team.ready}
                aria-disabled={blocked || undefined}
                aria-describedby={blocked ? explanationId : undefined}
                onClick={onPress}
                className={cn("short:min-h-11", blocked && "cursor-not-allowed opacity-60")}
            >
                {inTeam ? <Minus aria-hidden="true" /> : <Plus aria-hidden="true" />}
                {inTeam ? "Retirer de l’équipe" : "Ajouter à l’équipe"}
            </Button>
            {blocked ? (
                <p id={explanationId} className="px-1 text-center text-sm font-semibold">
                    Votre équipe est complète ({team.count}/{team.max}). Retirez un Pokémon pour
                    ajouter {name}.{" "}
                    <Link
                        href="/equipe"
                        className="inline-flex min-h-11 items-center font-bold text-primary-text active:opacity-70"
                    >
                        <span className="link-fill underline underline-offset-4">
                            Gérer l’équipe
                        </span>
                    </Link>
                </p>
            ) : (
                <p className="min-h-5 px-1 text-center text-xs font-semibold text-muted-foreground short:sr-only">
                    {team.ready ? slotsText(team.count, team.max) : ""}
                </p>
            )}
            <p aria-live="polite" className="sr-only">
                {announced}
                {announced && team.ready ? ` ${slotsText(team.count, team.max)}.` : ""}
            </p>
        </div>
    );
}
