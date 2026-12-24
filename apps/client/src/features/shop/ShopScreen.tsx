import { MAX_STATIONS, purchaseGain } from '@forge/game'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useGame } from '../../game/index.ts'
import panels from '../../ui/panels.module.css'
import { Level, UpgradeRow } from '../../ui/UpgradeRow.tsx'

export function ShopScreen() {
  const { t } = useTranslation()
  const anvilLevel = useGame((game) => game.anvilLevel)
  const stations = useGame((game) => game.stations.length)
  return (
    <ul className={`${panels.rows} ${panels.first}`}>
      <EmployeeRow kind="seller" sprite="staff_vendor" />
      <EmployeeRow kind="apprentice" sprite="staff_apprentice" />
      <UpgradeRow
        sprite="forge_anvil"
        name={t('shop.anvil.name')}
        stats={
          <>
            <Level value={anvilLevel} />
            <span>{t('shop.anvil.gain')}</span>
          </>
        }
        purchase={{ kind: 'anvil' }}
      >
        <Effect kind="anvil">{t('shop.anvil.effect')}</Effect>
      </UpgradeRow>
      <UpgradeRow
        sprite="forge_hearth_0"
        name={t('shop.station.name')}
        stats={
          <span className={panels.level}>
            {t('shop.station.owned', { owned: stations, max: MAX_STATIONS })}
          </span>
        }
        purchase={{ kind: 'station' }}
        soldOut={t('shop.station.max')}
      >
        {stations < MAX_STATIONS && <Effect kind="station">{t('shop.station.effect')}</Effect>}
      </UpgradeRow>
    </ul>
  )
}

type EmployeeRowProps = {
  kind: 'seller' | 'apprentice'
  sprite: 'staff_vendor' | 'staff_apprentice'
}

/** Le revenu affiché suppose déjà vente et relance : un employé évite des clics, sans l'augmenter. */
function EmployeeRow({ kind, sprite }: EmployeeRowProps) {
  const { t } = useTranslation()
  const name = t(`shop.${kind}.name`)
  return (
    <UpgradeRow
      sprite={sprite}
      name={name}
      purchase={{ kind }}
      buyLabel={t('shop.hire', { name })}
      soldOut={t('shop.hired')}
    >
      <p className={panels.note}>{t(`shop.${kind}.effect`)}</p>
    </UpgradeRow>
  )
}

/** Effet d'un achat, avec le revenu ajouté si les mines fournissent assez de matériaux. */
function Effect({ kind, children }: { kind: 'anvil' | 'station'; children: ReactNode }) {
  const { t } = useTranslation()
  const income = useGame((game) => purchaseGain(game, { kind }))
  if (income === 0) return <p className={panels.note}>{t('shop.needMines')}</p>
  return (
    <p className={panels.note}>
      <span>{children}</span>
      <span className={panels.gain}>{t('header.income', { value: income })}</span>
    </p>
  )
}
