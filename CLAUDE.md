# Forge Idle (nom de code)

Jeu idle en pixel art : le joueur récolte des matériaux, forge des armes et les vend. Cible : web, puis Android, puis iOS, avec une seule base de code. Développeur unique, expert React, qui relit toutes les PR. Public : 14 ans et plus.

Le contenu du jeu (chiffres, armes, légendaires, mode second écran, décisions ouvertes) est dans `docs/GAME_DESIGN.md`. Lis-le avant toute tâche de gameplay, d'équilibrage, de sprites ou de monétisation.

**Phase en cours : 1** (mets cette ligne à jour dans la PR qui termine une phase).

## Priorités, dans l'ordre en cas de conflit

1. Ne jamais perdre la progression d'un joueur.
2. Le jeu est complet et agréable sans payer ni regarder de pub.
3. Le code reste simple à relire par une seule personne.
4. Performance sur un Android d'entrée de gamme.

## Stack

- Node 24 ou plus (exigé par Capacitor 9), Yarn 4 avec `nodeLinker: node-modules`, workspaces.
- React 19, Vite 8, TypeScript 7 strict, Zustand 5, CSS Modules. Pas de Next.js : un jeu client ne gagne rien au SSR.
- Biome pour le lint et le format. Pas d'ESLint tant que `typescript-eslint` ne prend pas en charge TypeScript 7.
- Vitest, fast-check (tests de propriétés), Playwright.
- i18next, FR et EN.
- Capacitor 9 pour Android et iOS.
- Supabase : Auth, Postgres, Edge Functions. Hébergement web : Cloudflare. Pas Vercel Hobby, son offre gratuite interdit pubs et paiements.
- Pas de nouvelle dépendance de production sans la justifier dans la PR. Pas de bibliothèque de composants UI.
- Yarn met en quarantaine les paquets publiés depuis moins de 24 h. Ne désactive jamais cette protection : élargis la plage de version.
- Vérifie la doc de la version installée avant d'utiliser une API de Capacitor, Supabase, RevenueCat ou AdMob.

## Structure

```
apps/client/        React + Vite, projets natifs android/ et ios/
  src/features/     un dossier par écran : mine, forge, shop, codex, settings
  src/game/         partie en cours : chargement, boucle de temps, sauvegarde
  src/platform/     interfaces Storage, Ads, Purchases, Haptics + une implémentation par plateforme
  src/sync/         journal d'actions, synchronisation, résolution de conflits
packages/game/      règles du jeu en TypeScript pur, partagées client et serveur
  src/content/      données : matériaux, armes, légendaires, coûts
supabase/           migrations SQL, Edge Functions
tools/sprites/      sources des sprites et générateur de planche
tools/sim/          simulateur d'économie
docs/               GAME_DESIGN.md, ART_DIRECTION.md
```

## Commandes

Crée ces scripts en phase 0, puis garde cette liste exacte.

```
yarn dev            client en local
yarn check          lint + typecheck + tests : doit passer avant chaque commit
yarn test           Vitest
yarn test:e2e       Playwright, Chromium et WebKit
yarn build          build web
yarn sprites        assemble la planche et son index typé
yarn sprites:check  contrôle les PNG selon ART_DIRECTION.md
yarn sim            simule la progression et vérifie les bornes d'équilibrage
yarn build:server   bundle packages/game vers supabase/functions/_shared/
yarn cap:sync       build web + cap sync
```

## Moteur de jeu (`packages/game`)

Le client et le serveur exécutent le même code et doivent obtenir le même résultat au bit près. Tout le reste en découle.

- Deux fonctions centrales : `advance(state, ticks)` et `applyAction(state, action)`. Elles ne modifient jamais l'état reçu.
- **Un tick dure exactement 1 seconde.** Toute durée est un nombre entier de ticks. `advance(s, a + b)` doit être égal à `advance(advance(s, a), b)`.
- Interdits dans ce dossier : `Date`, `Math.random`, `performance`, React, DOM, réseau.
- Interdits aussi : `**`, `Math.pow`, `Math.exp`, `Math.log`, fonctions trigonométriques. Leur résultat peut varier d'un moteur JS à l'autre. Les coûts exponentiels viennent de tables calculées par multiplications successives. `Math.sqrt` et `Math.imul` sont autorisés.
- Hasard : tirage calculé depuis `(seed du joueur, arme, numéro de fournée)`. Changer l'ordre des actions ou recharger la partie ne change jamais un tirage.
- Aucun nom d'arme ou de matériau dans la logique : ajouter une arme se fait uniquement dans `src/content/`.
- L'état est sérialisable en JSON et porte un `schemaVersion`. Tout changement de forme arrive avec sa migration et un test sur une ancienne sauvegarde.
- La monnaie s'appelle `coins` (« écus » en français). `gold` désigne uniquement le matériau or.
- Utilise `number`. N'ajoute `break_eternity.js` que si `yarn sim` dépasse 1e100.

