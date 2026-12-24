import '@fontsource/jersey-10/latin-400.css'
import './global.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { startGame } from './game/index.ts'
import { initI18n } from './i18n/index.ts'
import { pauseAnimationsWhenHidden, trackSpriteScale } from './ui/display.ts'

trackSpriteScale()
pauseAnimationsWhenHidden()
await initI18n(navigator.languages)
startGame()

const root = document.getElementById('root')
if (!root) throw new Error('#root is missing from index.html')
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
