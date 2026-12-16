"use client";

import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useI18n } from "@/hooks/useI18n";
import { formatNumber } from "@/lib/format";
import type { MessageKey, Named } from "@/lib/i18n";

interface DocumentTitleProps {
    id?: MessageKey;
    pokemon?: Named;
}

/**
 * The title of the page in the language on screen, one per page.
 *
 * @param id - Key of the name of the page, the home page is named after the site alone
 * @param pokemon - Pokemon the page is about, in place of a key
 * @returns Nothing visible
 */
export function DocumentTitle({ id = "site.name", pokemon }: DocumentTitleProps) {
    const i18n = useI18n();
    const site = i18n.t("site.name");
    const page = pokemon ? `${i18n.name(pokemon)} ${formatNumber(pokemon.id)}` : i18n.t(id);

    useDocumentTitle(page === site ? site : `${page} | ${site}`);

    return null;
}
