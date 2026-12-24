import { useTranslation } from 'react-i18next'
import styles from './App.module.css'
import { Sprite } from './ui/Sprite.tsx'

export function App() {
  const { t } = useTranslation()
  return (
    <main className={styles.app}>
      <h1>{t('app.title')}</h1>
      <Sprite name="anvil" scale={4} />
      <p>{t('app.underConstruction')}</p>
    </main>
  )
}
