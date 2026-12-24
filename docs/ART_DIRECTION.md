# Direction artistique : Nuit de forge

Une forge la nuit, éclairée par son foyer. Le fond est sombre et violacé, la chaleur vient toujours de la droite.

Ce document fait autorité sur tout visuel du jeu : sprites, décors, interface. En cas de doute, compare avec `docs/art/planche.png` et `docs/art/ecran-reference.png`.

## Les 7 règles d'un sprite

`node tools/sprites/check.ts` vérifie celles marquées ✓. Les autres se vérifient à l'œil, en PR.

1. ✓ **32 × 32 px**, fond transparent, aucun pixel semi-transparent.
2. ✓ **Uniquement les 32 couleurs de `palette.json`.** Pour une nouvelle matière, réutilise une rampe existante. N'ajoute jamais une couleur.
3. ✓ **Contour de 1 px** en `#140d16` sur tout le tour. Pour les flammes seules : `#3d2026`. L'objet laisse au moins 1 px libre de chaque côté, pour que son contour ne soit jamais coupé.
4. **Lumière froide en haut à gauche.** 4 tons par matière, pris dans l'ordre de sa rampe : ombre en bas à droite, reflet en haut à gauche.
5. ✓ **Liseré de braise** en `#ff9a3c`, 1 px, sur le bord droit, collé à l'intérieur du contour. Exceptions : icônes d'interface, pépites d'or, flammes.
6. **Pas de tramage, ni de dégradé, ni d'anticrénelage** sur un sprite. Le tramage est réservé au halo du foyer sur les murs et le sol du décor.
7. **La forme suffit à reconnaître l'objet**, même en gris. Deux matériaux ne diffèrent jamais seulement par leur couleur.

## Règles par famille

| Famille | Préfixe | Règle |
|---|---|---|
| Matériaux | `mat_` | Tas ou groupe de 3 éléments ou plus, posé au sol |
| Mines | `mine_` | Le lieu de récolte, avec un accessoire propre à chaque mine |
| Armes | `weapon_` | En diagonale, manche en bas à gauche, pointe en haut à droite |
| Légendaires | `legend_` | Comme une arme, plus un halo `#86d6c8` en pointillé et 2 ou 3 étincelles en croix |
| Forge | `forge_` | Face ou profil. Animations suffixées `_0` à `_3` |
| Équipe | `staff_` | Tournée vers la gauche, tête d'environ un tiers de la hauteur |
| Icônes | `icon_` | Objet médiéval, pas de pictogramme moderne, pas de liseré de braise |
| Décor | `scene_` | Taille libre, déclarée dans `sprites.json`. Contour et liseré non obligatoires |

**Le turquoise est réservé** au mithril, aux gemmes et aux légendaires. **Le doré est réservé** à l'argent gagné, aux achats et aux objets précieux. Ne les emploie pas pour décorer.

## Ajouter un sprite

1. Déclare son nom et sa famille dans `tools/sprites/sprites.json`.
2. Choisis les rampes dans `palette.json`, une par matière.
3. Pars du sprite existant le plus proche et garde ses proportions.
4. Dessine la silhouette, puis les 4 tons, puis le liseré, et le contour en dernier.
5. Lance `node tools/sprites/check.ts`.
6. Regarde le résultat agrandi 8 fois, puis à sa taille réelle, à côté de 3 sprites de la même famille.
7. Joins cette comparaison à la PR.

Un PNG présent dans `overrides/` n'est jamais régénéré ni écrasé sans demande explicite.

## Affichage

Les sprites s'affichent à une échelle proche de × 2, toujours la même partout. Beaucoup d'écrans Android ont une densité non entière (2,625 par exemple) : un × 2 fixe y donne des pixels inégaux. Calcule donc la taille pour que chaque pixel du sprite couvre un nombre entier de pixels physiques :

```ts
/** Taille CSS d'un sprite dont la largeur native est `base`. */
export function spriteCssSize(base: number, dpr = window.devicePixelRatio): number {
	return (base * Math.max(1, Math.round(2 * dpr))) / dpr;
}
```

Ajoute `image-rendering: pixelated`. Ne fais jamais pivoter un sprite et ne l'étire pas.

## Scène de la forge

180 × 110 px natifs. Positions du coin haut gauche, à empiler dans cet ordre :

| Sprite | x | y |
|---|---|---|
| `scene_forge_bg` | 0 | 0 |
| `scene_furnace_0` à `_3` | 112 | 2 |
| `weapon_sword` | 44 | 14 |
| `weapon_axe` | 76 | 14 |
| `forge_shelf` | 8 | 66 |
| `scene_anvil` | 57 | 84 |
| `scene_hot_ingot` | 67 | 81 |
| `forge_smith_0` à `_3` | 77 | 68 |

- **Feu :** 4 images de 130 ms, en boucle.
- **Forgeron :** images 0, 1, 2, 3 pendant 650, 80, 130 et 200 ms. L'image 2 est l'impact.
- **Étincelles :** 3 ou 4 points de 1 ou 2 px à l'impact, de `#ffe07a` à `#e2521f`, qui montent pendant 300 ms.
- Rendu attendu : `docs/art/scene-reference.gif`.
- Tout s'arrête quand l'onglet est caché ou si `prefers-reduced-motion` est actif. Image fixe : forgeron 0, feu 0.

`forge_anvil` et `forge_hearth_*` sont les versions pour les listes et boutons, pas pour la scène.

## Interface

| Rôle | Couleur |
|---|---|
| Fond de page, fond des emplacements | `#1c1722` |
| En-tête, onglets, bordures, texte sur bouton | `#140d16` |
| Panneau, et sa ligne haute | `#2f2838`, `#4a3440` |
| Titres et nombres | `#f4cba0` |
| Texte secondaire | `#9fb1c2` |
| Gains, onglet actif | `#ffe07a` |
| Onglet inactif | `#978a98`, uniquement sur `#140d16` |
| Bouton d'achat : fond, reflet, bordure | `#bd6e1e`, `#ffe07a`, `#7c4018` |

- **Police :** Jersey 10 (`@fontsource/jersey-10`, licence libre OFL), à 37,33 px pour les titres et nombres, 28 px pour le secondaire. Rien de plus petit dans cette police.
- **Textes longs** (réglages, aide, mentions légales) : police système, 16 px minimum.
- **Panneaux :** bordure de 2 px, coins cassés d'un pixel de sprite. Ni ombre floue, ni arrondi, ni dégradé.

### Cadres de qualité

Cadre CSS de 2 px, avec un nombre de points pour ne pas dépendre de la couleur.

| Qualité | Couleur | Signe |
|---|---|---|
| Commune | `#978a98` | 1 point |
| Soignée | `#9fb1c2` | 2 points |
| Rare | `#a37392` | 3 points |
| Épique | `#e2521f` | 4 points |
| Légendaire | `#86d6c8` | étoile |

## À éviter

- Noir pur `#000000` et blanc pur `#ffffff`.
- Contour de couleur, contour épais, ou objet sans contour.
- Lumière venant d'en bas ou de face.
- Mélange de tailles de pixels dans un même écran, texte excepté.
- Effets CSS flous (`blur`, `box-shadow` diffuse) autour d'un sprite.
- Emoji ou icônes vectorielles à côté des sprites.
