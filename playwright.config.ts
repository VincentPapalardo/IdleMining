import { defineConfig } from '@playwright/test'

const PORT = 4173
const viewport = { width: 360, height: 640 }

export default defineConfig({
  testDir: 'apps/client/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: `http://localhost:${PORT}`, viewport, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: {
    command: `yarn build:server && yarn build && yarn workspace @forge/client vite preview --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: false,
  },
})
