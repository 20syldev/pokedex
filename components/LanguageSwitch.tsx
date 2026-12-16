"use client";

import { useI18n } from "@/hooks/useI18n";
import { type Language, LANGUAGES } from "@/lib/i18n";
import { chooseLanguage } from "@/lib/language";
import { cn } from "@/lib/utils";

interface LanguageSwitchProps {
    className?: string;
}

// Short label and own name of each language, the same in every dictionary by nature
const NAMES: Record<Language, { short: string; long: string }> = {
    fr: { short: "FR", long: "Français" },
    en: { short: "EN", long: "English" },
};

/**
 * Two keys on the red shell that pick the language of the site, the chosen one pressed.
 *
 * Each key is named in its own language. Their width is fixed, so choosing one moves nothing.
 *
 * @param className - Extra classes of the group
 */
export function LanguageSwitch({ className }: LanguageSwitchProps) {
    const { lang, t } = useI18n();

    return (
        <div
            role="group"
            aria-label={t("language.label")}
            className={cn(
                "flex shrink-0 gap-0.5 rounded-full bg-black/25 p-0.5 forced-colors:border forced-colors:border-[ButtonText]",
                className,
            )}
        >
            {LANGUAGES.map((option) => (
                <button
                    key={option}
                    type="button"
                    lang={option}
                    aria-label={NAMES[option].long}
                    aria-pressed={lang === option}
                    onClick={() => chooseLanguage(option)}
                    className="press inline-flex min-h-7 min-w-10 cursor-pointer select-none items-center justify-center rounded-full px-2 text-xs font-bold text-shell-foreground transition-[background-color,color,scale] hover:bg-white/15 active:bg-white/25 aria-pressed:bg-white aria-pressed:text-ink aria-pressed:shadow-key aria-pressed:active:bg-white/90 forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText] forced-colors:aria-pressed:forced-color-adjust-none"
                >
                    {NAMES[option].short}
                </button>
            ))}
        </div>
    );
}

/**
 * Single key of compact headers, showing and named after the language it switches to.
 *
 * It is round at the normal text size and widens with its two letters when the text is larger.
 *
 * @param className - Extra classes of the key
 * @returns The button
 */
export function LanguageKey({ className }: LanguageSwitchProps) {
    const { lang } = useI18n();
    const other = LANGUAGES.find((option) => option !== lang) ?? lang;

    return (
        <button
            type="button"
            data-language-key=""
            lang={other}
            aria-label={NAMES[other].long}
            onClick={() => chooseLanguage(other)}
            className={cn(
                "press grid h-[44px] min-w-[44px] px-[6px] max-[22.5rem]:h-[40px] max-[22.5rem]:min-w-[40px] shrink-0 cursor-pointer select-none place-items-center rounded-full border-2 border-white/60 bg-black/20 text-sm font-bold text-shell-foreground transition-[background-color,border-color,scale] hover:border-white hover:bg-black/30 active:border-white active:bg-black/45",
                className,
            )}
        >
            {NAMES[other].short}
        </button>
    );
}
