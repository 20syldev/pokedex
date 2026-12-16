import { CircleHelp, PackageOpen, Sprout } from "lucide-react";
import type { Metadata } from "next";

import { DocumentTitle } from "@/components/DocumentTitle";
import { PageShell } from "@/components/PageShell";
import { BoosterHint } from "@/components/quiz/BoosterHint";
import { CoinsPanel } from "@/components/quiz/CoinsPanel";
import { GameCard } from "@/components/quiz/GameCard";
import { Text } from "@/components/Text";
import { BOOSTER_PRICE } from "@/lib/constants";
import { FRENCH } from "@/lib/i18n";
import { MEADOW_DAY_LIMIT } from "@/lib/meadow";

export const metadata: Metadata = {
    title: FRENCH.t("pages.games.title"),
    description: FRENCH.t("pages.games.description"),
};

/**
 * Games hub: the coin balance with the daily bonus, then the three games as large cards.
 */
export default function GamesPage() {
    return (
        <PageShell
            title={<Text id="pages.games.title" />}
            subtitle={<Text id="pages.games.subtitle" />}
        >
            <DocumentTitle id="pages.games.title" />
            <CoinsPanel />
            <ul className="enter-list game-surface grid gap-4 md:grid-cols-2 md:*:last:col-span-2 lg:grid-cols-3 lg:*:last:col-span-1">
                <GameCard
                    href="/quiz/"
                    title={<Text id="pages.quiz.title" />}
                    description={<Text id="games.quizText" />}
                    icon={CircleHelp}
                    cta={<Text id="games.quizCta" />}
                >
                    <span className="block font-semibold">
                        <Text id="games.quizNote" />
                    </span>
                </GameCard>
                <GameCard
                    href="/herbes/"
                    title={<Text id="pages.meadow.title" />}
                    description={<Text id="games.meadowText" />}
                    icon={Sprout}
                    cta={<Text id="games.meadowCta" />}
                >
                    <span className="block font-semibold">
                        <Text id="games.meadowNote" values={{ limit: MEADOW_DAY_LIMIT }} />
                    </span>
                </GameCard>
                <GameCard
                    href="/boosters/"
                    title={<Text id="pages.boosters.title" />}
                    description={<Text id="games.boostersText" values={{ price: BOOSTER_PRICE }} />}
                    icon={PackageOpen}
                    cta={<Text id="games.boostersCta" />}
                >
                    <BoosterHint />
                </GameCard>
            </ul>
        </PageShell>
    );
}
