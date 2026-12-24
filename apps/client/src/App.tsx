import { incomePerSecond } from '@forge/game'
import { useTranslation } from 'react-i18next'
import styles from './App.module.css'
import { DEMO } from './demo.ts'
import { ForgeScreen } from './features/forge/ForgeScreen.tsx'
import { useGame, useSession } from './game/index.ts'
import { Sprite } from './ui/Sprite.tsx'
import { useRisingNumber } from './ui/useRisingNumber.ts'

const TABS = ['mine', 'forge', 'shop', 'codex'] as const

export function App() {
  const { t } = useTranslation()
  const status = useSession((session) => session.status)
  const saveFailed = useSession((session) => session.saveFailed)
  if (status === 'loading') return null
  if (status !== 'playing') {
    return (
      <main className={styles.notice}>
        <h1>{t(`notice.${status}.title`)}</h1>
        <p>{t(`notice.${status}.text`)}</p>
      </main>
    )
  }
  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <Coins />
        <Income />
      </header>
      <main>
        {saveFailed && (
          <p role="alert" className={styles.alert}>
            {t('notice.saveFailed')}
          </p>
        )}
        <ForgeScreen weapons={DEMO.weapons} />
      </main>
      <nav className={styles.tabs}>
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            className={styles.tab}
            // Les autres écrans n'existent pas encore.
            disabled={tab !== 'forge'}
            aria-current={tab === 'forge' ? 'page' : undefined}
          >
            {t(`tab.${tab}`)}
          </button>
        ))}
      </nav>
    </div>
  )
}

function Coins() {
  const { t } = useTranslation()
  const coins = useRisingNumber((game) => game.coins)
  return (
    <p className={styles.coins}>
      <Sprite name="ui_coin" />
      <span className={styles.value}>{t('number', { value: Math.floor(coins) })}</span>
      <span className="sr-only">{t('header.coins')}</span>
    </p>
  )
}

function Income() {
  const { t } = useTranslation()
  const income = useGame((game) => incomePerSecond(game))
  return (
    <p className={`${styles.value} ${styles.income}`}>{t('header.income', { value: income })}</p>
  )
}
