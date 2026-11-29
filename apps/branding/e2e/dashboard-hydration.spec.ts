import { describeOperatorDashboardHydration } from '../../comments/e2e/support/operatorDashboardHydration'

/**
 * Dashboard von branding.supply: keine Abweichung zwischen Server- und
 * Browser-Fassung (FE-003, Q15; BT1 g, 2026-11-29).
 *
 * Jede Seite der Seitenleiste des Betreibers wird frisch vom Server geladen;
 * die Konsole muss ohne „Hydration" und ohne „Failed to resolve component"
 * bleiben. Läuft nachts auf der Bühne (`pnpm buehne e2e --branding-port N`),
 * als Wegwerf-Konto mit Label `admin` im Projekt `branding`. Nur lesend; der
 * Server läuft dort mit gestellten Antworten, keine Seite ruft eine echte KI.
 *
 * Fest erwartet: die vier Seiten, die am 2026-11-21 dieselbe Korrektur
 * bekamen wie die Seiten des Befunds (`isFetchLoading`), aber nie im Browser
 * gemessen wurden — Erstgespräche, Warteliste, Freischaltungen (brand) und
 * der Radar (insights).
 */
describeOperatorDashboardHydration({
  title: 'branding.supply: Dashboard ohne Abweichung zwischen Server und Browser (Q15)',
  mustContain: ['/dashboard/intro-calls', '/dashboard/waitlist', '/dashboard/brand-unlocks'],
  minLinks: 8,
  // Punkte mit Unterpunkten (Insights, Themes) stehen eingeklappt nicht als
  // Link in der Seitenleiste. Ihre Seiten deshalb hier fest, abgeschrieben aus
  // `packages/insights/app/app.config.ts` und `packages/themes/app/app.config.ts`.
  extraFreshLoads: [
    '/dashboard/themes',
    '/dashboard/themes/fonts',
    '/dashboard/insights',
    '/dashboard/insights/brands',
    '/dashboard/insights/corrections',
    '/dashboard/insights/radar',
    '/dashboard/insights/finds',
    '/dashboard/insights/channels',
  ],
})
