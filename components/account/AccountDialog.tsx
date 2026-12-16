"use client";

import { RotateCw } from "lucide-react";
import { useEffect, useState } from "react";

import { AccountForm } from "@/components/account/AccountForm";
import { PrivacyNote } from "@/components/account/PrivacyNote";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { account, useAccount } from "@/hooks/useAccount";
import { useI18n } from "@/hooks/useI18n";
import { ACCOUNT_EVENT } from "@/lib/account";

type Mode = "login" | "register";

/**
 * Dialog where a visitor signs in or creates an account, opened by openAccountDialog.
 *
 * From 1024 px the form and what the site keeps sit side by side. It closes on its own once the visitor is identified, and is then forgotten so that a later
 * logout does not bring it back. It hands the focus back to the account
 * button of the header, since the button that opened it may be gone by then. When the server cannot
 * be reached it says so and offers to try again, the site staying usable as a guest.
 */
export function AccountDialog() {
    const i18n = useI18n();
    const { status } = useAccount();
    const [mode, setMode] = useState<Mode | null>(null);
    const [retrying, setRetrying] = useState(false);
    const open = mode !== null && status !== "member";
    const register = mode === "register";
    const unreachable = status === "unreachable";

    const retry = async () => {
        if (retrying) return;

        setRetrying(true);
        await account.check();
        setRetrying(false);
    };

    useEffect(() => {
        const show = (event: Event) => {
            setMode((event as CustomEvent<Mode>).detail);
        };

        const stop = account.subscribe(() => {
            if (account.isMember()) setMode(null);
        });

        window.addEventListener(ACCOUNT_EVENT, show);

        return () => {
            stop();
            window.removeEventListener(ACCOUNT_EVENT, show);
        };
    }, []);

    return (
        <Dialog open={open} onOpenChange={(next) => !next && setMode(null)}>
            <DialogContent
                onCloseAutoFocus={(event) => {
                    event.preventDefault();
                    document.querySelector<HTMLElement>("[data-account]")?.focus();
                }}
                className="p-4 max-[22rem]:max-w-[calc(100%-0.5rem)] max-[22rem]:p-3 sm:p-6 lg:max-w-3xl"
            >
                <DialogHeader>
                    <DialogTitle className="leading-tight max-[18rem]:text-base">
                        {i18n.t(register ? "account.register" : "account.login")}
                    </DialogTitle>
                    <DialogDescription>{i18n.t("account.intro")}</DialogDescription>
                </DialogHeader>
                {unreachable ? (
                    <div className="grid gap-3">
                        <p className="text-sm font-semibold">{i18n.t("account.unreachable")}</p>
                        <Button size="lg" aria-disabled={retrying} onClick={retry}>
                            <RotateCw
                                aria-hidden="true"
                                className={retrying ? "motion-safe:animate-spin" : undefined}
                            />
                            {i18n.t("common.retry")}
                        </Button>
                    </div>
                ) : (
                    <div className="grid gap-4 lg:grid-cols-2 lg:items-start lg:gap-6">
                        <div className="grid gap-4">
                            <AccountForm key={mode} mode={register ? "register" : "login"} />
                            <Button
                                type="button"
                                variant="ghost"
                                className="max-[18rem]:px-1"
                                onClick={() => setMode(register ? "login" : "register")}
                            >
                                {i18n.t(register ? "account.haveOne" : "account.register")}
                            </Button>
                        </div>
                        <PrivacyNote />
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
