"use client";

import { Download, Info, Loader2, Users } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { DocumentTitle } from "@/components/DocumentTitle";
import { EmptyState } from "@/components/EmptyState";
import { PageShell } from "@/components/PageShell";
import { ShortText } from "@/components/ShortText";
import { ActionBar } from "@/components/team/ActionBar";
import { SavedTeams } from "@/components/team/SavedTeams";
import { ShareButton } from "@/components/team/ShareButton";
import { Suggestions } from "@/components/team/Suggestions";
import { TeamAnalysis } from "@/components/team/TeamAnalysis";
import { TeamImageExport } from "@/components/team/TeamImageExport";
import { TeamSlots } from "@/components/team/TeamSlots";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/useI18n";
import { teamStore, useTeam } from "@/hooks/useTeam";
import { TEAM_SIZE } from "@/lib/constants";
import { analyzeTeam } from "@/lib/coverage";
import type { MessageKey } from "@/lib/i18n";
import { getMany } from "@/lib/pokemon";
import { buildShareUrl, formatIds, parseIds } from "@/lib/share";
import { replaceTeam } from "@/lib/team";
import type { Pokemon } from "@/types/pokemon";

interface TeamActionsProps {
    ids: readonly number[];
    members: readonly Pokemon[];
    adopt?: () => void;
}

/**
 * Loading placeholder of the six slots, shown until the saved team is read from the device.
 */
function TeamSkeleton() {
    const i18n = useI18n();

    return (
        <div aria-busy="true">
            <p role="status" className="sr-only">
                {i18n.t("team.loading")}
            </p>
            <ul aria-hidden="true" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                {Array.from({ length: TEAM_SIZE }, (_, index) => (
                    <li
                        key={index}
                        className="h-64 rounded-2xl border bg-secondary motion-safe:animate-pulse"
                    />
                ))}
            </ul>
        </div>
    );
}

/**
 * Buttons of the docked action bar: share the link and download the image, or adopt a shared team.
 *
 * The image export mounts an off-screen card only while it runs. Progress and failures go through
 * a status line and toasts, which are live regions, so they are announced.
 *
 * @param ids - Ids of the displayed team, written into the shared link
 * @param members - The displayed team, drawn on the image
 * @param adopt - When given, adds a primary button that adopts the team
 */
function TeamActions({ ids, members, adopt }: TeamActionsProps) {
    const [exporting, setExporting] = useState(false);
    const [status, setStatus] = useState<MessageKey | null>(null);
    const i18n = useI18n();

    const handleDone = useCallback(() => {
        setExporting(false);
        setStatus("team.imageDone");
        toast.success(i18n.t("team.imageSaved"));
    }, [i18n]);

    const handleError = useCallback(() => {
        setExporting(false);
        setStatus("team.imageFailed");
        toast.error(i18n.t("team.imageFailed"), {
            description: i18n.t("team.imageFailedHelp"),
        });
    }, [i18n]);

    const handleExport = () => {
        if (exporting) return;

        setStatus("team.imageBusy");
        setExporting(true);
    };

    const getUrl = () => buildShareUrl(window.location.href, { team: formatIds(ids) });

    return (
        <>
            {adopt ? (
                <Button type="button" size="lg" onClick={adopt} className="min-w-0 px-4">
                    <Users aria-hidden="true" />
                    <ShortText full={i18n.t("team.adopt")} short={i18n.t("team.adoptShort")} />
                </Button>
            ) : null}
            <ShareButton
                title={i18n.t("team.shareTitle")}
                text={i18n.t("team.shareText")}
                getUrl={getUrl}
                variant={adopt ? "outline" : "default"}
                compact
            />
            {adopt ? null : (
                <Button
                    type="button"
                    size="lg"
                    variant="outline"
                    aria-disabled={exporting}
                    onClick={handleExport}
                    className="min-w-0 px-4"
                >
                    {exporting ? (
                        <Loader2 className="motion-safe:animate-spin" aria-hidden="true" />
                    ) : (
                        <Download aria-hidden="true" />
                    )}
                    <ShortText
                        full={i18n.t("team.download")}
                        short={i18n.t("team.downloadShort")}
                    />
                </Button>
            )}
            <p role="status" className="sr-only">
                {status ? i18n.t(status) : ""}
            </p>
            {exporting ? (
                <TeamImageExport members={members} onDone={handleDone} onError={handleError} />
            ) : null}
        </>
    );
}

/**
 * Team page content: slots, actions, analysis and suggestions, or a read-only shared team.
 *
 * Without a "team" query parameter it edits the saved team (useTeam). With "?team=1,4,7" it shows
 * that team read-only with a button to adopt it, and adopting offers an undo. Removing a member
 * offers an undo too. Reading the query string needs the client, hence the Suspense boundary in
 * the page.
 */
