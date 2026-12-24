import { advance, createInitialState } from '@forge/game'

// Squelette : il manque le robot joueur et les bornes de GAME_DESIGN.md.
const DAY = 86_400
const state = advance(createInitialState(1), DAY)
console.log(
  `${state.tick} ticks simulés. Aucune borne vérifiée : le robot joueur n'est pas encore écrit.`,
)
