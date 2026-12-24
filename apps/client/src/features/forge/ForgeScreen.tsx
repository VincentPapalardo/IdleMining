import { inventoryValue, WEAPON_IDS, WEAPONS } from '@forge/game'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { dispatch, useGame } from '../../game/index.ts'
import { MaterialCards } from '../../ui/MaterialCards.tsx'
import panels from '../../ui/panels.module.css'
import { Sprite } from '../../ui/Sprite.tsx'
import { LockedRow } from '../../ui/UpgradeRow.tsx'
import { useVisible } from '../../ui/useVisible.ts'
import { ForgeScene } from './ForgeScene.tsx'
import { StationPicker } from './StationPicker.tsx'
import { WeaponRow } from './WeaponRow.tsx'

export function ForgeScreen() {
  const { t } = useTranslation()
  const weapons = useVisible(WEAPON_IDS, WEAPONS)
  const [station, setStation] = useState<number | null>(null)
  return (
    <>
      <ForgeScene />
      <MaterialCards />
      <SellButton />
      <StationPicker selected={station} onSelect={setStation} />
      <ul className={panels.rows}>
        {weapons.map(({ id, locked }) =>
          locked ? (
            <LockedRow key={id} name={t(`weapon.${id}`)} unlockAt={WEAPONS[id].unlockAt} />
          ) : (
            <WeaponRow key={id} id={id} station={station} />
          ),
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
      className={`${panels.buy} ${panels.buyWide}`}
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
