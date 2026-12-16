"use client";

import { useEffect } from "react";
import { toast } from "sonner";

import { account, accountStore } from "@/hooks/useAccount";
import { openAccountDialog } from "@/lib/account";
import type { AccountNotice } from "@/lib/session";

// Pace at which the waiting gains are looked at, they leave at most every ten seconds
const TICK_MS = 1000;

// How long the toast of unsent gains stays, in milliseconds
const UNSENT_MS = 20_000;

// What the visitor is told when the account changes on its own
const NOTICES: Record<AccountNotice, string> = {
    expired: "Votre session a expiré, vous voyez la partie de ce navigateur.",
    unsent: "Votre session a expiré. Reconnectez-vous sans recharger la page pour envoyer vos gains en attente.",
    unreachable:
        "Le serveur des comptes est injoignable, vous voyez la partie de ce navigateur en attendant.",
    offline: "Le serveur des comptes ne répond pas, vos gains seront envoyés dès que possible.",
    capped: "Le plafond de pièces du jour de votre compte est atteint, il se renouvelle demain.",
};

/**
 * Shows the toast of an account notice, an expired session offers to sign in again. With gains
 * still waiting the offer stays longer.
 *
 * @param notice - What happened
 */
function announce(notice: AccountNotice): void {
    toast(NOTICES[notice], {
        id: `account-${notice}`,
        duration: notice === "unsent" ? UNSENT_MS : undefined,
        action:
            notice === "expired" || notice === "unsent"
                ? { label: "Se reconnecter", onClick: () => openAccountDialog() }
                : undefined,
    });
}

/**
 * Drives the account session of the page and renders nothing.
 *
 * It asks who the visitor is, sends the waiting gains by the clock, when the page is hidden and
 * when it is left, and looks again when the visitor comes back, comes online again or signs in or
 * out in another tab.
 */
export function AccountSync() {
    useEffect(() => {
        const stopNotices = account.onNotice(announce);
        const stopFollowing = accountStore.subscribe(() => void account.follow());
        const timer = window.setInterval(() => void account.tick(), TICK_MS);

        const visibility = () => {
            if (document.visibilityState === "hidden") account.flush(false);
            else void account.refresh();
        };
        const leave = () => account.flush(true);
        const online = () => void account.refresh();

        document.addEventListener("visibilitychange", visibility);
        window.addEventListener("pagehide", leave);
        window.addEventListener("online", online);
        void account.check();

        return () => {
            stopNotices();
            stopFollowing();
            window.clearInterval(timer);
            document.removeEventListener("visibilitychange", visibility);
            window.removeEventListener("pagehide", leave);
            window.removeEventListener("online", online);
        };
    }, []);

    return null;
}
