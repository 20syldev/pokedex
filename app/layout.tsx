import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import { AccountHost } from "@/components/account/AccountHost";
import { CommandPalette } from "@/components/command/CommandPalette";
import { DexShell } from "@/components/DexShell";
import { LanguageProvider } from "@/components/LanguageProvider";
import { LegalNotice } from "@/components/LegalNotice";
import { MotionSync } from "@/components/MotionSync";
import { SiteHeader } from "@/components/SiteHeader";
import { SkipLink } from "@/components/SkipLink";
import { TabBar } from "@/components/TabBar";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AUTHOR, POKEMON_COUNT, SITE_NAME, SITE_URL } from "@/lib/constants";
import { formatCount } from "@/lib/format";
import { FRENCH } from "@/lib/i18n";
import { LANGUAGE_SCRIPT } from "@/lib/language";

import "./globals.css";

// Text face, a self-hosted variable font (SIL Open Font License, see fonts/outfit.OFL.txt)
const outfit = localFont({
    src: "./fonts/outfit.woff2",
    variable: "--font-outfit",
    weight: "100 900",
    display: "swap",
});

// Face of the titles and headings, same license (see fonts/bricolage.OFL.txt)
const bricolage = localFont({
    src: "./fonts/bricolage.woff2",
    variable: "--font-bricolage",
    weight: "200 800",
    display: "swap",
});

const description = FRENCH.t("site.description", { total: formatCount(POKEMON_COUNT) });

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: {
        default: SITE_NAME,
        template: `%s | ${SITE_NAME}`,
    },
    description,
    applicationName: SITE_NAME,
    authors: [{ name: AUTHOR.name, url: AUTHOR.url }],
    openGraph: {
        type: "website",
        locale: "fr_FR",
        siteName: SITE_NAME,
        title: SITE_NAME,
        description,
        url: SITE_URL,
    },
};

export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    themeColor: [
        { media: "(prefers-color-scheme: light)", color: "#dc0a2d" },
        { media: "(prefers-color-scheme: dark)", color: "#820517" },
    ],
};

/**
 * Root layout: document prerendered in French, the two fonts, language and theme providers, skip link, command palette, Dex shell with header, bottom tab bar, legal notice button and toast region.
 *
 * Zoom is never disabled and the viewport covers the notch so the safe-area utilities apply.
 * The script of the head reads the stored language before the first paint, see lib/language.ts.
 * suppressHydrationWarning is required on html because that script sets the lang attribute and
 * next-themes the theme class before hydration.
 *
 * @param children - The current page
 */
export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
    return (
        <html
            lang="fr"
            className={`${outfit.variable} ${bricolage.variable}`}
            suppressHydrationWarning
        >
            <head>
                <script dangerouslySetInnerHTML={{ __html: LANGUAGE_SCRIPT }} />
            </head>
            <body className="flex min-h-dvh flex-col font-sans antialiased">
                <LanguageProvider>
                    <ThemeProvider
                        attribute="class"
                        defaultTheme="system"
                        enableSystem
                        disableTransitionOnChange
                    >
                        <TooltipProvider>
                            <SkipLink />
                            <MotionSync />
                            <AccountHost />
                            <CommandPalette />
                            <DexShell header={<SiteHeader />}>{children}</DexShell>
                            <TabBar placement="bottom" />
                            <LegalNotice />
                            <Toaster position="top-center" closeButton duration={8000} />
                        </TooltipProvider>
                    </ThemeProvider>
                </LanguageProvider>
            </body>
        </html>
    );
}
