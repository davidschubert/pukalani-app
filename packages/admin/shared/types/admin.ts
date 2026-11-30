import type { AccountEventProfileField } from '../../../core/shared/accountEvents'
import type { DashboardStatValue } from '../../../core/shared/types/dashboard-stat'

/** Auf sichere Felder reduzierter Appwrite-User für die Admin-UI */
export interface AdminUserRow {
  $id: string
  name: string
  email: string
  avatarUrl: string
  $createdAt: string
  /** Letzter Zugriff — leer, wenn nie aktiv */
  accessedAt: string
  emailVerification: boolean
  phoneVerification: boolean
  /** true = aktiv, false = blockiert (Appwrite-Semantik) */
  status: boolean
  labels: string[]
  /** Presence: gerade online (Heartbeat < 45s) */
  online: boolean
  /** Presence: letzter Heartbeat (ISO) — leer, wenn nicht (kürzlich) anwesend */
  lastSeen: string
}

export interface AdminUserListResponse {
  total: number
  users: AdminUserRow[]
}

/**
 * KH2: Personen EINER Community auf dem Kontroll-Host
 * (`GET /api/admin/pool/users?community=…`). Bewusst OHNE `labels`: die
 * Labels eines Pool-Kontos nennen seine übrigen Communities. Statt dessen
 * die Rolle in DIESER Community und der Beitritt.
 */
export interface PoolCommunityOption {
  id: string
  name: string
  host: string
  status: string
}

export interface PoolCommunityListResponse {
  communities: PoolCommunityOption[]
}

export interface PoolPersonRow {
  $id: string
  name: string
  email: string
  avatarUrl: string
  /** Community-Rolle (owner, admin, moderator, editor, viewer). */
  role: string
  /** Beitritt zu dieser Community. */
  joinedAt: string
  $createdAt: string
  accessedAt: string
  emailVerification: boolean
  status: boolean
}

export interface PoolPeopleResponse {
  community: PoolCommunityOption
  total: number
  /** Die Mitgliederliste war länger als die Obergrenze des Lesers. */
  truncated: boolean
  users: PoolPersonRow[]
}

/** Eine Session eines Users (Admin-Sicht), ohne Secrets/Tokens — strukturell
 *  identisch mit core UserSession/SessionRow (geteilte SessionsTable). */
export interface AdminUserSession {
  $id: string
  $createdAt: string
  $updatedAt: string
  provider: string
  ip: string
  osCode: string
  osName: string
  osVersion: string
  clientType: string
  clientName: string
  clientVersion: string
  clientEngine: string
  clientEngineVersion: string
  deviceName: string
  deviceBrand: string
  deviceModel: string
  countryCode: string
  countryName: string
  /** Stadt/Region aus der lokalen MMDB ('' = unbekannt) — muss mitwandern,
   *  sonst erfüllt diese Sicht den SessionRow-Vertrag der SessionsTable nicht. */
  city: string
  region: string
  /** Koordinaten derselben Auflösung (`null` = unbekannt) — Karte im Dialog. */
  latitude: number | null
  longitude: number | null
  factors: string[]
  expire: string
  current: boolean
}

/**
 * Ein Eintrag der Aktivitätsliste eines Kontos — aus dem Betreiber-Protokoll
 * `audit_logs` (AL1; Regeln in `shared/userActivity.ts`). Bis Appwrite 2.5
 * kam die Liste aus `users.listLogs`, deren Felder (Gerät, Land) gibt es nicht mehr.
 */
export interface AdminUserActivity {
  /** Row-Id der Protokoll-Zeile — Vue-`key`, nie angezeigt. */
  id: string
  /** Protokoll-Aktion, z. B. `user.login`, `user.block`. */
  action: string
  /** ISO-8601, aus `$createdAt` der Zeile. */
  createdAt: string
  /** `self` = die Person selbst, `operator` = ein Betreiber am Konto. */
  origin: 'self' | 'operator'
  /** Nur bei `operator`: der Name des Betreibers (sonst leer). */
  operatorName: string
  /** Nur bei `self`: die IP-Adresse der Person (die eines Betreibers bleibt draußen). */
  ip: string
  /** Nur bei `self`: „Stadt, Region" aus der lokalen Orts-Datenbank, oder leer. */
  place: string
  /** Kurze Kennung aus `metadata.method` (`password`, `otp`, `recovery` …), oder leer. */
  method: string
  /** Nur bei `user.profile_updated`: die geänderten Feld-NAMEN (geschlossene Liste). */
  fields: AccountEventProfileField[]
}

/** Ein Benachrichtigungskanal des Users (users.listTargets) */
export interface AdminUserTarget {
  $id: string
  $createdAt: string
  name: string
  /** 'email' | 'sms' | 'push' */
  providerType: string
  identifier: string
  expired: boolean
}

/** Vollständigere User-Sicht für die Detailseite */
export interface AdminUserDetail extends AdminUserRow {
  phone: string
  phoneVerification: boolean
  registration: string
  bio: string
  avatarUrl: string
  /** MFA am Account aktiviert */
  mfa: boolean
  /** Letzte Passwortänderung (leer bei passwortlosen Accounts) */
  passwordUpdate: string
}

