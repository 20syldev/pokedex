# Pokédex de poche, vitrine web

Vitrine statique du Pokédex de poche, déployée sur GitHub Pages : <https://dex.sylvain.sh/>.
L'application PHP, back-end des comptes (`/dex-api/`), est sur la branche [`master`](https://github.com/20syldev/pokedex/tree/master).
Direction visuelle « Dex signé » : coque rouge de Pokédex, papier crème, Bricolage Grotesque pour les
titres et Outfit pour le texte, carte d'auteur signée par l’auteur. Pensée d’abord pour le pouce (mobile), vérifiée WCAG 2.2 AA.

## Stack

- Next.js (App Router, export statique), React 19, TypeScript strict
- Tailwind CSS v4 (`@tailwindcss/postcss`), tous les jetons dans [`app/globals.css`](app/globals.css)
- shadcn/ui (style `new-york`, Radix via `radix-ui`), Lucide React, Sonner
- next-themes (clair, sombre, système), polices variables auto-hébergées via `next/font/local`
  ([`app/fonts/`](app/fonts/), licence SIL Open Font License à côté de chaque fichier)
- Vitest pour la logique pure, ESLint 9 (config plate) et Prettier

## Scripts

| Script             | Rôle                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------ |
| `npm run dev`      | Serveur de développement sur `127.0.0.1:2751`                                              |
| `npm run build`    | Export statique dans `out/`                                                                |
| `npm start`        | Sert `out/` sur le port 2752 (build sans base path uniquement)                             |
| `npm run check`    | `tsc --noEmit`, ESLint et Prettier                                                         |
| `npm run format`   | Prettier puis ESLint `--fix`                                                               |
| `npm test`         | Tests Vitest (dossiers `__tests__/`)                                                       |
| `npm run contrast` | Vérifie tous les couples de couleurs de [`globals.css`](app/globals.css) (clair et sombre) |

Variables d’environnement :

- `NEXT_PUBLIC_BASE_PATH` : préfixe du site, vide par défaut (à renseigner si le site est servi sous un sous-dossier)
- `NEXT_DIST_DIR` : dossier de sortie de Next (`.next` par défaut), utile pour lancer plusieurs
  serveurs de développement en parallèle (`NEXT_DIST_DIR=.next-core npm run dev`)
- `NEXT_PUBLIC_API_URL` : adresse de l’application PHP qui sert les comptes (`/dex-api/`), sans barre
  finale. Vide par défaut : aucun compte n’apparaît et le site fonctionne entièrement dans le navigateur

## Structure

```
app/            layout, pages, globals.css (seul fichier CSS), icon.svg (favicon)
components/     composants communs (DexShell, SiteHeader, TabBar, PokemonCard...)
components/ui/  composants shadcn, adaptés au tactile (cibles de 44 px, focus visible)
components/<x>/ composants d’une fonctionnalité : list, detail, team, compare, quiz,
                collection, boosters, meadow (hautes herbes), command, account
hooks/          état persistant (useTeam, useCollection, useSettings...) et utilitaires React
lib/            logique pure (types, recherche, équipe, quiz, boosters...), tests dans lib/__tests__
data/           jeu de données des 1 025 Pokémon, généré par scripts/pokemon.ts
types/          types du jeu de données
scripts/        scripts Node en TypeScript (pokemon.ts, contrast.ts)
```

## Pages

| Route              | Contenu                                                               |
| ------------------ | --------------------------------------------------------------------- |
| `/`                | Liste des 1 025 Pokémon : recherche, filtres, tri, grille virtualisée |
| `/pokemon/[id]`    | Fiche : statistiques, faiblesses, évolutions, ajout à l’équipe        |
| `/equipe`          | Équipe de six, analyse, suggestions, partage et image                 |
| `/comparer`        | Comparaison de deux ou trois Pokémon                                  |
| `/jeux`            | Pièces du jour, accès au quiz, aux hautes herbes et aux boosters      |
| `/quiz`            | Quiz en quatre modes, dont un défi du jour                            |
| `/herbes`          | Grande carte à fouiller pour des pièces, 400 par jour au plus         |
| `/boosters`        | Ouverture de paquets de cinq cartes                                   |
| `/collection`      | Suivi des Pokémon vus et capturés, sauvegarde en JSON                 |
| `/confidentialite` | Ce que le site garde et pour combien de temps, avec un sommaire       |

