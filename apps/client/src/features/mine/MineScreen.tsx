import {
  MATERIAL_IDS,
  MATERIALS,
  type MaterialId,
  MILESTONES,
  mineRate,
  purchaseGain,
} from '@forge/game'
import { useTranslation } from 'react-i18next'
import { useGame } from '../../game/index.ts'
import { MaterialCards } from '../../ui/MaterialCards.tsx'
import panels from '../../ui/panels.module.css'
import { Level, LockedRow, UpgradeRow } from '../../ui/UpgradeRow.tsx'
import { useVisible } from '../../ui/useVisible.ts'

export function MineScreen() {
  const { t } = useTranslation()
  const mines = useVisible(MATERIAL_IDS, MATERIALS)
  return (
    <>
      <MaterialCards />
      <ul className={panels.rows}>
        {mines.map(({ id, locked }) =>
          locked ? (
            <LockedRow key={id} name={t(`material.${id}`)} unlockAt={MATERIALS[id].unlockAt} />
          ) : (
            <MineRow key={id} id={id} />
          ),
        )}
      </ul>
    </>
  )
}

function MineRow({ id }: { id: MaterialId }) {
  const { t } = useTranslation()
  const purchase = { kind: 'mine', material: id } as const
  const level = useGame((game) => game.materials[id].mineLevel)
  const income = useGame((game) => purchaseGain(game, purchase))
  const milestone = MILESTONES.find((step) => step > level)
  const added = mineRate(id, level + 1) - mineRate(id, level)
  return (
    <UpgradeRow
      sprite={`mine_${id}`}
      name={t(`material.${id}`)}
      stats={
        <>
          <Level value={level} />
          <span>{t('row.gain', { value: added })}</span>
        </>
      }
      purchase={purchase}
    >
      <p className={panels.note}>
        <span>{milestone && t('mine.doubles', { level: milestone })}</span>
        {/* Seule la mine qui freine la forge ajoute un revenu : c'est elle qu'il faut acheter. */}
        {income > 0 && <span className={panels.gain}>{t('header.income', { value: income })}</span>}
      </p>
    </UpgradeRow>
  )
}
