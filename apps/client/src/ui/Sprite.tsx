import sheetUrl from '../generated/sprites.png'
import { SHEET, SPRITES, type SpriteName } from '../generated/sprites.ts'
import styles from './Sprite.module.css'

const SIZE = 32

/** Purement décoratif : le texte voisin porte l'information. `scale` doit rester entier. */
export function Sprite({ name, scale }: { name: SpriteName; scale: 1 | 2 | 3 | 4 }) {
  const { x, y } = SPRITES[name]
  return (
    <span
      aria-hidden="true"
      className={styles.sprite}
      style={{
        width: SIZE * scale,
        height: SIZE * scale,
        backgroundImage: `url(${sheetUrl})`,
        backgroundSize: `${SHEET.width * scale}px ${SHEET.height * scale}px`,
        backgroundPosition: `${-x * scale}px ${-y * scale}px`,
      }}
    />
  )
}
