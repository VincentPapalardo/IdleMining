import {
  applyAction,
  clickYield,
  type GameState,
  type MaterialId,
  MILESTONES,
  mineRate,
  type Purchase,
  purchaseCost,
  QUALITIES,
  QUALITY_IDS,
  WEAPON_IDS,
  WEAPONS,
  type WeaponId,
  weaponPrice,
} from '@forge/game'
import type { Session } from './session.ts'

/** Le matériau qui manquera en premier. */
function scarcest(state: GameState, weapon: WeaponId): MaterialId {
  const stockFor = ([id, need]: [MaterialId, number]) => state.materials[id].stock / need
  return recipeOf(weapon).reduce((a, b) => (stockFor(a) <= stockFor(b) ? a : b))[0]
}

/**
 * Un employé ne rapporte rien à un robot infatigable : il l'engage quand son prix ne vaut plus que
 * 10 s de revenu. Valeur calée sur le prototype de GAME_DESIGN.md (vendeur 2 min, apprenti 2 min 40).
 */
const EMPLOYEE_BUDGET_SECONDS = 10

const AVERAGE_QUALITY = QUALITY_IDS.reduce(
  (sum, id) => sum + (QUALITIES[id].weight / 1000) * QUALITIES[id].priceMultiplier,
  0,
)

const recipeOf = (weapon: WeaponId) =>
  Object.entries(WEAPONS[weapon].recipe) as [MaterialId, number][]

const unlockedWeapons = (state: GameState) =>
  WEAPON_IDS.filter((id) => state.totalEarned >= WEAPONS[id].unlockAt)

/** Écus par seconde si tous les postes forgent cette arme et que les clics comblent les manques. */
function weaponIncome(state: GameState, weapon: WeaponId, clicks: number): number {
  const clicksNeeded = (perSecond: number) =>
    recipeOf(weapon).reduce((sum, [id, need]) => {
      const { mineLevel } = state.materials[id]
      return sum + Math.max(0, need * perSecond - mineRate(id, mineLevel)) / clickYield(mineLevel)
    }, 0)

  let low = 0
  let high = (state.anvilLevel * state.stations.length) / WEAPONS[weapon].duration
  if (clicksNeeded(high) <= clicks) low = high
  for (let i = 0; i < 20 && low < high; i++) {
    const middle = (low + high) / 2
    if (clicksNeeded(middle) <= clicks) low = middle
    else high = middle
  }
  return low * weaponPrice(weapon, state.weapons[weapon].mastery, 'common') * AVERAGE_QUALITY
}

function bestWeapon(state: GameState, clicks: number): { weapon: WeaponId; income: number } {
  return unlockedWeapons(state)
    .map((weapon) => ({ weapon, income: weaponIncome(state, weapon, clicks) }))
    .reduce((best, candidate) => (candidate.income > best.income ? candidate : best))
}

/** Les niveaux de mine qui manquent pour que `capacity` armes à la fois ne s'arrêtent jamais. */
function missingMines(state: GameState, weapon: WeaponId, capacity: number): Purchase[] {
  return recipeOf(weapon).flatMap(([material, need]) => {
    const purchases: Purchase[] = []
    let { mineLevel } = state.materials[material]
    while (mineRate(material, mineLevel) < (need * capacity) / WEAPONS[weapon].duration) {
      purchases.push({ kind: 'mine', material })
      mineLevel += 1
    }
    return purchases
  })
}

/**
 * Achats étudiés ensemble, comme le ferait un joueur : une arme avec les mines qui la nourrissent,
 * ou tous les niveaux jusqu'au palier qui double son prix. Pris un par un, ils sembleraient inutiles.
 */
function bundles(state: GameState): Purchase[][] {
  const { anvilLevel, stations } = state
  return unlockedWeapons(state).flatMap((weapon): Purchase[][] => {
    const mines = missingMines(state, weapon, anvilLevel * stations.length)
    const mastery: Purchase = { kind: 'mastery', weapon }
    const level = state.weapons[weapon].mastery
    const milestone = MILESTONES.find((step) => step > level) ?? level + 1
    return [
      ...recipeOf(weapon).map(([material]): Purchase[] => [{ kind: 'mine', material }]),
      mines,
      [...mines, mastery],
      [...mines, ...Array<Purchase>(milestone - level).fill(mastery)],
      [...missingMines(state, weapon, (anvilLevel + 1) * stations.length), { kind: 'anvil' }],
      [...missingMines(state, weapon, anvilLevel * (stations.length + 1)), { kind: 'station' }],
    ]
  })
}

/** Le lot qui se rembourse le plus vite, attente comprise. Renvoie son premier achat. */
function bestPurchase(state: GameState, clicks: number): Purchase | null {
  const { income } = bestWeapon(state, clicks)
  let best: { purchase: Purchase; delay: number } | null = null
  for (const bundle of bundles(state)) {
    let after: GameState = { ...state, coins: Number.MAX_SAFE_INTEGER }
    let cost = 0
    for (const purchase of bundle) {
      const price = purchaseCost(after, purchase) ?? Number.POSITIVE_INFINITY
      cost += price
      if (cost > Number.MAX_SAFE_INTEGER) break
      after = applyAction(after, { type: 'buy', purchase })
    }
    const gain = bestWeapon(after, clicks).income - income
    const delay = Math.max(0, cost - state.coins) / income + cost / gain
    const [purchase] = bundle
    if (purchase && gain > 0 && delay < (best?.delay ?? Number.POSITIVE_INFINITY)) {
      best = { purchase, delay }
    }
  }
  return best?.purchase ?? null
}

function nextPurchase(state: GameState, clicks: number): Purchase | null {
  const { income } = bestWeapon(state, clicks)
  for (const kind of ['seller', 'apprentice'] as const) {
    const cost = purchaseCost(state, { kind })
    if (cost !== null && cost <= income * EMPLOYEE_BUDGET_SECONDS) return { kind }
  }
  return bestPurchase(state, clicks)
}

/** Un joueur présent, qui prend une décision par appel à `play`. */
export class Robot {
  readonly session: Session
  #plan: Purchase | null = null
  #planKey = ''

  constructor(session: Session) {
    this.session = session
  }

  /** Récolte, vend, achète, puis forge la meilleure arme. `clicks` : clics par seconde. */
  play(clicks: number): void {
    const { session } = this
    const { weapon } = bestWeapon(session.state, clicks)
    if (clicks > 0) {
      session.act({ type: 'mine', material: scarcest(session.state, weapon), clicks })
    }
    if (!session.state.employees.seller) session.act({ type: 'sell' })
    for (;;) {
      const purchase = this.#nextPurchase(clicks)
      if (!purchase || (purchaseCost(session.state, purchase) ?? 0) > session.state.coins) break
      session.act({ type: 'buy', purchase })
      this.#plan = null
    }
    session.state.stations.forEach((station, index) => {
      if (station.weapon !== weapon || !station.batch) {
        session.act({ type: 'forge', station: index, weapon })
      }
    })
  }

  /** Garde le même objectif tant qu'il n'est pas acheté et qu'aucune arme n'est débloquée. */
  #nextPurchase(clicks: number): Purchase | null {
    const key = `${clicks} ${unlockedWeapons(this.session.state).length}`
    if (!this.#plan || key !== this.#planKey) this.#plan = nextPurchase(this.session.state, clicks)
    this.#planKey = key
    return this.#plan
  }
}
