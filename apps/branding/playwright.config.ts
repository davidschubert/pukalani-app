import { defineConfig, devices } from '@playwright/test'

/**
 * E2E für branding.supply (Port 3010) — Muster von apps/portfolio (BT1 g,
 * 2026-11-29).
 *
 * Kein `channel` ⇒ Playwrights GEBÜNDELTES Chromium (Grund wie in
 * apps/comments: System-Chrome weckt auf macOS den GoogleUpdater, der Worker
 * endet nie). In der CI läuft die Suite nachts auf der Bühne
 * (`pnpm buehne e2e --branding-port N`): dort steht der Server schon,
 * `PW_EXTERNAL_SERVER=1` lässt Playwright keinen eigenen starten, und
 * Chromium kommt aus dem Install-Schritt in `buehne.yml`.
 */
const baseURL = process.env.PW_BASE_URL ?? 'http://localhost:3010'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // Der Dev-Server kompiliert jede Seite beim ersten Zugriff (wie apps/portfolio).
  timeout: 90_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL,
    locale: 'en-US',
    trace: 'on-first-retry',
  },
  projects: [
    // Kein `channel` ⇒ gebündeltes Chromium (siehe Kopfkommentar).
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: process.env.PW_EXTERNAL_SERVER
    ? undefined
    : {
        command: 'pnpm dev',
        url: baseURL,
        reuseExistingServer: true,
        timeout: 120_000,
      },
})
