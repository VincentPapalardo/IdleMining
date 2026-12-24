import { type Purchase, purchaseCost } from '@forge/game'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { dispatch, useGame } from '../game/index.ts'
import type { SpriteName } from '../generated/sprites.ts'
import styles from './panels.module.css'
import { Sprite } from './Sprite.tsx'

type UpgradeRowProps = {
  sprite: SpriteName
  name: string
  /** Remplace le nom s'il doit être un bouton. */
  title?: ReactNode
  level: number
  /** Effet du prochain niveau, affiché avant l'achat. */
  gain: ReactNode
  purchase: Purchase
  children?: ReactNode
}

export function UpgradeRow(props: UpgradeRowProps) {
  const { sprite, name, title = name, level, gain, purchase, children } = props
  const { t } = useTranslation()
  const cost = useGame((game) => purchaseCost(game, purchase) ?? 0)
  const affordable = useGame((game) => game.coins >= cost)
  return (
    <li className={styles.row}>
      <div className={styles.slot}>
        <Sprite name={sprite} />
      </div>
      <div className={styles.details}>
        <h2>{title}</h2>
        <p className={styles.stats}>
          <span className={styles.level}>{t('row.level', { value: level })}</span>
          {gain}
        </p>
      </div>
      <button
        type="button"
        className={styles.buy}
        disabled={!affordable}
        onClick={() => dispatch({ type: 'buy', purchase })}
      >
        <span className="sr-only">{t('row.upgrade', { name })}</span>
        <Sprite name="ui_coin" />
        <span className={cost < 10_000 ? undefined : styles.long}>
          {t('price', { value: cost })}
        </span>
      </button>
      {children}
    </li>
  )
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
