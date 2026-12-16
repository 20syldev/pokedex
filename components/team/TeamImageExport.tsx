"use client";

import { useEffect, useRef } from "react";

import { downloadDataUrl, renderCardImage } from "@/components/team/image";
import { TeamCard } from "@/components/team/TeamCard";
import { useI18n } from "@/hooks/useI18n";
import type { TeamMember } from "@/lib/coverage";

interface TeamImageExportProps {
    members: readonly TeamMember[];
    onDone: () => void;
    onError: () => void;
}

/**
 * Mounts the team card off-screen, captures it as a PNG, downloads it and reports back.
 *
 * Mount it only while an export runs. The card sits far to the left of the viewport, inert and
 * hidden from assistive technology, and the capture targets the card itself so the offset does not
 * leak into the picture. A stale run (unmounted before it finished) is ignored.
 *
 * @param members - Team members to draw
 * @param onDone - Called after the download started
 * @param onError - Called when the capture failed, so the page can announce it
 */
export function TeamImageExport({ members, onDone, onError }: TeamImageExportProps) {
    const cardRef = useRef<HTMLDivElement>(null);
    const i18n = useI18n();

    useEffect(() => {
        let cancelled = false;

        const run = async () => {
            if (!cardRef.current) return;

            try {
                const dataUrl = await renderCardImage(cardRef.current);

                if (cancelled) return;

                downloadDataUrl(dataUrl, i18n.t("team.imageFile"));
                onDone();
            } catch {
                if (!cancelled) onError();
            }
        };

        run();

        return () => {
            cancelled = true;
        };
    }, [onDone, onError, i18n]);

    return (
        <div aria-hidden="true" inert className="pointer-events-none fixed top-0 -left-[300vw]">
            <TeamCard ref={cardRef} members={members} />
        </div>
    );
}
