import { Info } from "lucide-react";

import { RarityBadge } from "@/components/boosters/RarityBadge";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    type BoosterPool,
    type BoosterState,
    chanceOfAtLeast,
    formatPercent,
    HOLO_ODDS,
    PACK_SIZE,
    PITY_LIMIT,
    rarityShares,
} from "@/lib/boosters";
import { BOOSTER_PRICE, DAILY_COINS } from "@/lib/constants";
import { formatCount } from "@/lib/format";

interface DropRatesProps {
    pool: BoosterPool;
    state: BoosterState;
    total: number;
}

/**
 * "Taux de drop" button and its dialog: every probability of the booster, written out plainly.
 *
 * The figures come from the same constants and the same exact formula the drawing code is tested
 * against, so the table cannot drift from the real odds. It also says what the guarantees are, that
 * the holographic variant changes nothing but the look, and that coins are virtual. Radix handles
 * the focus trap, Escape and the return of focus to the button.
 *
 * @param pool - Entries grouped by rarity, to count the Pokemon of each tier
 * @param state - Pity counter, to show where the player stands
 * @param total - Number of Pokemon in the pool
 */
export function DropRates({ pool, state, total }: DropRatesProps) {
    const shares = rarityShares(pool);

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button variant="outline" className="scroll-mb-32">
                    <Info aria-hidden="true" />
                    Taux de drop
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-[calc(100%-1.5rem)] gap-5 p-5 sm:max-w-xl">
                <DialogHeader className="pr-10">
                    <DialogTitle className="text-xl leading-tight">Taux de drop</DialogTitle>
                    <DialogDescription>
                        Toutes les probabilités d’un booster, sans rien de caché. Les pièces sont
                        virtuelles : il n’y a aucun achat avec de l’argent réel.
                    </DialogDescription>
                </DialogHeader>
                <table className="w-full border-collapse text-sm">
                    <caption className="pb-2 text-left font-semibold">
                        Chance de chaque carte d’un booster
                    </caption>
                    <thead>
                        <tr className="border-b-2 text-left text-xs text-muted-foreground">
                            <th scope="col" className="py-2 pr-2 font-semibold">
                                Rareté
                            </th>
                            <th scope="col" className="px-2 py-2 text-right font-semibold">
                                Chance
                            </th>
                            <th scope="col" className="py-2 pl-2 text-right font-semibold">
                                Pokémon
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {shares.map((share) => (
                            <tr
                                key={share.rarity}
                                className="border-b transition-colors hover:bg-muted"
                            >
                                <th scope="row" className="py-2 pr-2 text-left font-normal">
                                    <RarityBadge rarity={share.rarity} />
                                </th>
                                <td className="px-2 py-2 text-right font-bold tabular-nums">
                                    {formatPercent(share.chance)}
                                </td>
                                <td className="py-2 pl-2 text-right tabular-nums">
                                    {formatCount(share.count)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <ul className="grid list-disc gap-2 pl-5 text-sm marker:text-muted-foreground">
                    <li>
                        Un booster contient {PACK_SIZE} Pokémon différents, tirés parmi les{" "}
                        {formatCount(total)}. La rareté d’un Pokémon vient de ses statistiques, de
                        son statut de légendaire ou de fabuleux et de son stade d’évolution.
                    </li>
                    <li>Chaque booster contient au moins une carte peu commune ou mieux.</li>
                    <li>
                        Chance d’obtenir au moins une carte rare ou mieux dans un booster :{" "}
                        <strong>{formatPercent(chanceOfAtLeast("rare"))}</strong>. Au moins une
                        carte ultra rare :{" "}
                        <strong>{formatPercent(chanceOfAtLeast("ultra"))}</strong>.
                    </li>
                    <li>
                        Garantie de chance : après {PITY_LIMIT - 1} boosters de suite sans carte
                        rare, le suivant en contient une. Votre compteur :{" "}
                        <strong>
                            {Math.min(state.sinceRare, PITY_LIMIT - 1)} sur {PITY_LIMIT - 1}
                        </strong>
                        .
                    </li>
                    <li>
                        Version holographique : 1 carte sur {HOLO_ODDS}, quelle que soit sa rareté.
                        C’est un effet de brillance, sans autre avantage.
                    </li>
                    <li>
                        Les cartes sont ajoutées à votre collection dès l’ouverture. Un doublon
                        augmente le nombre d’exemplaires.
                    </li>
                    <li>
                        Un booster coûte {formatCount(BOOSTER_PRICE)} pièces, la récompense du jour
                        en offre {formatCount(DAILY_COINS)}.
                    </li>
                </ul>
            </DialogContent>
        </Dialog>
    );
}
