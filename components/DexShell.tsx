import type { ReactNode } from "react";

interface DexShellProps {
    header: ReactNode;
    children: ReactNode;
}

/**
 * Red Pokedex device body wrapping the site header and the page screen.
 *
 * The layout mounts it once. Each page then provides its own screen through PageShell, which owns
 * the main landmark. All shell styling lives in the dex-shell utility of globals.css.
 *
 * @param header - Header element rendered on the red body, normally SiteHeader
 * @param children - The current page
 */
export function DexShell({ header, children }: DexShellProps) {
    return (
        <div className="dex-shell mx-auto w-full max-w-7xl lg:rounded-b-[2.25rem]">
            {header}
            {children}
        </div>
    );
}
