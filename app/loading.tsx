import { PageShell } from "@/components/PageShell";
import { Pokeball } from "@/components/Pokeball";

/**
 * Loading state shown while a route segment is pending, announced to assistive technology.
 */
export default function Loading() {
    return (
        <PageShell title="Chargement" subtitle="Un instant">
            <div
                role="status"
                className="grid justify-items-center gap-3 py-10 text-muted-foreground"
            >
                <Pokeball className="size-16 motion-safe:animate-pulse" />
                <p className="font-semibold">Chargement en cours…</p>
            </div>
        </PageShell>
    );
}