## Temps et hors ligne

- Ne compte jamais les appels de `setInterval` : les navigateurs les ralentissent dans un onglet caché. À chaque réveil, calcule les ticks écoulés depuis l'horloge, puis appelle `advance`.
- Progression pendant une absence plafonnée à 86 400 ticks (24 h). Récolte, forge et vente automatiques continuent pendant l'absence.
- L'UI interpole les compteurs entre deux ticks sans jamais écrire dans l'état.
- Un seul onglet actif par joueur (Web Locks API). Les autres affichent « partie ouverte ailleurs ».
- Une boucle montée dans un `useEffect` doit survivre à StrictMode : si le démontage arrive avant la fin du chargement, aucun intervalle ne démarre.
- Sauvegarde locale toutes les 5 s et au passage en arrière-plan. Jamais avant la fin du chargement initial.

## Serveur, synchronisation et triche

- **Le serveur fait autorité.** Le client envoie des actions, jamais un solde ni un score.
- `sync` reçoit `{ baseRevision, ticks, actions }`, valide avec Zod, rejoue depuis le dernier état serveur, puis renvoie l'état officiel et la nouvelle révision.
- Le serveur stocke `simulatedUntil`. Ticks accordés : `min(demandés, secondes écoulées depuis simulatedUntil, 86 400)`. L'horloge du téléphone n'est jamais crue.
- Les clics manuels sont agrégés par tick et plafonnés à 10 par tick.
- Révision différente (autre appareil) : l'état serveur gagne, et le joueur est prévenu de ce qui n'a pas été repris.
- Synchronise toutes les 5 min, au passage en arrière-plan et avant un achat. Pas plus souvent : l'offre gratuite donne 500 000 appels par mois, et un joueur en second écran 8 h par jour en consomme déjà environ 2 900.
- RLS activé sur toutes les tables. Aucune écriture client sur les sauvegardes, scores ou achats : tout passe par les Edge Functions.
- Compte anonyme créé dès le premier lancement en ligne, puis rattachable à un e-mail, Google ou Apple. Le jeu démarre aussi sans réseau.
- Classement : pseudos générés à partir de listes de mots, jamais de texte libre. Deux onglets : « Général » et « Sans achat ».

## Interface

- Portrait d'abord, base 360 × 640. Sur desktop, colonne centrée. Le mode second écran est une fonctionnalité centrale, pas un bonus.
- Le revenu par seconde est toujours visible, et chaque achat affiche son effet avant validation (« +12 écus/s »).
- Composants fonctionnels, abonnés au store par selectors étroits. Un composant ne se re-rend pas à chaque tick s'il n'affiche pas de compteur.
- `memo`, `useMemo` et `useCallback` seulement si une mesure le justifie, avec la raison en commentaire.
- Sprites en `image-rendering: pixelated`, agrandis d'un facteur entier. Animations en CSS `steps()`, coupées quand l'onglet est caché ou si `prefers-reduced-motion` est actif.
- Zones tactiles de 44 px minimum. Aucune information portée par la couleur seule.
- Aucun texte en dur : clés i18n, FR et EN ajoutés dans la même PR.

## Sprites et son

- `docs/ART_DIRECTION.md` fait autorité sur tout visuel du jeu : sprites, décors, interface. Lis-le avant d'y toucher.
- Les PNG de `tools/sprites/overrides/` sont la source des sprites. Chacun est déclaré dans `tools/sprites/sprites.json`. Ne les modifie, ne les régénère et ne les écrase jamais sans demande explicite.
- `yarn sprites` assemble la planche et génère les types. `yarn sprites:check` contrôle les PNG et fait partie de `yarn check`.
- Regarde toujours la planche générée, agrandie, avant de la proposer.
- Ne reprends jamais un personnage, un logo ou l'apparence d'une arme issue d'un jeu, d'un film ou d'une série. Les légendaires viennent du folklore, avec un dessin original.
- La musique est fournie par le développeur. Chaque asset externe a sa source et sa licence dans `CREDITS.md`.

## Monétisation

Rien de tout cela avant la phase 5. Ces règles tiennent même si une autre option rapporterait plus.

