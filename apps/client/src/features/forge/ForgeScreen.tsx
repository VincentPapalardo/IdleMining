import { inventoryValue, MATERIAL_IDS, MATERIALS, WEAPON_IDS, WEAPONS } from '@forge/game'
import { useTranslation } from 'react-i18next'
import { dispatch, useGame } from '../../game/index.ts'
import { Sprite } from '../../ui/Sprite.tsx'
import { ForgeScene } from './ForgeScene.tsx'
import styles from './ForgeScreen.module.css'
import { MaterialCard } from './MaterialCard.tsx'
import { LockedWeaponRow, WeaponRow } from './WeaponRow.tsx'

/** Contenus débloqués, plus le suivant comme objectif. `ids` est rangé par ordre de déblocage. */
function useVisible<T extends string>(ids: T[], content: Record<T, { unlockAt: number }>) {
  const unlocked = useGame(
    ({ totalEarned }) => ids.filter((id) => totalEarned >= content[id].unlockAt).length,
  )
  return ids.slice(0, unlocked + 1).map((id, i) => ({ id, locked: i >= unlocked }))
}

export function ForgeScreen() {
  const materials = useVisible(MATERIAL_IDS, MATERIALS)
  const weapons = useVisible(WEAPON_IDS, WEAPONS)
  return (
    <>
      <ForgeScene />
      <ul className={styles.materials}>
        {materials.map(({ id, locked }) => (
          <MaterialCard key={id} id={id} unlockAt={locked ? MATERIALS[id].unlockAt : null} />
        ))}
      </ul>
      <SellButton />
      <ul className={styles.weapons}>
        {weapons.map(({ id, locked }) =>
          locked ? <LockedWeaponRow key={id} id={id} /> : <WeaponRow key={id} id={id} />,
        )}
      </ul>
    </>
  )
}

/** Disparaît avec le vendeur, qui vend chaque fournée dès qu'elle est finie. */
function SellButton() {
  const { t } = useTranslation()
  const seller = useGame((game) => game.employees.seller)
  const value = useGame(inventoryValue)
  const count = useGame(({ weapons }) =>
    Object.values(weapons)
      .flatMap(({ inventory }) => Object.values(inventory))
      .reduce((sum, quantity) => sum + quantity, 0),
  )
  if (seller) return null
  return (
    <button
      type="button"
      className={`${styles.buy} ${styles.sell}`}
      disabled={count === 0}
      onClick={() => dispatch({ type: 'sell' })}
    >
      {t('forge.sell', { count })}
      {count > 0 && (
        <>
          <Sprite name="ui_coin" />
          {t('short', { value })}
        </>
      )}
    </button>
  )
}
