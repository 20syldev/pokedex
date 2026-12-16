"use client";

import { useEffect } from "react";
import { toast } from "sonner";

import { account, accountStore } from "@/hooks/useAccount";
import { openAccountDialog } from "@/lib/account";
import { FRENCH, type MessageKey } from "@/lib/i18n";
import { loadTranslator, readLanguage } from "@/lib/language";
import type { AccountNotice } from "@/lib/session";

// Pace at which the waiting gains are looked at, they leave at most every ten seconds
const TICK_MS = 1000;

// How long the toast of unsent gains stays, in milliseconds
const UNSENT_MS = 20_000;

// What the visitor is told when the account changes on its own
const NOTICES: Record<AccountNotice, MessageKey> = {
    expired: "account.notices.expired",
    unsent: "account.notices.unsent",
    unreachable: "account.notices.unreachable",
    offline: "account.notices.offline",
    capped: "account.notices.capped",
};

/**
 * Shows the toast of an account notice, an expired session offers to sign in again. With gains
 * still waiting the offer stays longer.
 *
 * A notice can arrive before the page is drawn in English, so the toast waits for the language.
 *
 * @param notice - What happened
 */
async function announce(notice: AccountNotice): Promise<void> {
    const i18n = await loadTranslator(readLanguage()).catch(() => FRENCH);

    toast(i18n.t(NOTICES[notice]), {
        id: `account-${notice}`,
        duration: notice === "unsent" ? UNSENT_MS : undefined,
        action:
            notice === "expired" || notice === "unsent"
                ? { label: i18n.t("account.reconnect"), onClick: () => openAccountDialog() }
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
        const stopNotices = account.onNotice((notice) => void announce(notice));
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
