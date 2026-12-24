import { useTranslation } from 'react-i18next'
import styles from './App.module.css'
import { DEMO } from './demo.ts'
import { ForgeScreen } from './features/forge/ForgeScreen.tsx'
import { Sprite } from './ui/Sprite.tsx'

const TABS = ['mine', 'forge', 'shop', 'codex'] as const

export function App() {
  const { t } = useTranslation()
  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <p className={styles.coins}>
          <Sprite name="ui_coin" />
          <span className={styles.value}>{t('number', { value: DEMO.coins })}</span>
          <span className="sr-only">{t('header.coins')}</span>
        </p>
        <p className={`${styles.value} ${styles.income}`}>
          {t('header.income', { value: DEMO.income })}
        </p>
      </header>
      <main>
        <ForgeScreen materials={DEMO.materials} weapons={DEMO.weapons} />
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
