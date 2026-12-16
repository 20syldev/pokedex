"use client";

import { CircleAlert, FolderOpen, LogIn, Save, Trash2 } from "lucide-react";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";

import { PokemonImage } from "@/components/PokemonImage";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { account, useAccount } from "@/hooks/useAccount";
import { useI18n } from "@/hooks/useI18n";
import { useTeam } from "@/hooks/useTeam";
import { openAccountDialog, type SavedTeam, TEAM_NAME_MAX } from "@/lib/account";
import { API_URL } from "@/lib/api";
import { errorKey } from "@/lib/errors";
import type { MessageKey } from "@/lib/i18n";
import { getMany } from "@/lib/pokemon";
import type { Outcome } from "@/lib/session";

// Card of the section, the same shell as the other sections of the team page
const CARD = "grid scroll-mt-4 gap-3 rounded-3xl border bg-card p-4 shadow-card max-[18rem]:p-3";

interface MemberTeamsProps {
    owner: string;
}

/**
 * Saved teams of a member: save the current team under a name, load one, delete one.
 *
 * The list is read once per account, and every answer gives the whole list again or says why there
 * is none. Loading replaces the team of the device and offers an undo,
 * deleting asks first. Results go through toasts and errors through an alert region.
 *
 * @param owner - Username of the account
 */
