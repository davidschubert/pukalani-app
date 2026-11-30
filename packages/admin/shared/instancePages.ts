import type { Capability } from '../../core/shared/types/authz'
import type { DashboardPlace } from '../../core/shared/dashboardNav'
import { isAllowedControlPath } from '../../core/shared/controlCenter'

/**
 * WELCHE INSTANZ-SEITE LEBT AUF DEM KONTROLL-HOST? (KH1, 2026-11-30)
 *
 * Die Instanz-Seiten (`dashboardScope: 'operator'`) sind laut `scopeVisibleAt`
 * auf dem Kontroll-Host zu Hause (`account.pukalani.app`). Ihre Daten holen sie
 * aber über `/api/admin/*`, und dort lässt `01.control-center.ts` nur die
 * Präfixe aus `pukalani.tenancy.controlApiPrefixes` durch (fail-closed: auf
 * dem Kontroll-Host ist nichts mandanten-gescopt). Eine Seite, deren Daten-
 * Route dort zu ist, zeigte nur „Konnte nicht geladen werden".
 *
 * DIE PRÄFIX-LISTE IST DIE EINE QUELLE. Ob eine Seite dort erscheint (Menü,
 * Reiter) und ob sie dort antwortet (404 sonst, `dashboard-scope.global.ts`),
 * folgt aus ihrer Daten-Route — wer eine Route freigibt, bekommt die Seite
 * mit, wer sie nicht freigibt, bekommt keine tote Seite. Kein zweites
 * Verzeichnis, das man neben der Präfix-Liste pflegen müsste.
 *
 * Freigegeben sind (core/app/app.config.ts) die Instanz-EINSTELLUNGEN ohne
 * Mieter-Daten: Konfiguration, Integrationen, Produkte, System. Dazu seit
 * KH2 (2026-11-30) die PERSONEN — aber nur über eine eigene Route, die eine
 * gewählte Community verlangt (`/api/admin/pool/users`, `requireControlCommunity`).
 * Zu bleiben Protokoll, Changelog, DSGVO-Exporte, Speicher und die
 * Personen-Detailseite: ihre Daten lassen sich keiner Community zuordnen
 * oder wirken auf das Konto in allen Communities (OPEN-ITEMS-COMPLETE „KH2").
 */

/**
 * Daten-Route je Instanz-Seite (Pfad ohne Sprach-Präfix, eine Detailseite
 * mit ihrem `[param]`). Gezählt wird die Route, die die Seite AM
 * KONTROLL-HOST ruft — an den übrigen Orten gilt die Liste nicht.
 */
export const INSTANCE_PAGE_DATA_API: Readonly<Record<string, string>> = {
  '/dashboard/admin': '/api/admin/audit',
  '/dashboard/admin/changelog': '/api/admin/changelog',
  '/dashboard/admin/config': '/api/admin/config',
  '/dashboard/admin/integrations': '/api/admin/integrations',
  '/dashboard/admin/products': '/api/admin/products',
  '/dashboard/admin/gdpr-exports': '/api/admin/gdpr-exports',
  '/dashboard/users': '/api/admin/pool/users',
  '/dashboard/users/[id]': '/api/admin/users',
  '/dashboard/storage': '/api/admin/storage',
  '/dashboard/system': '/api/admin/system',
}

/**
 * Antwortet die Daten-Route einer Instanz-Seite an diesem Ort? Nur der
 * Kontroll-Host filtert; Silo, Einzelbetrieb und (für Betreiber-Seiten ohnehin
 * gesperrte) Mandanten-Hosts bleiben unberührt.
 */
export function instanceDataServedAt(dataApi: string, place: DashboardPlace, controlApiPrefixes: readonly string[]): boolean {
  if (place !== 'control') return true
  return isAllowedControlPath(dataApi, controlApiPrefixes)
}

export type AdminTabKey = 'audit' | 'changelog' | 'config' | 'integrations' | 'products' | 'gdprExports'

export interface AdminTab {
  key: AdminTabKey
  to: string
  capability: Capability
}

/**
 * Reiter der Admin-Hülle `/dashboard/admin`, in Anzeige-Reihenfolge.
 *
 * Der CHANGELOG-Reiter bleibt, obwohl sein Seitenleisten-Eintrag (E10) unter
 * „Management → Customer Feedback" steht: der Menüeintrag ist der EINSTIEG,
 * der Reiter die Navigation INNERHALB der Hülle, in der die Seite rendert —
 * ohne ihn stünde man auf /dashboard/admin/changelog ohne aktiven Reiter, und
 * Apps ohne feedback-Layer hätten keinen Weg zum eigenen Changelog. Den
 * Roadmap-Reiter gibt es nicht mehr (Ticket-Board, `/dashboard/tickets`).
 */
export const ADMIN_TABS: readonly AdminTab[] = [
  { key: 'audit', to: '/dashboard/admin', capability: 'audit.read' },
  { key: 'changelog', to: '/dashboard/admin/changelog', capability: 'changelog.manage' },
  { key: 'config', to: '/dashboard/admin/config', capability: 'system.manage' },
  { key: 'integrations', to: '/dashboard/admin/integrations', capability: 'system.manage' },
  { key: 'products', to: '/dashboard/admin/products', capability: 'system.manage' },
  { key: 'gdprExports', to: '/dashboard/admin/gdpr-exports', capability: 'users.manage' },
]

/**
 * Sichtbare Reiter der Admin-Hülle: Capability UND Daten-Route am Ort. Der
 * ERSTE ist das Ziel des Seitenleisten-Eintrags „Admin" — auf dem Kontroll-
 * Host ist das die Konfiguration, nicht das (dort gesperrte) Protokoll.
 */
export function visibleAdminTabs(
  place: DashboardPlace,
  controlApiPrefixes: readonly string[],
  can: (capability: Capability) => boolean,
): AdminTab[] {
  return ADMIN_TABS.filter(tab =>
    can(tab.capability)
    && instanceDataServedAt(INSTANCE_PAGE_DATA_API[tab.to] ?? '/api/', place, controlApiPrefixes))
}
