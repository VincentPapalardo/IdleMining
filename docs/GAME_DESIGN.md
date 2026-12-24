# Game design : Forge Idle

Référence du contenu et de l'équilibrage. Les chiffres sont des valeurs de départ, à ajuster avec `yarn sim` puis en jouant.

## Boucle de jeu

Récolter des matériaux → forger des fournées d'armes → vendre → améliorer mines, maîtrise et forge → débloquer de nouveaux matériaux et de nouvelles armes.

Le plaisir recherché est celui d'AdVenture Capitalist et de Cookie Clicker : voir son revenu grimper. Chaque session de 2 à 5 minutes doit permettre au moins un achat qui se ressent.

## Matériaux et mines

- Débit d'une mine par seconde : `débit de base × niveau × multiplicateur de palier`.
- Coût du niveau suivant : `coût de base × croissance ^ niveau actuel`. Le premier niveau coûte le coût de base.
- Tous les coûts du jeu sont arrondis à l'écu : le prix affiché est toujours le prix payé.
- Le multiplicateur de palier double aux niveaux 25, 50, 100, 200, 300 et 400.
- Récolte manuelle : un clic donne `0,4 × (1 + 5 % × niveau de la mine)`. Elle reste toujours possible, mais n'est utile qu'au début. Au plus 10 clics par seconde, toutes mines réunies : le surplus est ignoré.

| Matériau | id | Coût de base | Croissance | Débit de base | Débloqué à (écus gagnés au total) | Phase |
|---|---|---|---|---|---|---|
| Bois | `wood` | 15 | 1,13 | 0,5 | 0 | 1 |
| Fer | `iron` | 25 | 1,13 | 0,5 | 0 | 1 |
| Charbon | `coal` | 40 | 1,13 | 0,4 | 60 | 1 |
| Cuivre | `copper` | 4 000 | 1,14 | 0,4 | 15 000 | 2 |
| Argent | `silver` | 400 000 | 1,15 | 0,35 | 2 M | 2 |
| Or | `gold` | 80 M | 1,16 | 0,3 | 500 M | 2 |
| Mithril | `mithril` | 20 Md | 1,17 | 0,2 | 150 Md | 2 |

## Armes

Prix fixe, multiplié par la maîtrise et la qualité. Une fournée produit autant d'armes que le niveau de l'enclume, si les matériaux suivent.

- Choisir une autre arme sur un poste n'annule pas la fournée en cours : le choix vaut pour la suivante.
- Sans vendeur, un seul bouton vend tout le stock d'un coup.
- Un poste qu'on vient d'acheter reçoit la même arme que le premier.

| Arme | id | Matériaux par arme | Durée | Prix de base | Débloquée à | Phase |
|---|---|---|---|---|---|---|
| Dague | `dagger` | 1 bois, 1 fer | 3 s | 6 | 0 | 1 |
| Hache | `axe` | 3 bois, 3 fer, 1 charbon | 6 s | 30 | 300 | 1 |
| Épée | `sword` | 1 bois, 6 fer, 4 charbon | 10 s | 110 | 4 000 | 1 |
| Arc | `bow` | 12 bois, 4 cuivre | 14 s | 450 | 60 000 | 2 |
| Lance | `spear` | 8 bois, 10 fer, 6 cuivre | 20 s | 1 500 | 1 M | 2 |
| Masse | `mace` | 20 fer, 15 charbon, 5 argent | 30 s | 7 000 | 25 M | 2 |
| Arbalète | `crossbow` | 25 bois, 15 cuivre, 10 argent | 45 s | 28 000 | 600 M | 2 |
| Épée à deux mains | `greatsword` | 50 fer, 40 charbon, 12 or | 60 s | 140 000 | 20 Md | 2 |
| Lame runique | `runeblade` | 40 argent, 30 or, 12 mithril | 120 s | 1,2 M | 1 000 Md | 2 |

## Améliorations

