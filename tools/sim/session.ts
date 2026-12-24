import {
  type Action,
  advance,
  applyAction,
  createInitialState,
  type GameState,
  MATERIAL_IDS,
  MATERIALS,
  WEAPON_IDS,
  WEAPONS,
} from '@forge/game'

/** Une étape d'un journal : une action, ou un nombre de ticks à laisser passer. */
export type Step = Action | number

/** Une partie jouée pas à pas, avec son journal et la date de chaque nouveauté. */
export class Session {
  state: GameState
  readonly steps: Step[] = []
  /** Nouveauté → tick où le joueur la voit. */
  readonly novelties = new Map<string, number>()

  constructor(seed: number) {
    this.state = createInitialState(seed)
    this.#observe()
  }

  act(action: Action): void {
    this.state = applyAction(this.state, action)
    this.steps.push(action)
    this.#observe()
  }

  wait(ticks: number): void {
    this.state = advance(this.state, ticks)
    this.steps.push(ticks)
    this.#observe()
  }

  #observe(): void {
    const { tick, totalEarned, employees, stations } = this.state
    const seen = [
      ...MATERIAL_IDS.filter((id) => totalEarned >= MATERIALS[id].unlockAt),
      ...WEAPON_IDS.filter((id) => totalEarned >= WEAPONS[id].unlockAt),
      ...(totalEarned > 0 ? ['première vente'] : []),
      ...(employees.seller ? ['vendeur'] : []),
      ...(employees.apprentice ? ['apprenti'] : []),
      ...stations.slice(1).map((_, i) => `poste ${i + 2}`),
    ]
    for (const name of seen) if (!this.novelties.has(name)) this.novelties.set(name, tick)
  }
}
