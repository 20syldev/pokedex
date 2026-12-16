"use client";

import { Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/useI18n";
import { useTeam } from "@/hooks/useTeam";
import type { MessageKey, Translator } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface TeamBarProps {
    id: number;
    name: string;
}

/**
 * Builds the sentence about free team slots.
 *
 * @param members - Pokemon in the team
 * @param max - Team size
 * @param i18n - Translator of the language on screen
 * @returns For example "Team: 4/6, 2 slots left"
 */
function slotsText(members: number, max: number, i18n: Translator): string {
    const count = max - members;

    return count === 0
        ? i18n.t("team.slotsFull", { members, max })
        : i18n.t("team.slotsLeft", { members, max, count });
}

/**
 * Sticky action bar of the detail page: add to or remove from the team, in the thumb zone.
 *
 * It is sticky (not fixed) and the last child of the page grid, so it is in view from the first
 * screen, floats above the tab bar through the bottom-dock offset while the page scrolls, and rests
 * in the flow at the end without hiding content. The button is 52 px tall and full width. From
 * 1024 px the slot count sits beside the button when both fit, and below it otherwise. A full
 * team keeps the button focusable and uses aria-disabled with a visible explanation and a link to
 * the team page, so the reason is available to everyone, not only on hover. The result of each
 * action is announced twice on purpose: by a sonner toast and by the polite slot counter.
 *
 * @param id - National dex number of the Pokemon
 * @param name - French name of the dataset, the messages use the one on screen
 * @returns The button, the slot count and the announcement region
 */
export function TeamBar({ id, name: french }: TeamBarProps) {
    const i18n = useI18n();
    const name = i18n.name({ id, name: french });
    const team = useTeam();
    const explanationId = useId();
    const [announced, setAnnounced] = useState<MessageKey | null>(null);
    const inTeam = team.has(id);
    const blocked = team.isFull && !inTeam;

    const onPress = () => {
        if (blocked) return;

        if (inTeam) {
            team.remove(id);
            toast.success(i18n.t("team.removed", { name }));
            setAnnounced("team.removedSentence");

            return;
        }

        const result = team.add(id);

        if (result === "added") {
            toast.success(i18n.t("team.added", { name }));
            setAnnounced("team.addedSentence");
        } else if (result === "full") {
            toast.error(i18n.t("team.full"));
        } else if (result === "duplicate") {
            toast.info(i18n.t("team.duplicate", { name }));
        }
    };

    return (
        <div
            data-bar=""
            className="sticky bottom-dock z-30 grid gap-1.5 rounded-3xl border-2 bg-card p-2.5 shadow-lift lg:col-start-2 lg:flex lg:flex-wrap lg:items-center lg:gap-x-4 short:p-1.5"
        >
            <Button
                type="button"
                size="lg"
                variant={inTeam ? "outline" : "default"}
                disabled={!team.ready}
                aria-disabled={blocked || undefined}
                aria-describedby={blocked ? explanationId : undefined}
                onClick={onPress}
                className={cn(
                    "short:min-h-11 lg:grow-[999]",
                    blocked && "cursor-not-allowed opacity-60",
                )}
            >
                {inTeam ? <Minus aria-hidden="true" /> : <Plus aria-hidden="true" />}
                {i18n.t(inTeam ? "team.remove" : "team.add")}
            </Button>
            {blocked ? (
                <p id={explanationId} className="px-1 text-center text-sm font-semibold lg:w-full">
                    {i18n.t("team.fullHelp", { members: team.count, max: team.max, name })}{" "}
                    <Link
                        href="/equipe"
                        className="inline-flex min-h-11 items-center font-bold text-primary-text active:opacity-70"
                    >
                        <span className="link-fill underline underline-offset-4">
                            {i18n.t("team.manage")}
                        </span>
                    </Link>
                </p>
            ) : (
                <p className="min-h-5 px-1 text-center text-xs font-semibold text-muted-foreground lg:grow short:sr-only">
                    {team.ready ? slotsText(team.count, team.max, i18n) : ""}
                </p>
            )}
            <p aria-live="polite" className="sr-only">
                {announced ? i18n.t(announced, { name }) : ""}
                {announced && team.ready ? ` ${slotsText(team.count, team.max, i18n)}.` : ""}
            </p>
        </div>
    );
}
