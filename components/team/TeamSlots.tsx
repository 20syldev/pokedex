"use client";

import { ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { PokemonImage } from "@/components/PokemonImage";
import { TypeBadge } from "@/components/TypeBadge";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/useI18n";
import { TEAM_SIZE } from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Pokemon } from "@/types/pokemon";

interface TeamSlotsProps {
    members: readonly Pokemon[];
    readOnly?: boolean;
    onMove: (from: number, to: number) => void;
    onRemove: (member: Pokemon, index: number) => void;
}

interface FilledSlotProps {
    member: Pokemon;
    index: number;
    count: number;
    readOnly: boolean;
    onMove: (from: number, to: number, direction: "left" | "right") => void;
    onRemove: (member: Pokemon, index: number) => void;
}

interface EmptySlotProps {
    index: number;
}

/**
 * Link-card of a free slot, taking the visitor to the Pokedex to pick a Pokemon.
 *
 * The slot number is spoken after the visible text so six identical links stay distinguishable
 * while the visible label is still part of the accessible name.
 *
 * @param index - Zero-based slot position
 */
function EmptySlot({ index }: EmptySlotProps) {
    const i18n = useI18n();

    return (
        <li>
            <Link
                href="/"
                className="press group flex h-full min-h-60 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed bg-card p-3 text-center max-[22rem]:px-1 hover:border-primary-text hover:bg-secondary active:bg-secondary-press"
            >
                <span className="grid size-11 place-items-center rounded-full bg-secondary text-primary-text transition-[background-color,scale,rotate] group-hover:bg-card group-hover:turn group-hover:zoom-art group-focus-visible:turn">
                    <Plus className="size-6" aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold max-[22rem]:text-xs">
                    {i18n.t("team.freeSlot")}
                </span>
                <span className="text-xs text-muted-foreground">{i18n.t("team.pickOne")}</span>
                <span className="sr-only">
                    {i18n.t("team.slotPosition", { position: index + 1, max: TEAM_SIZE })}
                </span>
            </Link>
        </li>
    );
}

/**
 * Card of a team member: artwork and name as one link, types, then the move and remove buttons.
 *
 * The three buttons share the bottom row in equal 44 px high thirds, so they stay 44 px wide down
 * to 320 px. Move buttons use aria-disabled at the ends of the team instead of disabled, so the
 * focus is never lost. Moving and removing are real buttons, the alternative to dragging.
 *
 * @param member - The Pokemon of the slot
 * @param index - Zero-based slot position
 * @param count - Number of members in the team
 * @param readOnly - Hides the buttons, for a shared team
 * @param onMove - Moves the member from its slot to another, with the direction for focus handling
 * @param onRemove - Removes the member
 */
