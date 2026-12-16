"use client";

import type { ReactNode } from "react";

import { useI18n } from "@/hooks/useI18n";
import { AUTHOR } from "@/lib/constants";
import type { MessageKey } from "@/lib/i18n";

interface CardProps {
    section: (typeof SECTIONS)[number];
    children: ReactNode;
}

interface ListProps {
    items: readonly MessageKey[];
}

// Day the texts last changed, to move with any edit of the policy.* keys
const UPDATED = "2026-12-17";

// Page of the French data protection authority where a complaint is filed
const CNIL_URL = "https://www.cnil.fr/fr/plaintes";

// Sections in reading order: the anchor in the address and the branch of the dictionaries
const SECTIONS = [
    { anchor: "responsable", id: "controller" },
    { anchor: "donnees", id: "data" },
    { anchor: "stockage", id: "storage" },
    { anchor: "finalites", id: "purposes" },
    { anchor: "durees", id: "retention" },
    { anchor: "destinataires", id: "recipients" },
    { anchor: "droits", id: "rights" },
    { anchor: "contact", id: "contact" },
] as const;

// Look of the bulleted lists
const BULLETS = "grid list-disc gap-1.5 pl-5 marker:text-primary-text";

// Look of the links inside the sentences
const LINK = "link-fill font-semibold underline underline-offset-4 active:opacity-70";

// Card of a block of text, the same shell as the sections of the other pages
const CARD = "grid gap-3 rounded-3xl border bg-card p-4 shadow-card max-[18rem]:p-3 sm:p-5";

/**
 * One titled section of the policy, the target of an entry of the table of contents.
 *
 * @param section - Anchor and dictionary branch of the section
 * @param children - Paragraphs and lists of the section
 * @returns The card with its h2
 */
function Card({ section, children }: CardProps) {
    const i18n = useI18n();
    const titleId = `${section.anchor}-titre`;

    return (
        <section id={section.anchor} aria-labelledby={titleId} className={CARD}>
            <h2 id={titleId} className="text-xl font-bold max-[18rem]:text-base">
                {i18n.t(`policy.${section.id}.title`)}
            </h2>
            {children}
        </section>
    );
}

/**
 * Bulleted list of sentences.
 *
 * @param items - Keys of the sentences, in order
 * @returns The list
 */
function List({ items }: ListProps) {
    const i18n = useI18n();

    return (
        <ul className={BULLETS}>
            {items.map((key) => (
                <li key={key}>{i18n.t(key)}</li>
            ))}
        </ul>
    );
}

/**
 * Text of the privacy page with its table of contents, beside the text from 1024 px and above it
 * on smaller screens.
 *
 * The text describes dex.sylvain.sh: its browser storage, the calls to the accounts server, the
 * hosts it contacts and how long each thing is kept. A change to any of these has to be written in
 * the policy.* keys of both dictionaries, with the day in UPDATED and policy.date.
 *
 * @returns The table of contents and the sections
 */
