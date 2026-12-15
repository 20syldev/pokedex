"use client";

import { usePathname } from "next/navigation";

import { Credits } from "@/components/Credits";
import { TrainerCard } from "@/components/TrainerCard";

/**
 * Site-wide footer holding the author card and the mandatory credits and trademark notice.
 *
 * The full trainer card appears on the home page only (route "/"), every other page gets the
 * compact card. The bottom padding leaves room for the fixed tab bar and the safe-area inset
 * below 1024 px, and for a fixed action bar when the page has one.
 */
export function SiteFooter() {
    const home = usePathname() === "/";

    return (
        <footer className="mx-auto grid w-full max-w-5xl gap-5 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] pt-8 pb-dock lg:px-8 lg:pb-10 max-lg:[body:has([data-bar=fixed])_&]:pb-dock-bar">
            <TrainerCard compact={!home} />
            <Credits />
        </footer>
    );
}
