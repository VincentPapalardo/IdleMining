import type { ReactNode } from 'react'
import { useGame } from '../../game/index.ts'
import { Sprite } from '../../ui/Sprite.tsx'
import styles from './ForgeScene.module.css'

const FIRE = ['scene_furnace_0', 'scene_furnace_1', 'scene_furnace_2', 'scene_furnace_3'] as const
const SMITH = ['forge_smith_0', 'forge_smith_1', 'forge_smith_2', 'forge_smith_3'] as const

/** Départ et couleur de chaque étincelle, puis son déplacement par image, en pixels de sprite. */
const SPARKS = [
  { x: 74, y: 76, dx: -3, dy: -5, color: '#ffe07a' },
  { x: 78, y: 78, dx: 2, dy: -7, color: '#ffe07a' },
  { x: 69, y: 79, dx: -3, dy: -4, color: '#ff9a3c' },
  { x: 84, y: 79, dx: 4, dy: -4, color: '#ff9a3c' },
]

function Layer({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <div className={styles.layer} style={{ '--x': x, '--y': y }}>
      {children}
    </div>
  )
}

/** Positions et ordre d'empilement : « Scène de la forge » dans docs/ART_DIRECTION.md. */
export function ForgeScene() {
  const working = useGame((game) => game.stations.some(({ batch }) => batch !== null))
  return (
    <div className={styles.frame} aria-hidden="true">
      <div className={styles.scene}>
        <Layer x={0} y={0}>
          <Sprite name="scene_forge_bg" />
        </Layer>
        <Layer x={112} y={2}>
          <Sprite name="scene_furnace_0" frames={FIRE} className={styles.fire} />
        </Layer>
        <Layer x={44} y={14}>
          <Sprite name="weapon_sword" />
        </Layer>
        <Layer x={76} y={14}>
          <Sprite name="weapon_axe" />
        </Layer>
        <Layer x={8} y={66}>
          <Sprite name="forge_shelf" />
        </Layer>
        <Layer x={57} y={84}>
          <Sprite name="scene_anvil" />
        </Layer>
        {working && (
          <Layer x={67} y={81}>
            <Sprite name="scene_hot_ingot" />
          </Layer>
        )}
        <Layer x={77} y={68}>
          <Sprite
            name="forge_smith_0"
            frames={SMITH}
            className={working ? styles.smith : undefined}
          />
        </Layer>
        {working &&
          SPARKS.map(({ x, y, dx, dy, color }) => (
            <Layer key={x} x={x} y={y}>
              <div className={styles.spark} style={{ '--dx': dx, '--dy': dy, '--color': color }} />
            </Layer>
          ))}
      </div>
    </div>
  )
}
