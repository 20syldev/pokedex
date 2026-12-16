# Pokédex de poche, vitrine web

Vitrine statique du Pokédex de poche, déployée sur GitHub Pages : <https://dex.sylvain.sh/>.
Direction visuelle « Dex signé » : coque rouge de Pokédex, papier crème, Poppins, carte de dresseur
signée par l’auteur. Pensée d’abord pour le pouce (mobile), vérifiée WCAG 2.2 AA.

## Stack

- Next.js (App Router, export statique), React 19, TypeScript strict
- Tailwind CSS v4 (`@tailwindcss/postcss`), tous les jetons dans `app/globals.css`
- shadcn/ui (style `new-york`, Radix via `radix-ui`), Lucide React, Sonner
- next-themes (clair, sombre, système), Poppins via `next/font/google` (auto-hébergée au build)
- Vitest pour la logique pure, ESLint 9 (config plate) et Prettier

## Scripts

| Script             | Rôle                                                                    |
| ------------------ | ----------------------------------------------------------------------- |
| `npm run dev`      | Serveur de développement sur `127.0.0.1:2751`                           |
| `npm run build`    | Export statique dans `out/`                                             |
| `npm start`        | Sert `out/` sur le port 2752 (build sans base path uniquement)          |
| `npm run check`    | `tsc --noEmit`, ESLint et Prettier                                      |
| `npm run format`   | Prettier puis ESLint `--fix`                                            |
| `npm test`         | Tests Vitest (dossiers `__tests__/`)                                    |
| `npm run contrast` | Vérifie tous les couples de couleurs de `globals.css` (clair et sombre) |

Variables d’environnement :

- `NEXT_PUBLIC_BASE_PATH` : préfixe du site, vide par défaut (à renseigner si le site est servi sous un sous-dossier)
- `NEXT_DIST_DIR` : dossier de sortie de Next (`.next` par défaut), utile pour lancer plusieurs
  serveurs de développement en parallèle (`NEXT_DIST_DIR=.next-core npm run dev`)

## Structure

```
app/            layout, pages, globals.css (seul fichier CSS), icon.svg (favicon)
components/     composants communs (DexShell, SiteHeader, TabBar, PokemonCard...)
components/ui/  composants shadcn, adaptés au tactile (cibles de 44 px, focus visible)
components/<x>/ composants d’une fonctionnalité : list, detail, team, compare, quiz,
                collection, boosters, command
hooks/          état persistant (useTeam, useCollection, useSettings...) et utilitaires React
lib/            logique pure (types, recherche, équipe, quiz, boosters...), tests dans lib/__tests__
data/           jeu de données des 1 025 Pokémon, généré par scripts/pokemon.ts
types/          types du jeu de données
scripts/        scripts Node en TypeScript (pokemon.ts, contrast.ts)
```

## Pages

| Route           | Contenu                                                               |
| --------------- | --------------------------------------------------------------------- |
| `/`             | Liste des 1 025 Pokémon : recherche, filtres, tri, grille virtualisée |
| `/pokemon/[id]` | Fiche : statistiques, faiblesses, évolutions, ajout à l’équipe        |
| `/equipe`       | Équipe de six, analyse, suggestions, partage et image                 |
| `/comparer`     | Comparaison de deux ou trois Pokémon                                  |
| `/jeux`         | Pièces du jour, accès au quiz et aux boosters                         |
| `/quiz`         | Qui est ce Pokémon ? en dix manches                                   |
| `/boosters`     | Ouverture de paquets de cinq cartes                                   |
| `/collection`   | Suivi des Pokémon vus et capturés, sauvegarde en JSON                 |

Les fichiers de composants sont en PascalCase, ceux de `lib/`, `hooks/` et `data/` en camelCase.
L’état du joueur (équipe, collection, pièces, réglages) reste dans le `localStorage` du navigateur.

## Jetons de design et accessibilité

- Rôles sémantiques (`background`, `primary`, `muted`, `ring`...) en clair et en sombre, plus les 18
  couleurs de type : `--color-type-<nom>` avec son texte `--color-on-type-<nom>` (contraste AA).
- Un élément porteur de `data-type="fire"` expose `bg-type`, `text-on-type` et `text-type-text`.
- Utilitaires de `globals.css` : `dex-shell`, `dex-screen`, `dex-tint`, `dex-hero`, `touch-target`,
  `hit-area`, `pt-safe`, `pb-safe`, `px-safe`, `pb-dock`, `focus-inverse`, `focus-on-type`.
- `npm run contrast` doit rester vert : texte à 4,5:1, composants d’interface et focus à 3:1.
- Barres d’action collées en bas : `--dock-height` (défini dans `globals.css`, nul à partir de `lg`)
  alimente le `scroll-padding` et `pb-dock`, pour que le focus ne passe jamais dessous.
- Pas d’animation infinie (WCAG 2.2.2) et `prefers-reduced-motion` respecté globalement.

## Déploiement

Le workflow `.github/workflows/pages.yml` construit `web/`
puis publie `web/out` sur GitHub Pages, sous le domaine `dex.sylvain.sh`, à chaque push sur `master` (ou à la main).

## Crédits

Design adapté du Pokédex de Ricardo Schiniegoski (CC BY 4.0). Données et illustrations : PokéAPI.
Pokémon est une marque de Nintendo, Game Freak et The Pokémon Company. Ce projet est réalisé à des
fins d’apprentissage uniquement. Conception, design et intégration : Sylvain L.
([sylvain.sh](https://sylvain.sh)).
