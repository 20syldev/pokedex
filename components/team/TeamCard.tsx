"use client";

import Image from "next/image";
import type { Ref } from "react";

import { TypeBadge } from "@/components/TypeBadge";
import { useI18n } from "@/hooks/useI18n";
import { artworkUrl, AUTHOR, TEAM_SIZE } from "@/lib/constants";
import type { TeamMember } from "@/lib/coverage";
import { formatNumber } from "@/lib/format";

interface TeamCardProps {
    members: readonly TeamMember[];
    ref?: Ref<HTMLDivElement>;
}

/**
 * Fixed-width Pokedex card of a team, the picture that the image download captures.
 *
 * Red shell, cream screen, the six slots with artwork, number, name and types, and the trainer
 * line. Its width does not depend on the viewport so the PNG is always the same. Images load
 * eagerly because they are captured right after mounting.
 *
 * @param members - Team members in slot order, up to six, the missing slots are drawn empty
 * @param ref - Receives the card element, the node handed to the image renderer
 */
export function TeamCard({ members, ref }: TeamCardProps) {
    const i18n = useI18n();
    const slots = Array.from({ length: TEAM_SIZE }, (_, index) => members[index]);

    return (
        <div
            ref={ref}
            className="w-[640px] rounded-[2rem] bg-linear-to-b from-shell-top via-shell-mid to-shell-bottom p-4 font-sans text-shell-foreground"
        >
            <div className="flex items-center justify-between px-2 pb-3">
                <span className="lens size-10" />
                <p className="font-heading text-xl font-extrabold tracking-tight">
                    {i18n.t("site.name")}
                </p>
            </div>
            <div className="rounded-3xl bg-background p-4 text-foreground">
                <h2 className="px-1 pb-3 text-2xl font-extrabold tracking-tight">
                    {i18n.t("pages.team.title")}
                </h2>
                <ol className="grid grid-cols-3 gap-3">
                    {slots.map((member, index) =>
                        member ? (
                            <li
                                key={member.id}
                                data-type={member.types[0]}
                                className="dex-tint relative grid justify-items-center gap-1 rounded-2xl border px-2 pt-3 pb-3 text-center"
                            >
                                <span className="absolute top-2 right-2.5 text-xs font-semibold text-muted-foreground tabular-nums">
                                    {formatNumber(member.id)}
                                </span>
                                <Image
                                    src={artworkUrl(member.id)}
                                    alt=""
                                    width={475}
                                    height={475}
                                    loading="eager"
                                    unoptimized
                                    className="mt-3 size-32 object-contain"
                                />
                                <p className="text-base font-bold">{member.name}</p>
                                <div className="flex flex-wrap justify-center gap-1">
                                    {member.types.map((type) => (
                                        <TypeBadge key={type} type={type} />
                                    ))}
                                </div>
                            </li>
                        ) : (
                            <li
                                key={`free-${index}`}
                                className="grid min-h-52 place-items-center rounded-2xl border-2 border-dashed text-sm font-semibold text-muted-foreground"
                            >
                                {i18n.t("team.freeSlot")}
                            </li>
                        ),
                    )}
                </ol>
                <div className="flex items-end justify-between gap-4 px-1 pt-4">
                    <p className="text-base font-bold">
                        {i18n.t("team.trainer", { name: AUTHOR.name })}
                    </p>
                    <p className="text-right text-xs text-muted-foreground">
                        {i18n.t("team.imageSource")}
                    </p>
                </div>
            </div>
        </div>
    );
}
