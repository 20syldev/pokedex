"use client";

import { PrivacyLink } from "@/components/privacy/PrivacyLink";
import { useI18n } from "@/hooks/useI18n";

/**
 * What the server keeps about an account, the same information as on the PHP site, with a link to
 * the privacy page. Only usable within a Dialog, as the link closes it.
 *
 * @returns The titled note
 */
export function PrivacyNote() {
    const i18n = useI18n();
    return (
        <section
            aria-labelledby="account-privacy"
            className="grid gap-2 rounded-2xl border bg-muted p-3 text-sm text-muted-foreground"
        >
            <h3 id="account-privacy" className="text-sm font-bold text-foreground">
                {i18n.t("privacy.title")}
            </h3>
            <p>{i18n.t("privacy.kept")}</p>
            <p className="font-bold text-foreground">{i18n.t("privacy.noEmail")}</p>
            <p>{i18n.t("privacy.host")}</p>
            <PrivacyLink />
        </section>
    );
}
