import { CircleHelp, PackageOpen } from "lucide-react";
import type { Metadata } from "next";

import { PageShell } from "@/components/PageShell";
import { BoosterHint } from "@/components/quiz/BoosterHint";
import { CoinsPanel } from "@/components/quiz/CoinsPanel";
import { GameCard } from "@/components/quiz/GameCard";
import { BOOSTER_PRICE } from "@/lib/constants";

export const metadata: Metadata = {
    title: "Jeux",
    description:
        "Deux jeux pour gagner des pièces et compléter votre collection : le quiz des silhouettes et les boosters.",
};

/**
 * Games hub: the coin balance with the daily bonus, then the two games as large cards.
 */
export default function GamesPage() {
    return (
        <PageShell title="Jeux" subtitle="Gagnez des pièces, ouvrez des boosters">
            <CoinsPanel />
            <ul className="enter-list grid gap-4 md:grid-cols-2">
                <GameCard
                    href="/quiz/"
                    title="Qui est ce Pokémon ?"
                    description="Reconnaissez dix Pokémon à leur silhouette. Trois niveaux de difficulté, chronomètre facultatif."
                    icon={CircleHelp}
                    cta="Jouer"
                >
                    <span className="block font-semibold">
                        1 pièce par bonne réponse, 5 de bonus pour un sans-faute.
                    </span>
                </GameCard>
                <GameCard
                    href="/boosters/"
                    title="Boosters"
                    description={`Dépensez vos pièces (${BOOSTER_PRICE} par paquet) pour découvrir des Pokémon et les capturer dans votre collection.`}
                    icon={PackageOpen}
                    cta="Ouvrir des boosters"
                >
                    <BoosterHint />
                </GameCard>
            </ul>
        </PageShell>
    );
}
