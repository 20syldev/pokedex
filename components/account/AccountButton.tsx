"use client";

import { ExternalLink, LogOut, Upload, UserRound, UserRoundCheck, Users } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { account, useAccount } from "@/hooks/useAccount";
import { useGuestGame } from "@/hooks/useGuestGame";
import { useI18n } from "@/hooks/useI18n";
import { IMPORT_EVENT, openAccountDialog } from "@/lib/account";
import { API_URL } from "@/lib/api";
import { errorKey } from "@/lib/errors";
import { cn } from "@/lib/utils";

interface AccountButtonProps {
    className?: string;
}

// The narrowest screens and large text drop the icon of an entry, so its label stays on one line
const ITEM = "max-[18rem]:px-1 max-[18rem]:text-sm max-[18rem]:[&>svg]:hidden";

/**
 * Account entry of the header, absent without a back end.
 *
 * A guest gets a button that opens the sign in dialog. A member gets a menu: saved teams, the
 * account page of the PHP site, which keeps the password and the deletion, the import while it is
 * still possible, and sign out. The signed in state shows as a filled button with a checked icon,
 * and the accessible name says who is logged in.
 *
 * @param className - Extra classes for the guest button, used to restyle it on the red shell
 */
export function AccountButton({ className }: AccountButtonProps) {
    const { status, username } = useAccount();
    const game = useGuestGame();
    const i18n = useI18n();

    if (!API_URL) return null;

    const signOut = async () => {
        const answer = await account.logout();

        if (answer.ok) toast.success(i18n.t("account.loggedOut"));
        else {
            const description = i18n.t(errorKey(answer.code));

            toast.error(i18n.t("account.logoutFailed"), { description });
        }
    };

    if (status !== "member") {
        return (
            <Button
                type="button"
                variant="outline"
                size="icon-lg"
                aria-label={i18n.t("account.open")}
                aria-haspopup="dialog"
                data-account=""
                onClick={() => openAccountDialog()}
                className={cn("group shrink-0", className)}
            >
                <UserRound
                    className="size-5 transition-[scale] group-hover:zoom-art"
                    aria-hidden="true"
                />
            </Button>
        );
    }

    return (
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    size="icon-lg"
                    aria-label={i18n.t("account.of", { name: username })}
                    data-account=""
                    className="group shrink-0 border-white bg-white text-ink hover:border-white hover:bg-white/90 active:border-white active:bg-white/80 active:text-ink aria-expanded:bg-white/80"
                >
                    <UserRoundCheck
                        className="size-5 transition-[scale] group-hover:zoom-art"
                        aria-hidden="true"
                    />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="max-w-[calc(100vw-1rem)]">
                <DropdownMenuLabel className="[overflow-wrap:anywhere]">
                    {i18n.t("account.connected", { name: username })}
                </DropdownMenuLabel>
                <DropdownMenuItem asChild className={ITEM}>
                    <Link href="/equipe/#equipes">
                        <Users aria-hidden="true" />
                        {i18n.t("account.teams")}
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className={ITEM}>
                    <a href={`${API_URL}/account.php`} target="_blank" rel="noopener">
                        <ExternalLink aria-hidden="true" />
                        {i18n.t("account.mine")}
                        <span className="sr-only">{i18n.t("account.minePhp")}</span>
                    </a>
                </DropdownMenuItem>
                {game ? (
                    <DropdownMenuItem
                        className={ITEM}
                        onSelect={() => window.dispatchEvent(new Event(IMPORT_EVENT))}
                    >
                        <Upload aria-hidden="true" />
                        {i18n.t("account.import")}
                    </DropdownMenuItem>
                ) : null}
                <DropdownMenuSeparator />
                <DropdownMenuItem className={ITEM} onSelect={() => void signOut()}>
                    <LogOut aria-hidden="true" />
                    {i18n.t("account.logout")}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
