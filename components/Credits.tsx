"use client";

import { PrivacyNote } from "@/components/account/PrivacyNote";
import { useI18n } from "@/hooks/useI18n";
import { API_URL } from "@/lib/api";

/**
 * Mandatory credits, trademark notice and what the site keeps, the body of the legal notice dialog.
 *
 * The account privacy note only shows when the build has accounts, otherwise there is nothing to
 * keep on a server.
 *
 * @returns Three titled blocks: credits, trademark and data
 */
export function Credits() {
    const i18n = useI18n();
    return (
        <div className="grid gap-4 text-sm leading-relaxed">
            <section aria-labelledby="legal-credits" className="grid gap-1">
                <h3 id="legal-credits" className="text-base font-bold text-primary-text">
                    {i18n.t("legal.credits")}
                </h3>
                <p>
                    {i18n.rich("legal.design", {
                        design: (
                            <a
                                href="https://www.figma.com/community/file/979132880663340794"
                                className="link-fill font-semibold underline underline-offset-4 active:opacity-70"
                            >
                                {i18n.t("legal.designLink")}
                            </a>
                        ),
                        data: (
                            <a
                                href="https://pokeapi.co/"
                                className="link-fill font-semibold underline underline-offset-4 active:opacity-70"
                            >
                                PokéAPI
                            </a>
                        ),
                    })}
                </p>
            </section>
            <section aria-labelledby="legal-trademark" className="grid gap-1">
                <h3 id="legal-trademark" className="text-base font-bold text-primary-text">
                    {i18n.t("legal.notice")}
                </h3>
                <p>{i18n.t("legal.trademark")}</p>
            </section>
            <section aria-labelledby="legal-data" className="grid gap-2">
                <h3 id="legal-data" className="text-base font-bold text-primary-text">
                    {i18n.t("legal.data")}
                </h3>
                <p>{i18n.t("legal.dataText")}</p>
                {API_URL ? <PrivacyNote /> : null}
            </section>
        </div>
    );
}
