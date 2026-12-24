import { type MaterialId, mineRate } from '@forge/game'
import { useTranslation } from 'react-i18next'
import { dispatch, useGame } from '../../game/index.ts'
import { Sprite } from '../../ui/Sprite.tsx'
import { useRisingNumber } from '../../ui/useRisingNumber.ts'
import styles from './ForgeScreen.module.css'

/** Un clic récolte à la main. `unlockAt` : écus à gagner si le matériau est encore verrouillé. */
export function MaterialCard({ id, unlockAt }: { id: MaterialId; unlockAt: number | null }) {
  const { t } = useTranslation()
  return (
    <li>
      <button
        type="button"
        className={styles.material}
        disabled={unlockAt !== null}
        onClick={() => dispatch({ type: 'mine', material: id, clicks: 1 })}
      >
        <Sprite name={unlockAt === null ? `mat_${id}` : 'icon_lock'} />
        <span className="sr-only">
          {t(unlockAt === null ? 'forge.harvest' : 'forge.locked', { name: t(`material.${id}`) })}
        </span>
        {unlockAt === null ? (
          <Stock id={id} />
        ) : (
          <>
            <span>{t('number', { value: unlockAt })}</span>
            <span className={styles.rate}>{t('header.coins')}</span>
          </>
        )}
      </button>
    </li>
  )
}

function Stock({ id }: { id: MaterialId }) {
  const { t } = useTranslation()
  const stock = useRisingNumber((game) => game.materials[id].stock)
  const rate = useGame((game) => mineRate(id, game.materials[id].mineLevel))
  // Un clic donne 0,4 : sans décimale, les premiers clics sembleraient sans effet.
  const shown = stock < 10 ? Math.floor(stock * 10) / 10 : Math.floor(stock)
  const rateClass = rate < 1_000 ? styles.rate : `${styles.rate} ${styles.wide}`
  return (
    <>
      <span className={shown < 1_000 ? undefined : styles.long}>
        {t('stock', { value: shown })}
      </span>
      <span className={rateClass}>{t('rate', { value: rate })}</span>
    </>
  )
}
