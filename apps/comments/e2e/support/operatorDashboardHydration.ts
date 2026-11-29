import { expect, test } from '@playwright/test'
import { Client, ID, Users } from 'node-appwrite'
import { expectNoMismatchOnFreshLoad } from './hydration'

/**
 * Der Seitenlauf gegen Abweichungen (Q15) für ein Dashboard, das nur ein
 * BETREIBER sieht — die Betreiber-App (`apps/control`) und branding.supply
 * (`apps/branding`), BT1 (g). Beide Apps rufen diese Hilfe aus ihrer eigenen
 * E2E-Datei; die Regel, was als Abweichung zählt, steht in `hydration.ts`.
 *
 * DAS KONTO: ein Wegwerf-Konto im Projekt der App, angelegt mit dem
 * Laufzeit-Schlüssel, Label `admin` (der Betreiber), Sitzung server-seitig —
 * kein Passwort wird getippt. Am Ende wird es gelöscht. Derselbe Weg wie in
 * `dashboard-landmarks.spec.ts`.
 *
 * DIE ERWARTUNG steht fest in der aufrufenden Datei (`mustContain`: Adressen,
 * die in der Seitenleiste stehen MÜSSEN) und kommt nicht aus der Seite, die
 * geprüft wird. Ohne sie sähe ein Lauf mit leerer Seitenleiste grün aus.
 *
 * Die Variablen setzt `pnpm buehne e2e` (`scripts/buehne/e2e.mjs`) aus der
 * Env-Datei der App: `PW_APPWRITE_ENDPOINT`, `PW_APPWRITE_PROJECT`,
 * `PW_APPWRITE_KEY`. Ohne sie überspringt sich der Test — auf der Bühne zählt
 * das als rot.
 */
export interface OperatorDashboardRun {
  /** Titel des Tests. */
  title: string
  /** Adressen, die in der Seitenleiste des Betreibers stehen müssen. */
  mustContain: string[]
  /** Mindestzahl Punkte in der Seitenleiste. */
  minLinks: number
  /** Seiten ohne eigenen Punkt in der Seitenleiste, die trotzdem frisch geladen werden. */
  extraFreshLoads?: string[]
}

const SIDEBAR_LINKS = '[role="complementary"] nav a[href*="/dashboard"]'

export function describeOperatorDashboardHydration(run: OperatorDashboardRun): void {
  const endpoint = process.env.PW_APPWRITE_ENDPOINT
  const projectId = process.env.PW_APPWRITE_PROJECT
  const apiKey = process.env.PW_APPWRITE_KEY
  const configured = Boolean(endpoint && projectId && apiKey)

  test.describe(run.title, () => {
    test.skip(!configured, 'PW_APPWRITE_ENDPOINT/PROJECT/KEY nicht gesetzt — `pnpm buehne e2e` setzt sie.')
    test.use({ viewport: { width: 1280, height: 900 } })

    let users: Users
    let userId = ''
    let secret = ''

    test.beforeAll(async () => {
      users = new Users(new Client().setEndpoint(endpoint!).setProject(projectId!).setKey(apiKey!))
      const user = await users.create({ userId: ID.unique(), email: `e2e-bt1g-${ID.unique()}@example.test`, name: 'E2E BT1 g' })
      userId = user.$id
      await users.updateEmailVerification({ userId, emailVerification: true })
      await users.updateLabels({ userId, labels: ['admin'] })
      secret = (await users.createSession({ userId })).secret
    })

    test.afterAll(async () => {
      if (userId) await users.delete({ userId })
    })

    test('Frisch vom Server: keine Seite der Seitenleiste meldet eine Abweichung', async ({ page, context, baseURL }) => {
      // Jede Seite wird einzeln geladen; der Dev-Server bündelt sie beim ersten Zugriff.
      test.setTimeout(900_000)
      await context.addCookies([{
        name: `a_session_${projectId}`,
        value: secret,
        domain: new URL(baseURL!).hostname,
        path: '/',
        httpOnly: true,
        sameSite: 'Lax',
      }])
      await page.goto('/dashboard')
      await expect(page.locator('main#dashboard-main h1').first()).toBeVisible({ timeout: 60_000 })

      // Mit Wiederholung: der Dev-Server lädt die Seite nach dem ersten Bündeln
      // einmal neu, ein Auslesen genau dann verliert seinen Kontext.
      let hrefs: string[] = []
      await expect(async () => {
        hrefs = await page.locator(SIDEBAR_LINKS).evaluateAll(links => [...new Set(links.map(link => link.getAttribute('href') ?? ''))].filter(Boolean))
        expect(hrefs.length, 'Punkte in der Seitenleiste').toBeGreaterThanOrEqual(run.minLinks)
        for (const href of run.mustContain) expect(hrefs, `${href} steht in der Seitenleiste des Betreibers`).toContain(href)
      }).toPass({ timeout: 60_000 })

      await expectNoMismatchOnFreshLoad(page, [...new Set([...hrefs, ...(run.extraFreshLoads ?? [])])])
    })
  })
}
