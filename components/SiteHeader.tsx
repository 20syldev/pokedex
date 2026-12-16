import Link from "next/link";

import { AccountButton } from "@/components/account/AccountButton";
import { CommandButton } from "@/components/command/CommandButton";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { Pokeball } from "@/components/Pokeball";
import { Signature } from "@/components/Signature";
import { TabBar } from "@/components/TabBar";
import { Text } from "@/components/Text";
import { ThemeToggle } from "@/components/ThemeToggle";

/**
 * Site-wide header on the red Dex shell: language switch, compact signature, logo, menu,
 * account and theme toggle.
 *
 * It is the banner landmark of every page and contains no heading: each page owns its single h1
 * through PageShell. The logo links home with the visible site name as its accessible name. The main
 * navigation gets its own header row from 1024 px and joins the logo's row from 1280 px, where it
 * fits. Below 1024 px it lives in the bottom tab bar. Below 18 rem, meaning large text on a phone,
 * the signature is left to the legal dialog, the language switch joins the buttons, and the round
 * parts keep a size in pixels, so that the page shows under the header. Narrow phones tighten the
 * logo and, with the account button, the buttons too, so that they share one row.
 */
export function SiteHeader() {
    return (
        <header className="relative grid gap-1 px-2 pt-0.5 pb-4 max-[18rem]:pt-2 max-[18rem]:pb-[12px] lg:px-4">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 max-[18rem]:hidden">
                <LanguageSwitch />
                <Signature className="ml-auto text-shell-foreground" />
            </div>
            <div className="group/bar flex flex-wrap items-center justify-end gap-x-3 gap-y-2 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-y-0 xl:grid-cols-[auto_1fr_auto]">
                <div className="min-w-0 grow basis-36 max-[23rem]:group-has-[[data-account]]/bar:basis-32 lg:basis-auto">
                    <Link
                        href="/"
                        className="press group inline-flex min-h-12 max-w-full items-center gap-3 rounded-full pr-3 text-shell-foreground max-[23rem]:gap-2 max-[23rem]:pr-0"
                    >
                        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white shadow-key max-[23rem]:size-[40px]">
                            <Pokeball className="size-10 max-[23rem]:size-8 max-[18rem]:size-[32px] transition-[rotate] duration-200 group-hover:turn group-focus-visible:turn" />
                        </span>
                        <span className="min-w-0 font-heading text-xl leading-none font-extrabold tracking-tight text-balance [overflow-wrap:anywhere] min-[400px]:text-2xl lg:whitespace-nowrap">
                            <Text id="site.name" />
                        </span>
                    </Link>
                </div>
                <TabBar placement="top" />
                <div className="flex max-w-full flex-wrap items-center justify-end gap-2 justify-self-end max-[23rem]:has-[[data-account]]:gap-1 max-[23rem]:has-[[data-account]]:[&>button]:size-[44px] max-[18rem]:gap-[6px] max-[18rem]:[&>button]:size-[44px] max-[18rem]:[&>button_svg]:size-[22px]">
                    <LanguageSwitch className="hidden max-[18rem]:flex max-[18rem]:[&>button]:min-h-[44px] max-[18rem]:[&>button]:min-w-[40px] max-[18rem]:[&>button]:px-[6px]" />
                    <CommandButton className="border-white/60 bg-black/20 text-shell-foreground hover:border-white hover:bg-black/30 active:border-white active:bg-black/45 active:text-shell-foreground aria-expanded:border-white aria-expanded:bg-black/45" />
                    <AccountButton className="border-white/60 bg-black/20 text-shell-foreground hover:border-white hover:bg-black/30 active:border-white active:bg-black/45 active:text-shell-foreground" />
                    <ThemeToggle className="border-white/60 bg-black/20 text-shell-foreground hover:border-white hover:bg-black/30 active:border-white active:bg-black/45 active:text-shell-foreground aria-expanded:border-white aria-expanded:bg-black/45" />
                </div>
            </div>
        </header>
    );
}