export interface AdminUserDetailResponse {
  user: AdminUserDetail
  sessions: AdminUserSession[]
  activity: AdminUserActivity[]
  /** Es gibt ältere Einträge, die nicht mehr in die Liste passten. */
  activityTruncated: boolean
  /** Das Protokoll war nicht lesbar — die leere Liste heißt dann NICHT „nichts geschehen". */
  activityFailed: boolean
  targets: AdminUserTarget[]
  comments: AdminUserComment[]
  commentsTotal: number
}

/**
 * Antwort von `GET /api/admin/stats` (U9/K2, 2026-08-11): die Zahlen zu den
 * Kacheln, die dieser Betrachter an diesem Ort sieht — Kachel-Id → Wert.
 *
 * Vorher standen hier drei feste Felder (`usersTotal`, `commentsTotal`,
 * `commentsReported`). Die Kacheln kommen jetzt aus `pukalani.admin.stats`
 * (core/shared/types/dashboard-stat.ts), die Zahlen aus den Providern der
 * Layer. WAS FEHLT, HAT KEINE KACHEL — das frühere `null` je Feld sagt jetzt
 * die Abwesenheit des Eintrags.
 */
export type AdminStatsResponse = Record<string, DashboardStatValue>

/** Ein Tag in der Analytics-Zeitreihe */
export interface AnalyticsPoint {
  date: string
  users: number
  comments: number
}

export interface AdminAnalytics {
  rangeDays: number
  points: AnalyticsPoint[]
  /** null = im Pool bewusst nicht ausgewiesen (Audit-Befund B2); die
   *  Registrierungs-Reihe bleibt dann leer (points[].users === 0). */
  usersInRange: number | null
  commentsInRange: number
}

/** Eine Datei im Storage-Browser */
export interface StorageFileEntry {
  $id: string
  name: string
  sizeBytes: number
  mimeType: string
  $createdAt: string
  /** true = von keinem User-Profil referenziert */
  orphan: boolean
  /** Name des Accounts, der diese Datei als Avatar nutzt — leer wenn orphan */
  linkedUserName: string
}

/** Ein Bucket im Storage-Browser */
export interface StorageBucketOverview {
  id: string
  name: string
  files: StorageFileEntry[]
  totalBytes: number
  /** nur bei orphanAware-Buckets aussagekräftig */
  orphanCount: number
  /** true = Orphan-Erkennung aktiv (Avatars: Abgleich gegen prefs.avatarUrl) */
  orphanAware: boolean
  /** true = Löschen hier gesperrt (gdpr-exports: eigene Retention + Admin-Seite) */
  readOnly: boolean
}

export interface StorageOverview {
  /** false, wenn dem Key der buckets-/files-Scope fehlt */
  available: boolean
  buckets: StorageBucketOverview[]
}

/** Ein protokollierter Admin-Vorgang */
export interface AuditLogEntry {
  $id: string
  $createdAt: string
  actorId: string
  actorName: string
  /** Avatar-URL des Actors aus den Account-prefs — beim Lesen angereichert */
  actorAvatarUrl: string
  action: string
  targetType: string
  targetId: string
  targetName: string
  metadata: string
  ip: string
}

export interface AuditLogListResponse {
  total: number
  entries: AuditLogEntry[]
}

/** Ein Produkt-Changelog-Eintrag ("Was ist neu") */
export interface ChangelogEntry {
  $id: string
  $createdAt: string
  /** Release-Datum (ISO) — unabhängig von $createdAt; steuert Anzeige + Sortierung */
  date: string
  /** Deutsche Variante (Primär-Spalten) */
  title: string
  body: string
  /** Englische Variante — leer = Fallback auf die deutsche */
  titleEn: string
  bodyEn: string
  /** 'feature' | 'improvement' | 'fix' — für ein farbiges Badge */
  category: string
  version: string
  published: boolean
}

export interface ChangelogListResponse {
  total: number
  entries: ChangelogEntry[]
}

/** Status-Filter der Moderations-Liste */
/**
 * Minimale Comment-Shape für Admin-Ansichten (User-Detail, Dashboard-Widget)
 * — bewusst lokal definiert statt Cross-Package-Import (Typen-Entwirrung
 * nach A14): Der VOLLE Moderations-Vertrag (ModeratedComment & Co.) gehört
 * seit dem Routen-Umzug dem comments-Layer (comments/shared/types/
 * moderation.ts); admin als Fundament-Layer hängt nie von Produkte ab und
 * kennt nur die Felder, die es rendert (strukturell kompatibel).
 */
export interface AdminUserComment {
  $id: string
  $createdAt: string
  content: string
  authorId: string
  authorName: string
  targetId: string
  targetType: string
  status: string
}

/**
 * Minimale Sicht des Dashboard-Widgets „Gemeldete Kommentare" auf
 * GET /api/admin/comments (Route + voller Vertrag: comments-Layer).
 */
export interface ReportedCommentsSummary {
  total: number
  comments: AdminUserComment[]
}
