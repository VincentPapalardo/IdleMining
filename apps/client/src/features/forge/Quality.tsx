import { QUALITIES, QUALITY_IDS, type QualityId } from '@forge/game'
import { useTranslation } from 'react-i18next'
import styles from './Quality.module.css'

/** Cadre autour du dessin de l'arme : sa couleur et ses points disent la qualité. */
export function QualityFrame({ quality }: { quality: QualityId }) {
  const { t } = useTranslation()
  return (
    <>
      <span className="sr-only">{t('forge.lastBatch', { quality: t(`quality.${quality}`) })}</span>
      <span className={styles.frame} data-quality={quality} aria-hidden="true">
        {QUALITY_IDS.slice(0, QUALITY_IDS.indexOf(quality) + 1).map((id) => (
          <span key={id} />
        ))}
      </span>
    </>
  )
}

/** Effet de la qualité sur le prix. Rien pour la commune, qui se vend au prix de base. */
export function QualityMultiplier({ quality }: { quality: QualityId }) {
  const { t } = useTranslation()
  const value = QUALITIES[quality].priceMultiplier
  if (value === 1) return null
  return (
    <span className={styles.multiplier} data-quality={quality} aria-hidden="true">
      {t('forge.multiplier', { value })}
    </span>
  )
}
