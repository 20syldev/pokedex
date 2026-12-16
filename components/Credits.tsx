/**
 * Mandatory credits and trademark notice, rendered in the footer of every page.
 */
export function Credits() {
    return (
        <section aria-labelledby="credits-title" className="grid gap-2 text-sm leading-relaxed">
            <h2 id="credits-title" className="text-base font-bold text-primary-text">
                Crédits et mentions
            </h2>
            <p className="text-muted-foreground">
                Design adapté du{" "}
                <a
                    href="https://www.figma.com/community/file/979132880663340794"
                    className="font-semibold text-foreground underline underline-offset-4 hover:text-primary-text active:opacity-70"
                >
                    Pokédex de Ricardo Schiniegoski
                </a>{" "}
                (CC BY 4.0). Données et illustrations&nbsp;:{" "}
                <a
                    href="https://pokeapi.co/"
                    className="font-semibold text-foreground underline underline-offset-4 hover:text-primary-text active:opacity-70"
                >
                    PokéAPI
                </a>
                .
            </p>
            <p className="text-muted-foreground">
                Pokémon est une marque de Nintendo, Game Freak et The Pokémon Company. Ce projet est
                réalisé à des fins d’apprentissage uniquement.
            </p>
        </section>
    );
}