export function TeamView() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const team = useTeam();
    const i18n = useI18n();
    const slotsHeading = useRef<HTMLHeadingElement>(null);
    const rawShared = searchParams.get("team");
    const sharedIds = useMemo(
        () => (rawShared === null ? null : parseIds(rawShared, TEAM_SIZE)),
        [rawShared],
    );
    const shared = sharedIds !== null && sharedIds.length > 0;
    const invalidLink = sharedIds !== null && sharedIds.length === 0;
    const ids = shared ? sharedIds : team.ids;
    const members = useMemo(() => i18n.localize(getMany(ids)), [ids, i18n]);
    const analysis = useMemo(() => analyzeTeam(members, i18n), [members, i18n]);
    const waiting = !shared && !team.ready;

    const handleRemove = (member: Pokemon, index: number) => {
        team.remove(member.id);
        slotsHeading.current?.focus();

        toast(i18n.t("team.removedSentence", { name: member.name }), {
            duration: 10000,
            action: {
                label: i18n.t("common.undo"),
                onClick: () => {
                    const current = teamStore.getSnapshot().ids;

                    if (current.includes(member.id)) return;

                    if (current.length >= TEAM_SIZE) {
                        toast.error(i18n.t("team.cannotUndo"));

                        return;
                    }

                    const next = [...current];

                    next.splice(Math.min(index, next.length), 0, member.id);
                    teamStore.set(replaceTeam(next));
                },
            },
        });
    };

    const handleAdopt = () => {
        if (!sharedIds) return;

        const previous = team.ids;

        team.replace(sharedIds);
        router.replace("/equipe/");

        toast.success(i18n.t("team.adopted"), {
            duration: 10000,
            action: { label: i18n.t("common.undo"), onClick: () => team.replace(previous) },
        });
    };

    return (
        <PageShell
            title={i18n.t(shared ? "team.shared" : "pages.team.title")}
            subtitle={shared ? i18n.t("team.readOnly") : i18n.t("team.upTo", { max: TEAM_SIZE })}
            className="max-lg:pb-28 max-lg:**:scroll-mb-24"
            actions={
                <p className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 text-base font-bold text-primary-foreground shadow-key">
                    <Users className="size-5" aria-hidden="true" />
                    <span aria-hidden="true">
                        {waiting ? "-" : members.length}/{TEAM_SIZE}
                    </span>
                    <span className="sr-only">
                        {waiting
                            ? i18n.t("common.loading")
                            : i18n.t("team.counter", { members: members.length, max: TEAM_SIZE })}
                    </span>
                </p>
            }
        >
            <DocumentTitle id={shared ? "team.shared" : "pages.team.title"} />
            {invalidLink ? (
                <p
                    role="alert"
                    className="flex gap-2 rounded-2xl border-2 border-destructive-text bg-card p-3 text-sm font-medium"
                >
                    <Info
                        className="mt-0.5 size-5 shrink-0 text-destructive-text"
                        aria-hidden="true"
                    />
                    {i18n.t("team.invalidLink")}
                </p>
            ) : null}
            {shared ? (
                <p className="flex gap-2 rounded-2xl border bg-card p-3 text-sm">
                    <Info className="mt-0.5 size-5 shrink-0 text-primary-text" aria-hidden="true" />
                    <span>
                        {i18n.t("team.sharedNote")}
                        <Link
                            href="/equipe/"
                            className="flex min-h-11 w-fit items-center font-semibold active:opacity-70"
                        >
                            <span className="link-fill underline underline-offset-4">
                                {i18n.t("team.viewMine")}
                            </span>
                        </Link>
                    </span>
                </p>
            ) : null}
            {waiting ? (
                <TeamSkeleton />
            ) : members.length === 0 ? (
                <EmptyState
                    icon={Users}
                    title={i18n.t("team.emptyTitle")}
                    description={i18n.t("team.emptyText")}
                    action={
                        <Button asChild size="lg">
                            <Link href="/">{i18n.t("team.choose")}</Link>
                        </Button>
                    }
                />
            ) : (
                <>
                    <section aria-labelledby="team-slots-title" className="grid gap-3">
                        <h2
                            id="team-slots-title"
                            ref={slotsHeading}
                            tabIndex={-1}
                            className="px-1 text-xl font-bold outline-none max-[14rem]:text-base"
                        >
                            {i18n.t("team.composition")}
                        </h2>
                        <TeamSlots
                            members={members}
                            readOnly={shared}
                            onMove={team.move}
                            onRemove={handleRemove}
                        />
                    </section>
                    <ActionBar label={i18n.t("team.actions")}>
                        <TeamActions
                            ids={ids}
                            members={members}
                            adopt={shared ? handleAdopt : undefined}
                        />
                    </ActionBar>
                    <TeamAnalysis analysis={analysis} />
                    {shared ? null : <Suggestions members={members} />}
                </>
            )}
            {shared || waiting ? null : <SavedTeams />}
        </PageShell>
    );
}
