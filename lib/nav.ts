export interface NavItem {
    href: string;
    id: "dex" | "team" | "compare" | "games" | "collection";
    prefixes: readonly string[];
}

// The five main destinations, in navigation order. Prefixes keep a section highlighted on its sub pages
export const NAV_ITEMS: readonly NavItem[] = [
    { href: "/", id: "dex", prefixes: ["/pokemon"] },
    { href: "/equipe", id: "team", prefixes: [] },
    { href: "/comparer", id: "compare", prefixes: [] },
    { href: "/jeux", id: "games", prefixes: ["/quiz", "/boosters", "/herbes"] },
    { href: "/collection", id: "collection", prefixes: [] },
];

/**
 * Removes the trailing slash of a pathname, except for the root.
 *
 * @param pathname - Path as given by the router, with or without a trailing slash
 * @returns The path without trailing slash, or "/" for the root
 */
function trimSlash(pathname: string): string {
    return pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
}

/**
 * Tells whether a navigation item matches the current page.
 *
 * The home item only matches "/" and the detail pages under its prefixes. Other items match their
 * own path and everything below it.
 *
 * @param pathname - Current pathname, the base path already removed
 * @param item - Navigation item to test
 * @returns True when the item should carry aria-current="page"
 */
export function isNavActive(pathname: string, item: NavItem): boolean {
    const path = trimSlash(pathname);
    const below = (base: string) => path === base || path.startsWith(`${base}/`);

    if (item.href === "/") return path === "/" || item.prefixes.some(below);

    return below(item.href) || item.prefixes.some(below);
}
