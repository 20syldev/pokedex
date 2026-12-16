"use client";

import { CircleAlert, LoaderCircle, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { account, useAccount } from "@/hooks/useAccount";
import { useGuestGame } from "@/hooks/useGuestGame";
import { IMPORT_EVENT } from "@/lib/account";
import { formatCount } from "@/lib/format";
import { plural } from "@/lib/progress";

/**
 * Offers to copy the game of this browser to a new account.
 *
 * It opens by itself after the first login when the account has no game and the browser has one.
 * Declining is remembered for this account, the offer stays in the account menu while it is still
 * possible, and never shows once coins are waiting to be sent, since the server would refuse it.
 * The game of the browser is never changed.
 */
export function ImportDialog() {
    const { username, local, outbox } = useAccount();
    const game = useGuestGame();
    const [asked, setAsked] = useState(false);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");

    const fresh = outbox.queued.quiz + outbox.queued.explore === 0 && outbox.challenge === null;
    const open = game !== null && fresh && (asked || !local.declinedImport);

    const later = () => {
        setAsked(false);
        setError("");
        account.keep({ declinedImport: true });
    };

    const confirm = async () => {
        if (!game || sending) return;

        setSending(true);
        setError("");

        const answer = await account.importGame(game.fields);

        setSending(false);

        if (answer.ok) {
            setAsked(false);
            toast.success("La partie de ce navigateur a été copiée sur votre compte.");
        } else {
            setError(answer.message);
        }
    };

    useEffect(() => {
        const show = () => setAsked(true);

        window.addEventListener(IMPORT_EVENT, show);

        return () => window.removeEventListener(IMPORT_EVENT, show);
    }, []);

    return (
        <Dialog open={open} onOpenChange={(next) => !next && later()}>
            <DialogContent
                onCloseAutoFocus={(event) => {
                    event.preventDefault();
                    document.querySelector<HTMLElement>("[data-account]")?.focus();
                }}
                className="p-4 max-[22rem]:max-w-[calc(100%-0.5rem)] max-[22rem]:p-3 sm:p-6"
            >
                <DialogHeader className="text-left">
                    <DialogTitle className="pr-10 leading-tight max-[18rem]:text-base">
                        Importer votre partie ?
                    </DialogTitle>
                    <DialogDescription>
                        Ce navigateur garde une partie jouée sans compte :{" "}
                        {formatCount(game?.caught ?? 0)} {plural(game?.caught ?? 0, "capturé")},{" "}
                        {formatCount(game?.seen ?? 0)} {plural(game?.seen ?? 0, "vu")} et{" "}
                        {formatCount(game?.coins ?? 0)} {plural(game?.coins ?? 0, "pièce")}. Vous
                        pouvez la copier sur le compte {username}.
                    </DialogDescription>
                </DialogHeader>
                <p className="text-sm text-muted-foreground">
                    L’import n’est possible qu’une fois, tant que ce compte n’a pas encore de
                    partie. Les pièces sont limitées à {formatCount(1000)}. La partie de ce
                    navigateur reste telle quelle.
                </p>
                <p
                    role="alert"
                    className="text-sm font-semibold text-destructive-text empty:hidden"
                >
                    {error ? (
                        <span className="flex items-start gap-2">
                            <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
                            {error}
                        </span>
                    ) : null}
                </p>
                <DialogFooter>
                    <Button variant="outline" className="max-[18rem]:px-1" onClick={later}>
                        Plus tard
                    </Button>
                    <Button
                        aria-disabled={sending}
                        className="max-[18rem]:has-[>svg]:px-1 max-[18rem]:[&>svg]:hidden"
                        onClick={confirm}
                    >
                        {sending ? (
                            <LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" />
                        ) : (
                            <Upload aria-hidden="true" />
                        )}
                        Importer
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
