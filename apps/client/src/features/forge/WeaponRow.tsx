import { lastQuality, purchaseGain, recipeOf, WEAPONS, type WeaponId } from '@forge/game'
import { useTranslation } from 'react-i18next'
import { useShallow } from 'zustand/shallow'
import { forgeWeapon, useGame } from '../../game/index.ts'
import panels from '../../ui/panels.module.css'
import { Level, UpgradeRow } from '../../ui/UpgradeRow.tsx'
import styles from './ForgeScreen.module.css'
import { QualityFrame, QualityMultiplier } from './Quality.tsx'

/** `station` : le poste qui reçoit l'arme, ou `null` pour tous. */
export function WeaponRow({ id, station }: { id: WeaponId; station: number | null }) {
  const { t } = useTranslation()
  const purchase = { kind: 'mastery', weapon: id } as const
  const level = useGame((game) => game.weapons[id].mastery)
  const quality = useGame((game) => lastQuality(game, id))
  const gain = useGame((game) => purchaseGain(game, purchase))
  const chosen = useGame((game) =>
    game.stations.some(({ weapon }, i) => weapon === id && (station === null || station === i)),
  )
  const name = t(`weapon.${id}`)
  return (
    <UpgradeRow
      sprite={`weapon_${id}`}
      frame={quality && <QualityFrame quality={quality} />}
      name={name}
      title={
        <>
          <button
            type="button"
            className={styles.pick}
            aria-pressed={chosen}
            onClick={() => forgeWeapon(id, station)}
          >
            {name}
          </button>
          {quality && <QualityMultiplier quality={quality} />}
        </>
      }
      stats={
        <>
          <Level value={level} />
          <span className={panels.gain}>{t('row.gain', { value: gain })}</span>
        </>
      }
      purchase={purchase}
    >
      {chosen && <Recipe id={id} />}
      <Batches weapon={id} />
    </UpgradeRow>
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
  return <p className={panels.note}>{parts.join(', ')}</p>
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
