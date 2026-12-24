import { MATERIAL_IDS, type MaterialId, mineRate, type WeaponId } from '@forge/game'
import { useTranslation } from 'react-i18next'
import { useGame } from '../../game/index.ts'
import { Sprite } from '../../ui/Sprite.tsx'
import { ForgeScene } from './ForgeScene.tsx'
import styles from './ForgeScreen.module.css'

export type ForgeView = {
  weapons: { id: WeaponId; level: number; gain: number; cost: number }[]
}

export function ForgeScreen({ weapons }: ForgeView) {
  const { t } = useTranslation()
  return (
    <>
      <ForgeScene />
      <ul className={styles.materials}>
        {MATERIAL_IDS.map((id) => (
          <Material key={id} id={id} />
        ))}
      </ul>
      <ul className={styles.weapons}>
        {weapons.map(({ id, level, gain, cost }) => (
          <li key={id} className={styles.weapon}>
            <div className={styles.slot}>
              <Sprite name={`weapon_${id}`} />
            </div>
            <div className={styles.details}>
              <h2>{t(`weapon.${id}`)}</h2>
              <p className={styles.stats}>
                <span className={styles.level}>{t('forge.level', { value: level })}</span>
                <span className={styles.gain}>{t('forge.gain', { value: gain })}</span>
              </p>
            </div>
            <button type="button" className={styles.buy}>
              <span className="sr-only">{t('forge.upgrade', { weapon: t(`weapon.${id}`) })}</span>
              <Sprite name="ui_coin" />
              {t('number', { value: cost })}
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

function Material({ id }: { id: MaterialId }) {
  const { t } = useTranslation()
  const stock = useGame((game) => Math.floor(game.materials[id].stock))
  const rate = useGame((game) => mineRate(id, game.materials[id].mineLevel))
  return (
    <li className={styles.material}>
      <Sprite name={`mat_${id}`} />
      <span className="sr-only">{t(`material.${id}`)}</span>
      <span>{t('number', { value: stock })}</span>
      <span className={styles.rate}>{t('rate', { value: rate })}</span>
    </li>
  )
}