| Amélioration | Effet | Coût |
|---|---|---|
| Maîtrise d'une arme | Prix × niveau × palier (mêmes paliers que les mines). Commence au niveau 1 | `prix de base × 15 × 1,17 ^ niveau` |
| Enclume | +1 arme par fournée | `400 × 1,9 ^ (niveau − 1)` |
| Postes de forge 2, 3, 4 et 5 | Une fournée de plus en parallèle | 25 000, 5 M, 5 Md, 10 000 Md |
| Vendeur | Vend automatiquement | 120 |
| Apprenti | Relance automatiquement la forge, dès qu'il y a de quoi forger une arme : il n'attend pas une fournée pleine | 300 |

## Qualités

Un tirage par fournée, qui s'applique à toutes les armes de la fournée.

| Qualité | Probabilité | Prix |
|---|---|---|
| Commune | 70 % | × 1 |
| Soignée | 22 % | × 1,5 |
| Rare | 6,5 % | × 3 |
| Épique | 1,5 % | × 8 |

## Armes légendaires

Un second tirage par fournée, indépendant du premier.

- **Probabilité : `durée de la fournée en secondes / 200 000`.** Une arme lente n'est donc pas désavantagée. Un poste actif en continu donne une légendaire tous les 2,3 jours en moyenne.
- **Garantie :** après 500 000 s de forge cumulées sur un type d'arme sans légendaire, la suivante est assurée.
- Une légendaire est unique. La première découverte entre au Registre des légendes et donne +3 % permanents sur toutes les ventes.
- Le tirage choisit d'abord parmi les légendaires pas encore trouvées de ce type d'arme. Une fois la série complète, les doublons se vendent 50 fois le prix.

| Arme | Légendaires | Origine |
|---|---|---|
| Dague | Carnwennan | Légende arthurienne |
| Hache | Hache de Perun | Mythologie slave |
| Épée | Excalibur, Durandal, Joyeuse | Légende arthurienne, matière de France |
| Arc | Arc Infaillible | Tristan et Iseut |
| Lance | Rhongomiant, Gungnir, Gáe Bolg | Arthurienne, nordique, irlandaise |
| Masse | Massue du Dagda | Mythologie irlandaise |
| Arbalète | Arbalète de Guillaume Tell | Légende suisse |
| Épée à deux mains | Balmung, Caladbolg | Germanique, irlandaise |
| Lame runique | Tyrfing, Dáinsleif | Sagas nordiques |

## Plans et expéditions (phase 2)

- **Les armes de base se débloquent toujours avec la progression.** Avancer dans le jeu ne dépend jamais du hasard.
- Les expéditions durent 15 min, 1 h, 4 h ou 8 h, une seule à la fois. Elles rapportent des matériaux et parfois un **plan de maître**.
- Un plan de maître par arme : −25 % de matériaux et une variante visuelle.
- Garantie : au plus tard à la 5e expédition sans plan. Les probabilités sont affichées.

## Prestige (phase 2, à simuler avant de coder)

- « Transmettre la forge » remet à zéro écus, stocks, mines, maîtrises, enclume, postes et employés. Le Registre des légendes et les plans de maître restent.
- Gain de départ proposé : `renommée = floor(sqrt(écus gagnés dans la partie / 1e11))`, chaque point donnant +10 % sur les ventes.
- Moment visé pour la première fois : entre 1,5 et 3 jours, quand la progression ralentit.
- Proposer le prestige sans l'imposer, en affichant ce qui est perdu, gardé et gagné.

## Mode second écran

Pour jouer à côté du travail ou d'une série. Accessible en un clic depuis tous les écrans.

- Vue compacte lisible dès 320 × 240 : écus, revenu par seconde, forge animée, courbe du revenu de la dernière heure, et un seul bouton « meilleur achat ».
- Document Picture-in-Picture quand le navigateur le propose, sinon petite fenêtre classique.
- Le titre de l'onglet affiche le revenu par seconde.
- Son coupé par défaut, animations réduites, aucune alerte qui demande une réaction rapide.
- Sur mobile, option « garder l'écran allumé », désactivée par défaut.
- Être présent n'est jamais obligatoire : le mode offre du confort, pas un revenu supérieur.

## Planche de sprites (phase 1)

Planche complète générée en une fois, puis corrigée au fil du développement avec les overrides :

