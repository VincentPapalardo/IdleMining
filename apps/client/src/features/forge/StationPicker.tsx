import { useTranslation } from 'react-i18next'
import { useShallow } from 'zustand/shallow'
import { useGame } from '../../game/index.ts'
import { Sprite } from '../../ui/Sprite.tsx'
import styles from './ForgeScreen.module.css'

type Props = {
  /** Poste qui recevra la prochaine arme choisie, ou `null` pour tous. */
  selected: number | null
  onSelect: (station: number | null) => void
}

export function StationPicker({ selected, onSelect }: Props) {
  const { t } = useTranslation()
  const weapons = useGame(useShallow((game) => game.stations.map(({ weapon }) => weapon)))
  if (weapons.length === 1) return null
  return (
    <section className={styles.picker}>
      <ol className={styles.stations}>
        {weapons.map((weapon, station) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: un poste n'a pas d'autre identité que son rang.
          <li key={station}>
            <button
              type="button"
              className={styles.station}
              aria-pressed={station === selected}
              aria-label={t('forge.station', {
                number: station + 1,
                weapon: weapon ? t(`weapon.${weapon}`) : t('forge.idle'),
              })}
              onClick={() => onSelect(station === selected ? null : station)}
            >
              <Sprite name={weapon ? `weapon_${weapon}` : 'forge_hearth_0'} />
            </button>
          </li>
        ))}
      </ol>
      <p>
        {selected === null
          ? t('forge.forAllStations')
          : t('forge.forStation', { number: selected + 1 })}
      </p>
    </section>
  )
}
