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
import { useI18n } from "@/hooks/useI18n";
import { IMPORT_EVENT } from "@/lib/account";
import { errorKey } from "@/lib/errors";
import type { MessageKey } from "@/lib/i18n";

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
    const [error, setError] = useState<MessageKey | null>(null);
    const i18n = useI18n();

    const fresh = outbox.queued.quiz + outbox.queued.explore === 0 && outbox.challenge === null;
    const open = game !== null && fresh && (asked || !local.declinedImport);

    const later = () => {
        setAsked(false);
        setError(null);
        account.keep({ declinedImport: true });
    };

    const confirm = async () => {
        if (!game || sending) return;

        setSending(true);
        setError(null);

        const answer = await account.importGame(game.fields);

        setSending(false);

        if (answer.ok) {
            setAsked(false);
            toast.success(i18n.t("import.done"));
        } else {
            setError(errorKey(answer.code));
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
                        {i18n.t("import.title")}
                    </DialogTitle>
                    <DialogDescription>
                        {i18n.t("import.text", {
                            caught: i18n.t("counts.caught", { count: game?.caught ?? 0 }),
                            seen: i18n.t("counts.seen", { count: game?.seen ?? 0 }),
                            coins: i18n.t("counts.coins", { count: game?.coins ?? 0 }),
                            name: username,
                        })}
                    </DialogDescription>
                </DialogHeader>
                <p className="text-sm text-muted-foreground">
                    {i18n.t("import.rules", { max: 1000 })}
                </p>
                <p
                    role="alert"
                    className="text-sm font-semibold text-destructive-text empty:hidden"
                >
                    {error ? (
                        <span className="flex items-start gap-2">
                            <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
                            {i18n.t(error)}
                        </span>
                    ) : null}
                </p>
                <DialogFooter>
                    <Button variant="outline" className="max-[18rem]:px-1" onClick={later}>
                        {i18n.t("import.later")}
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
                        {i18n.t("import.confirm")}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
