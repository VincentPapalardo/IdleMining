import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    lib: { entry: 'src/index.ts', formats: ['es'], fileName: () => 'game.js' },
    outDir: '../../supabase/functions/_shared',
    // Le dossier contiendra aussi du code écrit à la main.
    emptyOutDir: false,
    minify: false,
  },
})
