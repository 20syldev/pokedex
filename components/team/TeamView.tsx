"use client";

import { Download, Info, Loader2, Users } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/EmptyState";
import { PageShell } from "@/components/PageShell";
import { ActionBar } from "@/components/team/ActionBar";
import { ShareButton } from "@/components/team/ShareButton";
import { Suggestions } from "@/components/team/Suggestions";
import { TeamAnalysis } from "@/components/team/TeamAnalysis";
import { TeamImageExport } from "@/components/team/TeamImageExport";
import { TeamSlots } from "@/components/team/TeamSlots";
import { Button } from "@/components/ui/button";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { teamStore, useTeam } from "@/hooks/useTeam";
import { SITE_NAME, TEAM_SIZE } from "@/lib/constants";
import { analyzeTeam } from "@/lib/coverage";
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
    return (
        <div aria-busy="true">
            <p role="status" className="sr-only">
                Chargement de l’équipe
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
 * @param adopt - When given, adds a primary "Adopter cette equipe" button
 */
function TeamActions({ ids, members, adopt }: TeamActionsProps) {
    const [exporting, setExporting] = useState(false);
    const [status, setStatus] = useState("");

    const handleDone = useCallback(() => {
        setExporting(false);
        setStatus("Image téléchargée.");
        toast.success("Image de l’équipe téléchargée.");
    }, []);

    const handleError = useCallback(() => {
        setExporting(false);
        setStatus("La génération de l’image a échoué.");
        toast.error("La génération de l’image a échoué.", {
            description: "Vérifiez votre connexion, puis réessayez.",
        });
    }, []);

    const handleExport = () => {
        if (exporting) return;

        setStatus("Génération de l’image en cours.");
        setExporting(true);
    };

    const getUrl = () => buildShareUrl(window.location.href, { team: formatIds(ids) });

    return (
        <>
            {adopt ? (
                <Button
                    type="button"
                    size="lg"
                    onClick={adopt}
                    className="col-span-2 min-w-0 px-4 whitespace-normal min-[420px]:col-span-1"
                >
                    <Users aria-hidden="true" />
                    Adopter cette équipe
                </Button>
            ) : null}
            <ShareButton
                title="Mon équipe Pokémon"
                text="Découvrez mon équipe de Pokémon."
                getUrl={getUrl}
                variant={adopt ? "outline" : "default"}
                className={adopt ? "col-span-2 min-[420px]:col-span-1" : undefined}
            />
            {adopt ? null : (
                <Button
                    type="button"
                    size="lg"
                    variant="outline"
                    aria-disabled={exporting}
                    onClick={handleExport}
                    className="min-w-0 px-4 whitespace-normal"
                >
                    {exporting ? (
                        <Loader2 className="motion-safe:animate-spin" aria-hidden="true" />
                    ) : (
                        <Download aria-hidden="true" />
                    )}
                    Télécharger l’image
                </Button>
            )}
            <p role="status" className="sr-only">
                {status}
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
    const slotsHeading = useRef<HTMLHeadingElement>(null);
    const rawShared = searchParams.get("team");
    const sharedIds = useMemo(
        () => (rawShared === null ? null : parseIds(rawShared, TEAM_SIZE)),
        [rawShared],
    );
    const shared = sharedIds !== null && sharedIds.length > 0;
    const invalidLink = sharedIds !== null && sharedIds.length === 0;
    const ids = shared ? sharedIds : team.ids;
    const members = useMemo(() => getMany(ids), [ids]);
    const analysis = useMemo(() => analyzeTeam(members), [members]);
    const waiting = !shared && !team.ready;

    useDocumentTitle(shared ? `Équipe partagée | ${SITE_NAME}` : null);

    const handleRemove = (member: Pokemon, index: number) => {
        team.remove(member.id);
        slotsHeading.current?.focus();

        toast(`${member.name} retiré de l’équipe.`, {
            duration: 10000,
            action: {
                label: "Annuler",
                onClick: () => {
                    const current = teamStore.getSnapshot().ids;

                    if (current.includes(member.id)) return;

                    if (current.length >= TEAM_SIZE) {
                        toast.error("L’équipe est complète, impossible d’annuler.");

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

        toast.success("Équipe adoptée, elle est enregistrée sur cet appareil.", {
            duration: 10000,
            action: { label: "Annuler", onClick: () => team.replace(previous) },
        });
    };

    return (
        <PageShell
            title={shared ? "Équipe partagée" : "Mon équipe"}
            subtitle={shared ? "Aperçu en lecture seule" : `Jusqu’à ${TEAM_SIZE} Pokémon`}
            className="max-lg:pb-28 max-lg:**:scroll-mb-24"
            actions={
                <p className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 text-base font-bold text-primary-foreground shadow-key">
                    <Users className="size-5" aria-hidden="true" />
                    <span aria-hidden="true">
                        {waiting ? "-" : members.length}/{TEAM_SIZE}
                    </span>
                    <span className="sr-only">
                        {waiting ? "Chargement" : `${members.length} Pokémon sur ${TEAM_SIZE}`}
                    </span>
                </p>
            }
        >
            {invalidLink ? (
                <p
                    role="alert"
                    className="flex gap-2 rounded-2xl border-2 border-destructive-text bg-card p-3 text-sm font-medium"
                >
                    <Info
                        className="mt-0.5 size-5 shrink-0 text-destructive-text"
                        aria-hidden="true"
                    />
                    Ce lien d’équipe est invalide ou vide. Voici votre équipe enregistrée.
                </p>
            ) : null}
            {shared ? (
                <p className="flex gap-2 rounded-2xl border bg-card p-3 text-sm">
                    <Info className="mt-0.5 size-5 shrink-0 text-primary-text" aria-hidden="true" />
                    <span>
                        Quelqu’un vous a partagé cette équipe. Elle n’est enregistrée sur votre
                        appareil que si vous l’adoptez.
                        <Link
                            href="/equipe/"
                            className="flex min-h-11 w-fit items-center font-semibold underline underline-offset-4 hover:text-primary-text active:opacity-70"
                        >
                            Voir mon équipe
                        </Link>
                    </span>
                </p>
            ) : null}
            {waiting ? (
                <TeamSkeleton />
            ) : members.length === 0 ? (
                <EmptyState
                    icon={Users}
                    title="Votre équipe est vide"
                    description="Ajoutez jusqu’à six Pokémon depuis le Pokédex : l’équipe est analysée dès le premier."
                    action={
                        <Button asChild size="lg">
                            <Link href="/">Choisir mes Pokémon</Link>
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
                            className="px-1 text-xl font-bold outline-none"
                        >
                            Composition
                        </h2>
                        <TeamSlots
                            members={members}
                            readOnly={shared}
                            onMove={team.move}
                            onRemove={handleRemove}
                        />
                    </section>
                    <ActionBar label="Actions de l’équipe">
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
        </PageShell>
    );
}
