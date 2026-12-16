import Link from "next/link";

import { AccountButton } from "@/components/account/AccountButton";
import { CommandButton } from "@/components/command/CommandButton";
import { Pokeball } from "@/components/Pokeball";
import { Signature } from "@/components/Signature";
import { TabBar } from "@/components/TabBar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SITE_NAME } from "@/lib/constants";

/**
 * Site-wide header on the red Dex shell: compact signature, logo, menu, account and theme toggle.
 *
 * It is the banner landmark of every page and contains no heading: each page owns its single h1
 * through PageShell. The logo links home with the visible site name as its accessible name. The main
 * navigation gets its own header row from 1024 px and joins the logo's row from 1280 px, where it
 * fits. Below 1024 px it lives in the bottom tab bar.
 */
export function SiteHeader() {
    return (
        <header className="relative grid gap-1 px-2 pt-0.5 pb-4 lg:px-4">
            <div className="flex justify-end">
                <Signature className="text-shell-foreground" />
            </div>
            <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-y-0 xl:grid-cols-[auto_1fr_auto]">
                <div className="min-w-0 grow basis-36 lg:basis-auto">
                    <Link
                        href="/"
                        className="press group inline-flex min-h-12 max-w-full items-center gap-3 rounded-full pr-3 text-shell-foreground max-[18rem]:flex-wrap max-[18rem]:rounded-3xl"
                    >
                        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white shadow-key">
                            <Pokeball className="size-10 transition-[rotate] duration-200 group-hover:turn group-focus-visible:turn" />
                        </span>
                        <span className="min-w-0 font-heading text-xl leading-none font-extrabold tracking-tight text-balance [overflow-wrap:anywhere] min-[400px]:text-2xl lg:whitespace-nowrap">
                            {SITE_NAME}
                        </span>
                    </Link>
                </div>
                <TabBar placement="top" />
                <div className="flex max-w-full flex-wrap items-center justify-end gap-2 justify-self-end">
                    <CommandButton className="border-white/60 bg-black/20 text-shell-foreground hover:border-white hover:bg-black/30 active:border-white active:bg-black/45 active:text-shell-foreground aria-expanded:border-white aria-expanded:bg-black/45" />
                    <AccountButton className="border-white/60 bg-black/20 text-shell-foreground hover:border-white hover:bg-black/30 active:border-white active:bg-black/45 active:text-shell-foreground" />
                    <ThemeToggle className="border-white/60 bg-black/20 text-shell-foreground hover:border-white hover:bg-black/30 active:border-white active:bg-black/45 active:text-shell-foreground aria-expanded:border-white aria-expanded:bg-black/45" />
                </div>
            </div>
        </header>
    );
}