function FilledSlot({ member, index, count, readOnly, onMove, onRemove }: FilledSlotProps) {
    const i18n = useI18n();
    const first = index === 0;
    const last = index === count - 1;
    const buttonClass =
        "group h-11 w-full rounded-none px-0 focus-visible:-outline-offset-4 first:rounded-bl-2xl last:rounded-br-2xl aria-disabled:opacity-40 aria-disabled:pointer-events-none";

    return (
        <li
            data-type={member.types[0]}
            className="dex-tint enter flex flex-col overflow-hidden rounded-2xl border shadow-card transition-colors hover:border-type-text"
        >
            <Link
                href={`/pokemon/${member.id}/`}
                className="press group relative flex flex-1 flex-col items-center gap-1 px-2 pt-3 text-center outline-offset-[-3px]"
            >
                <span
                    aria-hidden="true"
                    className="absolute top-2 left-2 grid size-6 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground shadow-key"
                >
                    {index + 1}
                </span>
                <span
                    aria-hidden="true"
                    className="absolute top-2 right-2.5 text-xs font-semibold text-muted-foreground tabular-nums"
                >
                    {formatNumber(member.id)}
                </span>
                <PokemonImage
                    id={member.id}
                    name={member.name}
                    decorative
                    className="mt-4 size-24 transition-[scale] duration-200 group-hover:zoom-art group-focus-visible:zoom-art"
                />
                <span className="text-sm leading-tight font-semibold [overflow-wrap:break-word]">
                    {member.name}
                    <span className="sr-only">
                        {i18n.t("team.memberPosition", {
                            id: member.id,
                            position: index + 1,
                            total: count,
                        })}
                    </span>
                </span>
            </Link>
            <div className="flex flex-wrap justify-center gap-1 px-2 pt-1.5 pb-3">
                {member.types.map((type) => (
                    <TypeBadge key={type} type={type} />
                ))}
            </div>
            {readOnly ? null : (
                <div className="grid grid-cols-3 divide-x border-t bg-card">
                    <Button
                        id={`team-move-left-${member.id}`}
                        type="button"
                        variant="ghost"
                        aria-disabled={first}
                        aria-label={i18n.t("team.moveLeft", { name: member.name })}
                        onClick={() => {
                            if (!first) onMove(index, index - 1, "left");
                        }}
                        className={buttonClass}
                    >
                        <ChevronLeft
                            className="size-5 transition-[scale] group-hover:zoom-art"
                            aria-hidden="true"
                        />
                    </Button>
                    <Button
                        id={`team-move-right-${member.id}`}
                        type="button"
                        variant="ghost"
                        aria-disabled={last}
                        aria-label={i18n.t("team.moveRight", { name: member.name })}
                        onClick={() => {
                            if (!last) onMove(index, index + 1, "right");
                        }}
                        className={buttonClass}
                    >
                        <ChevronRight
                            className="size-5 transition-[scale] group-hover:zoom-art"
                            aria-hidden="true"
                        />
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        aria-label={i18n.t("team.removeMember", { name: member.name })}
                        onClick={() => onRemove(member, index)}
                        className={cn(buttonClass, "text-destructive-text hover:bg-destructive/10")}
                    >
                        <X
                            className="size-5 transition-[rotate] group-hover:turn"
                            aria-hidden="true"
                        />
                    </Button>
                </div>
            )}
        </li>
    );
}

/**
 * The six slots of the team as a responsive grid: two large columns on a phone, three on a tablet, six on a wide screen.
 *
 * Free slots are links to the Pokedex. After a move the focus returns to the button that was used,
 * which React would otherwise lose when it reorders the nodes, and a polite status line states the
 * new position for screen readers. A read-only team (shared link) shows its members only.
 *
 * @param members - Team members in slot order
 * @param readOnly - Hides the buttons and the free slots
 * @param onMove - Moves a member from one slot to another
 * @param onRemove - Removes a member, with its slot so the page can offer an undo
 */
export function TeamSlots({ members, readOnly = false, onMove, onRemove }: TeamSlotsProps) {
    const [moved, setMoved] = useState<{ id: number; position: number; total: number } | null>(
        null,
    );
    const i18n = useI18n();
    const pendingFocus = useRef<string | null>(null);

    useEffect(() => {
        if (!pendingFocus.current) return;

        document.getElementById(pendingFocus.current)?.focus();
        pendingFocus.current = null;
    }, [members]);

    const handleMove = (from: number, to: number, direction: "left" | "right") => {
        const member = members[from];

        pendingFocus.current = `team-move-${direction}-${member.id}`;

        setMoved({ id: member.id, position: to + 1, total: members.length });
        onMove(from, to);
    };

    const freeCount = readOnly ? 0 : TEAM_SIZE - members.length;
    const subject = members.find((member) => member.id === moved?.id);

    return (
        <>
            <ol className="grid grid-cols-2 gap-3 max-[18rem]:grid-cols-1 md:grid-cols-3 xl:grid-cols-6">
                {members.map((member, index) => (
                    <FilledSlot
                        key={member.id}
                        member={member}
                        index={index}
                        count={members.length}
                        readOnly={readOnly}
                        onMove={handleMove}
                        onRemove={onRemove}
                    />
                ))}
                {Array.from({ length: freeCount }, (_, offset) => (
                    <EmptySlot key={`free-${offset}`} index={members.length + offset} />
                ))}
            </ol>
            <p role="status" className="sr-only">
                {moved && subject ? i18n.t("team.moved", { ...moved, name: subject.name }) : ""}
            </p>
        </>
    );
}