Les fichiers de composants sont en PascalCase, ceux de [`lib/`](lib/), [`hooks/`](hooks/) et [`data/`](data/) en camelCase.
Sans compte, l’état du joueur (équipe, collection, pièces, réglages) reste dans le `localStorage` du
navigateur.

## Comptes

Avec `NEXT_PUBLIC_API_URL`, l’en-tête propose de se connecter avec le même compte que sur le Pokédex
en PHP. Le serveur garde alors la collection, les pièces, le bonus du jour, les boosters, les records
du quiz et les équipes enregistrées. L’équipe en cours, les réglages et les herbes qui bruissent
restent sur l’appareil.

- La partie jouée sans compte n’est jamais écrasée : elle réapparaît à la déconnexion et peut être
  copiée une fois sur un compte encore vide.
- Les gains sont envoyés par lots, ceux qui n’ont pas pu partir sont renvoyés au retour du serveur,
  ou à la reconnexion après une session expirée, tant que la page reste ouverte.
- Si le serveur est injoignable ou pas encore à jour, le site reste utilisable comme invité.
- La logique est dans [`lib/`](lib/) ([`api.ts`](lib/api.ts), [`account.ts`](lib/account.ts), [`outbox.ts`](lib/outbox.ts), [`session.ts`](lib/session.ts)), testée sans réseau.

En local, l’application PHP doit avoir les comptes activés (`POKEDEX_ACCOUNTS=1`) et autoriser
l’origine de la vitrine (`POKEDEX_API_ORIGINS=http://localhost:2751`). Il faut ouvrir les deux avec
`localhost`, et non `127.0.0.1` pour l’un des deux, sinon le cookie de session n’est pas envoyé.

## Jetons de design et accessibilité

- Rôles sémantiques (`background`, `primary`, `muted`, `ring`...) en clair et en sombre, plus les 18
  couleurs de type : `--color-type-<nom>` avec son texte `--color-on-type-<nom>` (contraste AA).
- Un élément porteur de `data-type="fire"` expose `bg-type`, `text-on-type` et `text-type-text`.
- Utilitaires de [`globals.css`](app/globals.css) : `dex-shell`, `dex-screen`, `dex-tint`, `dex-hero`, `touch-target`,
  `hit-area`, `pt-safe`, `pb-safe`, `px-safe`, `pb-dock`, `focus-inverse`, `focus-on-type`.
- Aucun contrôle natif visible : liste de choix (`SelectField`), cases à cocher et boutons radio
  (Radix), bouton d’effacement des recherches. L’import de sauvegarde passe par un bouton.
- Un lien de texte utilise `link-fill` : un pavé rouge derrière les mots au survol et au clavier
  (pavé blanc sur la coque rouge).
- `TypeIcon` accompagne partout le nom écrit d’un type, il reste décoratif.
- `npm run contrast` doit rester vert : texte à 4,5:1, composants d’interface et focus à 3:1.
- Barres d’action collées en bas : `--dock-height` (défini dans [`globals.css`](app/globals.css), nul à partir de `lg`)
  alimente le `scroll-padding` et `pb-dock`, pour que le focus ne passe jamais dessous.
- Pas d’animation infinie (WCAG 2.2.2), sauf la carte de `/herbes`, qu’un bouton fige, et
  `prefers-reduced-motion` respecté globalement.

## Déploiement

Le workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml) construit cette branche avec
`NEXT_PUBLIC_API_URL=https://pokedex.sylvain.sh` (le back-end des comptes), puis publie `out/` sur
GitHub Pages, sous le domaine `dex.sylvain.sh`, à chaque push sur `next` (ou à la main).

## Crédits

Design adapté du Pokédex de Ricardo Schiniegoski (CC BY 4.0). Données et illustrations : PokéAPI.
Pokémon est une marque de Nintendo, Game Freak et The Pokémon Company. Ce projet est réalisé à des
fins d’apprentissage uniquement. Conception, design et intégration : Sylvain L.
([sylvain.sh](https://sylvain.sh)).
