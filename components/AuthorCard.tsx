"use client";

import { ExternalLink } from "lucide-react";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/useI18n";
import { AUTHOR, LOGO_SRC } from "@/lib/constants";

/**
 * Card signing the author in the legal notice dialog: logo, name, role and link to the site.
 *
 * The logo, the name and the role share one line, the link takes its own line below them. The logo
 * is decorative since the name is written next to it.
 *
 * @returns The signature of the author
 */
export function AuthorCard() {
    const i18n = useI18n();
    return (
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl border bg-muted p-3 max-[18rem]:grid-cols-1 max-[18rem]:justify-items-center max-[18rem]:text-center sm:grid-cols-[auto_minmax(0,1fr)_auto]">
            <Image
                src={LOGO_SRC}
                alt=""
                width={192}
                height={192}
                unoptimized
                draggable={false}
                className="size-12 shrink-0"
            />
            <div>
                <p className="font-heading text-lg leading-tight font-extrabold tracking-tight">
                    {i18n.t("author.title", { name: AUTHOR.name })}
                </p>
                <p className="text-sm text-muted-foreground">{i18n.t("author.role")}</p>
            </div>
            <Button
                asChild
                className="col-span-2 bg-foreground text-card hover:bg-foreground/90 active:bg-foreground/85 max-[18rem]:col-span-1 max-[18rem]:justify-self-stretch max-[18rem]:px-2 sm:col-span-1"
            >
                <a href={AUTHOR.url} target="_blank" rel="noopener">
                    {i18n.t("author.site")}
                    <span className="sr-only">{i18n.t("common.newTab")}</span>
                    <ExternalLink aria-hidden="true" />
                </a>
            </Button>
        </div>
    );
}
