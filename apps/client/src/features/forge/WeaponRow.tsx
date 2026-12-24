import { purchaseCost, purchaseGain, recipeOf, WEAPONS, type WeaponId } from '@forge/game'
import { useTranslation } from 'react-i18next'
import { useShallow } from 'zustand/shallow'
import { dispatch, forgeEverywhere, useGame } from '../../game/index.ts'
import { Sprite } from '../../ui/Sprite.tsx'
import styles from './ForgeScreen.module.css'

export function WeaponRow({ id }: { id: WeaponId }) {
  const { t } = useTranslation()
  const purchase = { kind: 'mastery', weapon: id } as const
  const level = useGame((game) => game.weapons[id].mastery)
  const gain = useGame((game) => purchaseGain(game, purchase))
  const cost = useGame((game) => purchaseCost(game, purchase) ?? 0)
  const affordable = useGame((game) => game.coins >= cost)
  const chosen = useGame((game) => game.stations.some(({ weapon }) => weapon === id))
  return (
    <li className={styles.weapon}>
      <div className={styles.slot}>
        <Sprite name={`weapon_${id}`} />
      </div>
      <div className={styles.details}>
        <h2>
          <button
            type="button"
            className={styles.pick}
            aria-pressed={chosen}
            onClick={() => forgeEverywhere(id)}
          >
            {t(`weapon.${id}`)}
          </button>
        </h2>
        <p className={styles.stats}>
          <span className={styles.level}>{t('forge.level', { value: level })}</span>
          <span className={styles.gain}>{t('forge.gain', { value: gain })}</span>
        </p>
      </div>
      <button
        type="button"
        className={styles.buy}
        disabled={!affordable}
        onClick={() => dispatch({ type: 'buy', purchase })}
      >
        <span className="sr-only">{t('forge.upgrade', { weapon: t(`weapon.${id}`) })}</span>
        <Sprite name="ui_coin" />
        <span className={cost < 10_000 ? undefined : styles.long}>
          {t('price', { value: cost })}
        </span>
      </button>
      {chosen && <Recipe id={id} />}
      <Batches weapon={id} />
    </li>
  )
}

export function LockedWeaponRow({ id }: { id: WeaponId }) {
  const { t } = useTranslation()
  return (
    <li className={styles.weapon}>
      <div className={styles.slot}>
        <Sprite name="icon_lock" />
      </div>
      <div className={styles.details}>
        <h2>{t(`weapon.${id}`)}</h2>
        <p className={`${styles.stats} ${styles.level}`}>
          {t('forge.unlockAt', { value: WEAPONS[id].unlockAt })}
        </p>
      </div>
    </li>
  )
}

/** Matériaux d'une arme. Celui qui manque s'affiche avec le stock : « 1/3 bois ». */
function Recipe({ id }: { id: WeaponId }) {
  const { t } = useTranslation()
  const owned = useGame(
    useShallow((game) =>
      recipeOf(id).map(([material, need]) =>
        Math.min(need, Math.floor(game.materials[material].stock)),
      ),
    ),
  )
  const parts = recipeOf(id).map(([material, need], i) =>
    t(`amount.${material}`, { amount: owned[i] === need ? need : `${owned[i]}/${need}` }),
  )
  return <p className={styles.recipe}>{parts.join(', ')}</p>
}

function Batches({ weapon }: { weapon: WeaponId }) {
  const stations = useGame(
    useShallow((game) =>
      game.stations.flatMap(({ batch }, station) => (batch?.weapon === weapon ? [station] : [])),
    ),
  )
  return (
    <div className={styles.batches}>
      {stations.map((station) => (
        <Batch key={station} station={station} />
      ))}
    </div>
  )
}

function Batch({ station }: { station: number }) {
  const { t } = useTranslation()
  const batch = useGame((game) => game.stations[station]?.batch)
  if (!batch) return null
  const { duration } = WEAPONS[batch.weapon]
  const done = duration - batch.ticksLeft
  return (
    <div
      role="progressbar"
      aria-label={t('forge.progress')}
      aria-valuemax={duration}
      aria-valuenow={done}
      className={styles.batch}
    >
      {/* Vise la fin du tick en cours, atteinte par la transition. `key` : repart de zéro. */}
      <div key={batch.number} style={{ '--progress': (done + 1) / duration }} />
    </div>
  )
}
