"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

/**
 * Client wrapper around the next-themes provider so the server layout can mount it.
 *
 * @param props - Props forwarded as is to the next-themes provider
 * @returns The provider wrapping its children
 */
export function ThemeProvider(props: ComponentProps<typeof NextThemesProvider>) {
    return <NextThemesProvider {...props} />;
}