function MemberTeams({ owner }: MemberTeamsProps) {
    const { ids, replace, ready } = useTeam();
    const [teams, setTeams] = useState<SavedTeam[] | null>(null);
    const [name, setName] = useState("");
    const [error, setError] = useState<MessageKey | null>(null);
    const i18n = useI18n();
    const [busy, setBusy] = useState(false);
    const [doomed, setDoomed] = useState<SavedTeam | null>(null);
    const titleRef = useRef<HTMLHeadingElement>(null);
    const nameRef = useRef<HTMLInputElement>(null);
    const id = useId();

    const receive = (answer: Outcome<{ teams: SavedTeam[] }>) => {
        if (answer.ok) setTeams(answer.teams);

        setError(answer.ok ? null : errorKey(answer.code, "team"));

        return answer.ok;
    };

    const save = async (event: FormEvent) => {
        event.preventDefault();

        if (busy) return;

        const title = name.trim();

        if (!title || ids.length === 0) {
            setError(title ? "saved.needMember" : "saved.needName");
            nameRef.current?.focus();

            return;
        }

        setBusy(true);

        if (receive(await account.saveTeam(title, ids))) {
            setName("");
            toast.success(i18n.t("saved.saved", { name: title }));
        }

        setBusy(false);
    };

    const load = (team: SavedTeam) => {
        const previous = ids;

        replace(team.ids);
        toast.success(i18n.t("saved.loaded", { name: team.name }), {
            duration: 10000,
            action: { label: i18n.t("common.undo"), onClick: () => replace(previous) },
        });
    };

    const remove = async () => {
        if (!doomed || busy) return;

        const team = doomed;

        setBusy(true);

        if (receive(await account.deleteTeam(team.id))) {
            toast.success(i18n.t("saved.deleted", { name: team.name }));
        }

        setBusy(false);
        setDoomed(null);
    };

    useEffect(() => {
        let current = true;

        account.teams().then((answer) => {
            if (!current) return;

            if (answer.ok) setTeams(answer.teams);
            else setError(errorKey(answer.code, "team"));
        });

        return () => {
            current = false;
        };
    }, [owner]);

    return (
        <section id="equipes" aria-labelledby={`${id}-title`} className={CARD}>
            <h2
                id={`${id}-title`}
                ref={titleRef}
                tabIndex={-1}
                className="text-xl font-bold outline-none max-[18rem]:text-base"
            >
                {i18n.t("saved.title")}
            </h2>
            <p className="text-sm text-muted-foreground">{i18n.t("saved.note", { name: owner })}</p>
            <form noValidate onSubmit={save} className="grid gap-1.5 lg:max-w-xl">
                <Label htmlFor={`${id}-name`}>{i18n.t("saved.currentName")}</Label>
                <div className="flex flex-wrap gap-2">
                    <Input
                        ref={nameRef}
                        id={`${id}-name`}
                        value={name}
                        maxLength={TEAM_NAME_MAX}
                        autoComplete="off"
                        onChange={(event) => setName(event.target.value)}
                        className="min-w-0 grow basis-44"
                    />
                    <Button
                        type="submit"
                        aria-disabled={busy || !ready}
                        className="min-h-12 grow sm:grow-0 max-[18rem]:px-1 max-[18rem]:has-[>svg]:px-1 max-[18rem]:[&>svg]:hidden"
                    >
                        <Save aria-hidden="true" />
                        {i18n.t("saved.save")}
                    </Button>
                </div>
            </form>
            <p
                role="alert"
                className="flex items-start gap-2 text-sm font-semibold text-destructive-text empty:hidden"
            >
                {error ? (
                    <>
                        <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
                        <span>{i18n.t(error)}</span>
                    </>
                ) : null}
            </p>
            {teams === null ? (
                error ? null : (
                    <p role="status" className="text-sm text-muted-foreground">
                        {i18n.t("saved.loading")}
                    </p>
                )
            ) : teams.length === 0 ? (
                <p className="text-sm text-muted-foreground">{i18n.t("saved.none")}</p>
            ) : (
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,24rem),1fr))] gap-2">
                    {teams.map((team) => (
                        <li
                            key={team.id}
                            className="grid content-start gap-2 rounded-2xl border p-3 max-[18rem]:p-1.5"
                        >
                            <h3 className="font-bold [overflow-wrap:anywhere]">{team.name}</h3>
                            <ul className="game-surface flex flex-wrap gap-1">
                                {getMany(team.ids).map((pokemon) => (
                                    <li key={pokemon.id} className="rounded-xl bg-muted">
                                        <PokemonImage
                                            id={pokemon.id}
                                            name={pokemon.name}
                                            variant="sprite"
                                            className="size-14"
                                        />
                                    </li>
                                ))}
                            </ul>
                            <div className="flex flex-wrap gap-2 *:grow">
                                <Button
                                    variant="outline"
                                    className="max-[18rem]:px-1 max-[18rem]:has-[>svg]:px-1 max-[18rem]:[&>svg]:hidden"
                                    onClick={() => load(team)}
                                    aria-label={i18n.t("saved.loadName", { name: team.name })}
                                >
                                    <FolderOpen aria-hidden="true" />
                                    {i18n.t("saved.load")}
                                </Button>
                                <Button
                                    variant="ghost"
                                    className="max-[18rem]:px-1 max-[18rem]:has-[>svg]:px-1 max-[18rem]:[&>svg]:hidden"
                                    onClick={() => setDoomed(team)}
                                    aria-label={i18n.t("saved.deleteName", { name: team.name })}
                                >
                                    <Trash2 aria-hidden="true" />
                                    {i18n.t("saved.delete")}
                                </Button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
            <Dialog open={doomed !== null} onOpenChange={(open) => !open && setDoomed(null)}>
                <DialogContent
                    onCloseAutoFocus={(event) => {
                        event.preventDefault();
                        titleRef.current?.focus();
                    }}
                    className="max-[22rem]:max-w-[calc(100%-0.5rem)] max-[22rem]:p-3"
                >
                    <DialogHeader>
                        <DialogTitle className="leading-tight max-[18rem]:text-base">
                            {i18n.t("saved.confirmTitle")}
                        </DialogTitle>
                        <DialogDescription>
                            {i18n.t("saved.confirmText", { name: doomed?.name ?? "" })}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            className="max-[18rem]:px-1"
                            onClick={() => setDoomed(null)}
                        >
                            {i18n.t("common.cancel")}
                        </Button>
                        <Button
                            variant="destructive"
                            className="max-[18rem]:px-1"
                            aria-disabled={busy}
                            onClick={remove}
                        >
                            {i18n.t("saved.delete")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </section>
    );
}

/**
 * Saved teams section of the team page, shared with the PHP site.
 *
 * Nothing shows without a back end or when it cannot be reached. A guest is told what an account
 * would add and can sign in from there.
 */
export function SavedTeams() {
    const { status, username } = useAccount();
    const i18n = useI18n();

    if (!API_URL || status === "unreachable" || status === "off") return null;

    if (status === "member") return <MemberTeams key={username} owner={username} />;

    return (
        <section id="equipes" aria-labelledby="saved-teams-title" className={CARD}>
            <h2 id="saved-teams-title" className="text-xl font-bold max-[18rem]:text-base">
                {i18n.t("saved.title")}
            </h2>
            <p className="text-sm text-muted-foreground">{i18n.t("saved.invite")}</p>
            <Button
                variant="outline"
                onClick={() => openAccountDialog()}
                className="justify-self-start max-[18rem]:px-1 max-[18rem]:has-[>svg]:px-1 max-[18rem]:[&>svg]:hidden"
            >
                <LogIn aria-hidden="true" />
                {i18n.t("account.login")}
            </Button>
        </section>
    );
}
