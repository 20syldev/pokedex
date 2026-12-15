import evolutionsData from "@/data/evolutions.json";
import type { EvolutionChain, EvolutionNode } from "@/types/pokemon";

import { getById } from "./pokemon";

// Every evolution chain of the dataset, loaded on demand by importing this module
const CHAINS = evolutionsData as unknown as readonly EvolutionChain[];

// Chain index by chain id, built on first use
let chainIndex: Map<number, EvolutionChain> | undefined;

/**
 * Finds the evolution chain a Pokemon belongs to.
 *
 * @param pokemonId - National dex number
 * @returns The whole chain, or undefined for an unknown Pokemon
 */
export function getChainOf(pokemonId: number): EvolutionChain | undefined {
    const pokemon = getById(pokemonId);

    if (!pokemon) return undefined;

    chainIndex ??= new Map(CHAINS.map((chain) => [chain.id, chain]));

    return chainIndex.get(pokemon.evolution.chain);
}

/**
 * Flattens an evolution tree depth first.
 *
 * @param node - Root of the tree
 * @returns The ids of every Pokemon of the tree, the root first
 */
export function chainIds(node: EvolutionNode): number[] {
    return [node.id, ...node.children.flatMap(chainIds)];
}
