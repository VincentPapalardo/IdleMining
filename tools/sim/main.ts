import { advance, createInitialState } from '@forge/game'

// Squelette : le robot joueur et les bornes de GAME_DESIGN.md arrivent en phase 1, avec le contenu.
const DAY = 86_400
const state = advance(createInitialState(), DAY)
console.log(
  `${state.tick} ticks simulés. Aucune borne vérifiée : le jeu n'a pas encore de contenu.`,
)