- 7 matériaux et 7 mines
- 9 armes et 15 légendaires
- Forge : enclume, foyer (4 images), forgeron (4 images), soufflet, étagère
- Vendeur, apprenti, expédition
- Icônes : écus, renommée, réglages, son, classement, registre, second écran, cadenas

Les qualités sont des cadres CSS avec un symbole, pas des sprites supplémentaires.

## Résultats de simulation

Prototype avec les valeurs ci-dessus, hors expéditions, prestige, bonus de légendaires et pubs. Le robot achète toujours au meilleur retour sur investissement : **un vrai joueur sera plus lent.**

| Étape | 1 h active puis 6 × 4 min par jour | Second écran 6 h par jour |
|---|---|---|
| Première vente | 4 s | 4 s |
| Vendeur, puis apprenti | 2 min, 2 min 40 | 2 min, 2 min 40 |
| Épée | 5 min | 5 min |
| Arc | 11 min | 11 min |
| Lance | 17 min | 18 min |
| Masse | 33 min | 48 min |
| Arbalète | 1 h | 2,3 h |
| Épée à deux mains | 7 h | 4,5 h |
| Lame runique | 14 h | 1,2 jour |

Bornes à vérifier par `yarn sim` :

- première automatisation entre 1 et 5 min ;
- jamais plus de 15 min sans nouveauté pendant les 30 premières minutes ;
- lame runique entre 12 h et 3 jours.

**Défaut connu :** le robot concentre ses achats de maîtrise sur une ou deux armes et ignore les autres. À corriger en phase 2, par exemple avec un bonus global quand plusieurs armes atteignent le même palier.

## Décisions ouvertes

Claude applique la valeur par défaut, et demande avant d'aller au-delà.

| Sujet | Valeur par défaut | À trancher |
|---|---|---|
| Usage des gemmes | Aucun code avant la phase 5. Proposition : cosmétiques et confort, pas d'accélération | Avant la phase 5 |
| Gacha | Aucun. Si un tirage est ajouté, il se paie seulement avec une ressource impossible à acheter, même indirectement | Avant la phase 5 |
| Pub récompensée | Ventes × 2 pendant 4 h, 3 fois par jour maximum | Avant la phase 5 |
| Pack Supporter | Achat unique : le bonus des pubs sans les regarder, avec le même plafond, et un badge | Avant la phase 5 |
| Pubs sur le web | Un portail comme CrazyGames, ou H5 Games Ads de Google sur notre site. Les deux passent par l'interface `Ads` | Avant la phase 5 |
| Classement | Nombre de légendaires trouvées, puis écus gagnés au total. « Sans achat » exclut les comptes ayant acheté un bonus de progression | Avant la phase 3 |
| Jeu actif sans réseau pendant plus de 24 h | Seules les 24 premières heures comptent. Prévenir le joueur dès 20 h | Avant la phase 3 |
| Nom du jeu et `appId` | Nom de code. L'`appId` ne peut plus changer après publication | Avant la phase 4 |
| Orientation paysage | Portrait uniquement | Après la phase 2 |

## Contraintes externes à revérifier avant la phase 5

État au 24 décembre 2026, à titre d'information et non d'avis juridique.

- **PEGI :** depuis juin 2026, un tirage aléatoire payant entraîne un PEGI 16 par défaut. Une incompatibilité directe avec un public de 14 ans.
- **Digital Fairness Act :** proposition européenne du 11 novembre 2026, pas encore adoptée. Pour les mineurs, elle interdirait les tirages payants et le paiement pour progresser, et désactiverait par défaut l'achat de monnaie virtuelle.
- **Monnaie virtuelle :** les autorités européennes de consommation demandent déjà l'affichage du prix réel.
- **RGPD en France :** avant 15 ans, un consentement demande aussi l'accord d'un parent.
- **CrazyGames :** connexion externe interdite et pubs uniquement via leur SDK. Il faut donc un build séparé, sans nos comptes.
- **Apple et Google :** 99 $ par an et 25 $ une fois. Compiler pour iOS demande macOS avec Xcode 27, en local ou dans le cloud.
- **Supabase gratuit :** projet mis en pause après une semaine sans activité, aucune sauvegarde incluse.
