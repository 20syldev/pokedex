import { EvolutionTree, type Stage } from "@/components/detail/EvolutionTree";
import { getChainOf } from "@/lib/evolution";
import { getById } from "@/lib/pokemon";
import type { EvolutionNode } from "@/types/pokemon";

interface EvolutionsProps {
    pokemonId: number;
}

/**
 * Keeps what the evolution tree shows of a node: its number, name, trigger and next stages.
 *
 * @param node - Node of the dataset
 * @returns The stage, its name empty for a number outside the dataset
 */
function toStage(node: EvolutionNode): Stage {
    return {
        id: node.id,
        name: getById(node.id)?.name ?? "",
        trigger: node.trigger,
        children: node.children.filter((child) => getById(child.id)).map(toStage),
    };
}

/**
 * Evolution chain of a Pokemon as nested lists, each stage a link to its own page.
 *
 * The chain data is resolved here at build time, so the client receives only the names and triggers
 * of one family and never loads the dataset.
 *
 * @param pokemonId - National dex number of the page being shown
 */
export function Evolutions({ pokemonId }: EvolutionsProps) {
    const chain = getChainOf(pokemonId);
    const self = { id: pokemonId, name: "", children: [] };

    return <EvolutionTree root={chain ? toStage(chain.chain) : self} currentId={pokemonId} />;
}
