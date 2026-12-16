import { CircleHelp, PackageOpen, Sprout } from "lucide-react";
import type { Metadata } from "next";

import { PageShell } from "@/components/PageShell";
import { BoosterHint } from "@/components/quiz/BoosterHint";
import { CoinsPanel } from "@/components/quiz/CoinsPanel";
import { GameCard } from "@/components/quiz/GameCard";
import { BOOSTER_PRICE } from "@/lib/constants";
import { MEADOW_DAY_LIMIT } from "@/lib/meadow";

export const metadata: Metadata = {
    title: "Jeux",
    description:
        "Gagnez des pièces au quiz et dans les hautes herbes, puis complétez votre collection avec les boosters.",
};

/**
 * Games hub: the coin balance with the daily bonus, then the three games as large cards.
 */
export default function GamesPage() {
    return (
        <PageShell title="Jeux" subtitle="Gagnez des pièces, ouvrez des boosters">
            <CoinsPanel />
            <ul className="enter-list game-surface grid gap-4 md:grid-cols-2 md:*:last:col-span-2 lg:grid-cols-3 lg:*:last:col-span-1">
                <GameCard
                    href="/quiz/"
                    title="Quiz Pokémon"
                    description="Silhouettes, types, évolutions, descriptions : classique, survie, contre-la-montre et défi du jour."
                    icon={CircleHelp}
                    cta="Jouer"
                >
                    <span className="block font-semibold">
                        Des pièces à chaque bonne réponse, jusqu’à ×3 au chronomètre.
                    </span>
                </GameCard>
                <GameCard
                    href="/herbes/"
                    title="Hautes herbes"
                    description="Parcourez une grande carte et fouillez ce qui bruisse pour ramasser des pièces."
                    icon={Sprout}
                    cta="Explorer"
                >
                    <span className="block font-semibold">
                        Jusqu’à {MEADOW_DAY_LIMIT} pièces par jour.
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
