import type { ReactNode } from "react";

interface DexShellProps {
    header: ReactNode;
    children: ReactNode;
}

/**
 * Red Pokedex device body wrapping the site header and the page screen.
 *
 * The layout mounts it once. Each page then provides its own screen through PageShell, which owns
 * the main landmark. The device fills at least the window. The room around it keeps the page clear
 * of the fixed tab bar below 1024 px, more of it when the page has a fixed action bar, and from
 * 1024 px leaves a gutter on each side for the legal notice button. From 1024 px the device also
 * runs down to the bottom edge of the window with square corners and no drop shadow, so the page
 * background never shows under it. The device is 1280 px wide at most, 1536 px on wide screens and
 * 1792 px on very wide ones, where the grids of cards gain columns. Shell styling lives in the
 * dex-shell utility of globals.css.
 *
 * @param header - Header element rendered on the red body, normally SiteHeader
 * @param children - The current page
 * @returns The device around the header and the page
 */
export function DexShell({ header, children }: DexShellProps) {
    return (
        <div className="flex grow flex-col pb-dock max-lg:[body:has([data-bar=fixed])_&]:pb-dock-bar lg:px-11 lg:pb-0">
            <div className="dex-shell mx-auto flex w-full max-w-7xl grow flex-col min-[110rem]:max-w-[96rem] min-[150rem]:max-w-[112rem]">
                {header}
                {children}
            </div>
        </div>
    );
}
