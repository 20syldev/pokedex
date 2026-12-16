import Link from "next/link";

import { AccountButton } from "@/components/account/AccountButton";
import { CommandButton } from "@/components/command/CommandButton";
import { LanguageKey, LanguageSwitch } from "@/components/LanguageSwitch";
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
 * fits. Below 1024 px it lives in the bottom tab bar. On compact screens, below 480 px wide or on a
 * phone held sideways, the header is a single row: the signature is left to the legal dialog, the
 * two language keys become one key that joins the buttons and the round parts are smaller, with a
 * size in pixels so that large text does not make the header grow. The site name is only shortened
 * below 480 px.
 */
export function SiteHeader() {
    return (
        <header className="relative grid gap-1 px-2 pt-0.5 pb-4 compact:pt-2 compact:pb-3 max-[22.5rem]:px-1.5 lg:px-4">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 compact:hidden">
                <LanguageSwitch />
                <Signature className="ml-auto text-shell-foreground" />
            </div>
            <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2 compact:gap-x-1 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-y-0 xl:grid-cols-[auto_1fr_auto]">
                <div className="min-w-0 grow basis-36 max-[30rem]:basis-28 lg:basis-auto">
                    <Link
                        href="/"
                        className="press group inline-flex min-h-12 max-w-full items-center gap-3 rounded-full pr-3 text-shell-foreground max-[30rem]:gap-1.5 max-[30rem]:pr-0"
                    >
                        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white shadow-key compact:size-[40px] compact:max-[22.5rem]:size-[36px]">
                            <Pokeball className="size-10 compact:size-[32px] compact:max-[22.5rem]:size-[28px] transition-[rotate] duration-200 group-hover:turn group-focus-visible:turn" />
                        </span>
                        <span className="min-w-0 font-heading text-xl leading-none font-extrabold tracking-tight text-balance [overflow-wrap:anywhere] max-[22.5rem]:text-lg min-[32.5rem]:text-2xl lg:whitespace-nowrap">
                            <span className="max-[30rem]:sr-only">
                                <Text id="site.name" />
                            </span>
                            <span aria-hidden="true" className="min-[30rem]:hidden">
                                <Text id="site.short" />
                            </span>
                        </span>
                    </Link>
                </div>
                <TabBar placement="top" />
                <div className="flex max-w-full flex-wrap items-center justify-end gap-2 justify-self-end compact:gap-1 compact:[&>button:not([data-language-key])]:size-[44px] compact:max-[22.5rem]:[&>button:not([data-language-key])]:size-[40px] max-[18rem]:[&>button_svg]:size-[22px]">
                    <LanguageKey className="hidden compact:grid" />
                    <CommandButton className="border-white/60 bg-black/20 text-shell-foreground hover:border-white hover:bg-black/30 active:border-white active:bg-black/45 active:text-shell-foreground aria-expanded:border-white aria-expanded:bg-black/45" />
                    <AccountButton className="border-white/60 bg-black/20 text-shell-foreground hover:border-white hover:bg-black/30 active:border-white active:bg-black/45 active:text-shell-foreground" />
                    <ThemeToggle className="border-white/60 bg-black/20 text-shell-foreground hover:border-white hover:bg-black/30 active:border-white active:bg-black/45 active:text-shell-foreground aria-expanded:border-white aria-expanded:bg-black/45" />
                </div>
            </div>
        </header>
    );
}
