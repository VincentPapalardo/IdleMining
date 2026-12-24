import { SHEET_WIDTH, SPRITES, type SpriteName } from '../generated/sprites.ts'
import styles from './Sprite.module.css'

type Props = {
  name: SpriteName
  /** Images d'une animation, lues par les `@keyframes` dans `--frame-0`, `--frame-1`, etc. */
  frames?: readonly SpriteName[]
  className?: string | undefined
}

const offset = (name: SpriteName) =>
  `calc(${-SPRITES[name].x} * var(--px)) calc(${-SPRITES[name].y} * var(--px))`

/** Purement décoratif : le texte voisin porte l'information. */
export function Sprite({ name, frames = [], className = '' }: Props) {
  const { width, height } = SPRITES[name]
  return (
    <span
      aria-hidden="true"
      className={`${styles.sprite} ${className}`}
      style={{
        '--width': width,
        '--height': height,
        '--sheet-width': SHEET_WIDTH,
        '--offset': offset(name),
        ...Object.fromEntries(frames.map((frame, i) => [`--frame-${i}`, offset(frame)])),
      }}
    />
  )
}
