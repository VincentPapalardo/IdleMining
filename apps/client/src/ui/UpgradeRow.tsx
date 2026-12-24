import { type Purchase, purchaseCost } from '@forge/game'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { dispatch, useGame } from '../game/index.ts'
import type { SpriteName } from '../generated/sprites.ts'
import styles from './panels.module.css'
import { Sprite } from './Sprite.tsx'

type UpgradeRowProps = {
  sprite: SpriteName
  /** Par-dessus le dessin. */
  frame?: ReactNode
  name: string
  /** Remplace le nom s'il doit être un bouton. */
  title?: ReactNode
  /** Sous le nom : le niveau, et l'effet du suivant avant l'achat. */
  stats?: ReactNode
  purchase: Purchase
  /** Pour les lecteurs d'écran, qui ne voient pas la ligne. */
  buyLabel?: string
  /** Remplace le bouton quand il n'y a plus rien à acheter. */
  soldOut?: string
  children?: ReactNode
}

export function UpgradeRow(props: UpgradeRowProps) {
  const { sprite, frame, name, title = name, stats, purchase, buyLabel, soldOut, children } = props
  const { t } = useTranslation()
  const cost = useGame((game) => purchaseCost(game, purchase))
  const affordable = useGame((game) => cost !== null && game.coins >= cost)
  return (
    <li className={styles.row}>
      <div className={styles.slot}>
        <Sprite name={sprite} />
        {frame}
      </div>
      <div className={styles.details}>
        <h2>{title}</h2>
        {stats && <p className={styles.stats}>{stats}</p>}
      </div>
      {cost === null ? (
        <p className={styles.soldOut}>{soldOut}</p>
      ) : (
        <button
          type="button"
          className={styles.buy}
          disabled={!affordable}
          onClick={() => dispatch({ type: 'buy', purchase })}
        >
          <span className="sr-only">{buyLabel ?? t('row.upgrade', { name })}</span>
          <Sprite name="ui_coin" />
          <span className={cost < 10_000 ? undefined : styles.long}>
            {t('price', { value: cost })}
          </span>
        </button>
      )}
      {children}
    </li>
  )
}

export function Level({ value }: { value: number }) {
  const { t } = useTranslation()
  return <span className={styles.level}>{t('row.level', { value })}</span>
}

export function LockedRow({ name, unlockAt }: { name: string; unlockAt: number }) {
  const { t } = useTranslation()
  return (
    <li className={styles.row}>
      <div className={styles.slot}>
        <Sprite name="icon_lock" />
      </div>
      <div className={styles.details}>
        <h2>{name}</h2>
        <p className={`${styles.stats} ${styles.level}`}>
          {t('row.unlockAt', { value: unlockAt })}
        </p>
      </div>
    </li>
  )
}