export function Policy() {
    const i18n = useI18n();
    const [controller, data, storage, purposes, retention, recipients, rights, contact] = SECTIONS;
    const contactLink = (
        <a href={AUTHOR.contact} className={LINK}>
            {i18n.t("policy.controller.contact")}
        </a>
    );
    const cookie = <code className="font-mono text-[0.9em] font-semibold">PHPSESSID</code>;

    return (
        <div className="grid gap-4 lg:grid-cols-[15.5rem_minmax(0,34rem)] lg:items-start lg:gap-5">
            <nav
                aria-labelledby="policy-toc"
                className={`${CARD} gap-1 lg:sticky lg:top-4 lg:px-3 lg:py-4 lg:short:static`}
            >
                <h2 id="policy-toc" className="px-3 text-base font-bold text-primary-text">
                    {i18n.t("policy.toc")}
                </h2>
                <ul className="grid">
                    {SECTIONS.map(({ anchor, id }) => (
                        <li key={anchor}>
                            <a
                                href={`#${anchor}`}
                                className="press flex min-h-11 items-center rounded-xl px-3 py-1 text-sm leading-snug font-semibold hover:bg-secondary active:bg-secondary-press max-[18rem]:px-2"
                            >
                                {i18n.t(`policy.${id}.title`)}
                            </a>
                        </li>
                    ))}
                </ul>
            </nav>
            <div className="grid min-w-0 gap-4 leading-relaxed [overflow-wrap:anywhere]">
                <div className={CARD}>
                    <p>{i18n.t("policy.intro")}</p>
                    <p className="text-sm font-medium text-muted-foreground">
                        {i18n.rich("policy.updated", {
                            date: <time dateTime={UPDATED}>{i18n.t("policy.date")}</time>,
                        })}
                    </p>
                </div>
                <Card section={controller}>
                    <p>{i18n.rich("policy.controller.text", { contact: contactLink })}</p>
                </Card>
                <Card section={data}>
                    <p>{i18n.t("policy.data.anonymous")}</p>
                    <p>{i18n.t("policy.data.logs")}</p>
                    <p>{i18n.t("policy.data.account")}</p>
                    <List
                        items={[
                            "policy.data.username",
                            "policy.data.hash",
                            "policy.data.teams",
                            "policy.data.game",
                        ]}
                    />
                    <p>{i18n.t("policy.data.sync")}</p>
                    <p>{i18n.t("policy.data.attempts")}</p>
                </Card>
                <Card section={storage}>
                    <p>{i18n.t("policy.storage.intro")}</p>
                    <List
                        items={[
                            "policy.storage.game",
                            "policy.storage.choices",
                            "policy.storage.member",
                        ]}
                    />
                    <p>{i18n.t("policy.storage.logout")}</p>
                    <p>{i18n.t("policy.storage.expiry")}</p>
                    <p>{i18n.rich("policy.storage.cookie", { cookie })}</p>
                    <p>{i18n.t("policy.storage.consent")}</p>
                </Card>
                <Card section={purposes}>
                    <List items={["policy.purposes.service", "policy.purposes.security"]} />
                </Card>
                <Card section={retention}>
                    <List
                        items={[
                            "policy.retention.browser",
                            "policy.retention.account",
                            "policy.retention.login",
                            "policy.retention.attempts",
                            "policy.retention.logs",
                            "policy.retention.nightly",
                            "policy.retention.backups",
                            "policy.retention.copies",
                        ]}
                    />
                </Card>
                <Card section={recipients}>
                    <p>{i18n.t("policy.recipients.host")}</p>
                    <ul className={BULLETS}>
                        <li>
                            {i18n.rich("policy.recipients.github", {
                                name: <strong>GitHub, Inc.</strong>,
                                logs: (
                                    <a
                                        href={i18n.t("policy.recipients.githubUrl")}
                                        className={LINK}
                                    >
                                        {i18n.t("policy.recipients.githubLogs")}
                                    </a>
                                ),
                            })}
                        </li>
                        <li>
                            {i18n.rich("policy.recipients.cloudflare", {
                                name: <strong>Cloudflare, Inc.</strong>,
                            })}
                        </li>
                        <li>{i18n.t("policy.recipients.backups")}</li>
                    </ul>
                    <p>{i18n.t("policy.recipients.transfer")}</p>
                    <p>{i18n.t("policy.recipients.admin")}</p>
                </Card>
                <Card section={rights}>
                    <p>{i18n.t("policy.rights.list")}</p>
                    <List
                        items={[
                            "policy.rights.account",
                            "policy.rights.team",
                            "policy.rights.collection",
                            "policy.rights.password",
                        ]}
                    />
                    <p>{i18n.rich("policy.rights.ask", { contact: contactLink })}</p>
                    <p>
                        {i18n.rich("policy.rights.cnil", {
                            cnil: (
                                <a href={CNIL_URL} className={LINK}>
                                    CNIL
                                </a>
                            ),
                        })}
                    </p>
                </Card>
                <Card section={contact}>
                    <p>
                        {i18n.rich("policy.contact.text", {
                            write: (
                                <a href={AUTHOR.contact} className={LINK}>
                                    {i18n.t("policy.contact.write")}
                                </a>
                            ),
                        })}
                    </p>
                </Card>
            </div>
        </div>
    );
}
