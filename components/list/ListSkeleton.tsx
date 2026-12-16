"use client";

import { useI18n } from "@/hooks/useI18n";

/**
 * Placeholder shown while the list loads: a search bar shape and a grid of pulsing cards.
 *
 * It is exposed once as a polite status so assistive technology knows the list is coming, the
 * shapes themselves are hidden. The pulse is a finite-free CSS animation that the reduced motion
 * rule of globals.css switches off.
 */
export function ListSkeleton() {
    const i18n = useI18n();
    return (
        <div className="grid gap-3" role="status">
            <span className="sr-only">{i18n.t("list.loadingDex")}</span>
            <div aria-hidden="true" className="grid gap-3">
                <div className="flex gap-2">
                    <div className="h-12 flex-1 rounded-full border bg-card" />
                    <div className="size-12 rounded-full border bg-card" />
                </div>
                <div className="grid grid-cols-2 gap-2.5 min-[380px]:grid-cols-3 md:grid-cols-4 md:gap-3 lg:grid-cols-5 xl:grid-cols-6 min-[110rem]:grid-cols-8 min-[150rem]:grid-cols-10">
                    {Array.from({ length: 12 }, (_, index) => (
                        <div
                            key={index}
                            className="min-h-38 rounded-2xl border bg-secondary motion-safe:animate-pulse"
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}