- Pubs : uniquement récompensées, lancées par un bouton explicite. Ni bannière, ni interstitiel. Si aucune pub n'est disponible, le bouton disparaît.
- Pubs non personnalisées pour tout le monde : une partie du public a moins de 15 ans. Recueille quand même le consentement requis dans l'UE.
- **Aucun tirage aléatoire payant**, ni en euros, ni avec une monnaie qui s'achète.
- Tout ce qui influence la progression s'obtient aussi en jouant.
- Un prix en gemmes affiche toujours son équivalent en monnaie réelle à côté.
- Pas d'offre à durée limitée, de compte à rebours, ni de série quotidienne qui punit une absence.
- Achats via RevenueCat, crédités uniquement par webhook vérifié côté serveur, et idempotents.
- Collecte minimale : l'analytics vient des données de `sync` (jours actifs, temps de jeu, étape atteinte), sans SDK tiers.
- Suppression du compte possible dans l'application et depuis une page web.

## Tests

- Toute règle de jeu a un test. Tout bug corrigé commence par un test qui échoue.
- Tests de propriétés obligatoires : composition de `advance`, aucun stock négatif, aller-retour JSON de l'état.
- Parties de référence : des journaux d'actions enregistrés, rejoués sous Chromium et WebKit, avec un état final identique.
- Toute modification de `src/content/` passe par `yarn sim`, avec les résultats avant et après dans la PR.
- Ne supprime, n'ignore et n'assouplis jamais un test pour le faire passer.

## Git et façon de travailler

- TypeScript strict, sans `any` ni `@ts-ignore`. Code et identifiants en anglais, commentaires en français, et seulement pour expliquer un pourquoi.
- Une branche par sujet (`feat/…`, `fix/…`), une PR par sujet, environ 400 lignes modifiées au maximum hors fichiers générés.
- Conventional Commits. Le corps explique ce qui change et pourquoi.
- Description de PR : quoi, pourquoi, comment tester, limites connues, captures si l'UI change.
- Ne pousse jamais sur `main` et ne merge jamais une PR.
- Travaille en autonomie sur la phase en cours. N'entame pas la suivante sans accord.
- Arrête-toi et demande avant de trancher une décision ouverte de `GAME_DESIGN.md`, supprimer des données, engager une dépense, déployer en production, ou publier sur un store.
- Si une consigne te semble mauvaise, dis-le avec une alternative au lieu de l'appliquer en silence.
- Secrets dans `.env.local`, jamais commités. Toute variable `VITE_*` est publique.

## Phases

| Phase | Contenu | Terminée quand |
|---|---|---|
| 0. Socle | Repo, workspaces, scripts, CI, hook qui bloque un push sur `main` | `yarn check` et `yarn build` passent en CI |
| 1. MVP web | 3 matériaux, 3 armes, qualités, vendeur, apprenti, sauvegarde locale, planche de sprites complète, simulateur | Le développeur y joue 10 min et a envie de continuer |
| 2. Contenu | Mode second écran, toutes les armes, légendaires, expéditions, prestige, sons | `yarn sim` respecte toutes les bornes |
| 3. En ligne | Comptes, synchronisation, classement, sauvegarde hebdomadaire de la base, mise en ligne web | Une partie passe d'un appareil à l'autre, et un journal falsifié est rejeté |
| 4. Android | Capacitor, retour haptique, notifications locales facultatives, test fermé Google Play | 12 testeurs inscrits pendant 14 jours |
| 5. Monétisation | Pubs récompensées, pack Supporter, puis gemmes | Statut légal en place et décisions ouvertes tranchées |
| 6. iOS | Build cloud ou Mac, TestFlight, App Store | Application validée |

<!--
PLUGINS CLAUDE CODE (ce commentaire n'est pas envoyé à Claude, il ne coûte aucun contexte)

Dès la phase 0 :
  claude plugin install typescript-lsp@claude-plugins-official     (demande : npm install -g typescript-language-server typescript@6 ; avec typescript@7 en global, il ne démarre pas)
  claude plugin install context7@claude-plugins-official
  claude plugin install playwright@claude-plugins-official
  claude plugin install commit-commands@claude-plugins-official
  claude plugin install code-review@claude-plugins-official
  claude plugin install frontend-design@claude-plugins-official

Phase 3 :
  claude plugin install supabase@claude-plugins-official
  claude plugin install security-guidance@claude-plugins-official

Phase 5 :
  claude plugin install revenuecat@claude-plugins-official

De temps en temps :
  claude plugin install claude-md-management@claude-plugins-official
-->
