import type { Models } from 'node-appwrite'
import type { VoteCounts } from '../../../core/shared/voteCounts'

export const EVENTS_TABLE = 'events'
export const EVENT_RSVPS_TABLE = 'event_rsvps'
export const EVENT_VOTES_TABLE = 'event_votes'
export const EVENT_TICKETS_TABLE = 'event_tickets'

/** Bucket der Cover-Bilder (Migration events-002; fileSecurity seit events-009). */
export const EVENT_COVERS_BUCKET = 'event-covers'

/**
 * draft = nur Verwaltung sichtbar · cancelled = Soft-Cancel (Row bleibt, sichtbar)
 * hidden = von der Moderation ausgeblendet (F15, 2026-08-03)
 *
 * `hidden` UND `draft` sehen von außen gleich aus (kein Leserecht), sind aber
 * zwei verschiedene Aussagen und deshalb zwei Werte: `draft` sagt „die Redaktion
 * ist noch nicht fertig" und gehört dem Verfasser, `hidden` sagt „ein Moderator
 * hat das gestoppt" und gehört der Moderation. Ein gemeinsamer Wert hätte
 * bedeutet, dass ein Editor die Entscheidung eines Moderators mit einem Klick auf
 * „Veröffentlichen" aufhebt — genau das verhindert `eventModerationPolicy.ts`.
 *
 * KEIN Zod-Wert: `hidden` steht bewusst NICHT in createEventSchema/
 * createEventEditSchema. Gesetzt wird er ausschließlich von den beiden
 * Moderations-Routen hinter `events.moderate`, nie über das Bearbeiten-Formular.
 */
export type EventStatus = 'draft' | 'published' | 'cancelled' | 'hidden'
export const EVENT_STATUSES = ['draft', 'published', 'cancelled', 'hidden'] as const

export const RSVP_STATUSES = ['going', 'maybe', 'declined'] as const
export type RsvpStatus = (typeof RSVP_STATUSES)[number]

export const MAX_EVENT_TITLE = 200
export const MAX_EVENT_DESCRIPTION = 10_000
export const MAX_EVENT_LOCATION = 255
export const MAX_EVENT_URL = 500
export const MAX_EVENT_CAPACITY = 100_000

/** Ortstyp — null (Bestandsrows) wird zur Laufzeit abgeleitet: url gesetzt → online */
export type EventLocationType = 'venue' | 'online'

export const MAX_EVENT_COVER_BYTES = 2 * 1024 * 1024

export interface EventRow extends Models.Row {
  title: string
  description: string
  startAt: string
  endAt: string | null
  location: string | null
  /** Join-Link (Meet/Jitsi/Twitch/… — provider-agnostisch); kein Video-Hosting */
  url: string | null
  /** max. Plätze (nur 'going' zählt) — null = unbegrenzt */
  capacity: number | null
  /** denormalisiert, schreibt NUR der Server (atomare Increments) */
  attendeeCount: number
  status: EventStatus
  organizerId: string
  organizerName: string
  /** Cover im Bucket event-covers (Migration 002) — null = Theme-Fallback */
  coverFileId: string | null
  locationType: EventLocationType | null
  /** Aufzeichnung nach dem Event — Archiv zeigt „Replay ansehen" */
  replayUrl: string | null
  /** Anschrift für den Google-Maps-Link („So findest du uns") — nur venue */
  address: string | null
  /** optionale Anfahrts-/Zusatzhinweise */
  locationNotes: string | null
  /** denormalisiert, NUR Server-Recount schreibt (Migration 003) */
  upvotes: number
  downvotes: number
  score: number
  /** Idempotenz-Flag des Reminder-Sweeps (E3) — gesetzt = erinnert */
  remindersSentAt: string | null
  /** null = 'free' (Bestandsrows); 'paid' braucht priceLookupKey */
  access: EventAccess | null
  /** Cent-Betrag, NUR Anzeige — die Preis-Wahrheit lebt in Stripe */
  priceAmount: number | null
  /** Stripe-Price-Referenz (lookup_key, Muster BILLING-STRIPE B5) */
  priceLookupKey: string | null
  /**
   * IANA-Zone des Termins (events-012) — '' / null = keine hinterlegt.
   *
   * Für einen EINZELNEN Termin ist sie Beiwerk (`startAt` ist absolut); für
   * eine SERIE ist sie die Datengrundlage: „jeden Dienstag 08:30" ist eine
   * Aussage über die Wanduhr eines Ortes und hat keinen festen UTC-Abstand.
   * Ohne sie driftete die Expansion an der Zeitumstellung (shared/eventRecurrence.ts).
   */
  timezone: string | null
  /** Serien-Regel — NUR der Master trägt sie ('' / null = Einzeltermin) */
  recurrence: EventRecurrence | '' | null
  /** Serien-Zugehörigkeit: Master-Id (Master zeigt auf sich selbst); '' / null = keine Serie */
  seriesId: string | null
  /** Position in der Serie (Master = 0) */
  seriesIndex: number | null
  /** hartes Serienende (optional) — Top-up erzeugt nichts dahinter */
  seriesUntil: string | null
  /** Idempotenz-Marker des Rolling-Window-Top-ups (nur Master) */
  seriesGeneratedUntil: string | null
  /**
   * Zeitpunkt der SCHWÄRZUNG (F46, Migration events-011) — null = nicht
   * geschwärzt. Gesetzt ausschließlich von `POST /api/events/:id/redact`.
   *
   * NUR DAS WANN, NICHT DAS WER. Ein `redactedBy` gibt es hier bewusst nicht:
   * diese Zeile trägt `read("any")` bzw. `read("label:<communityId>")` — sie ist
   * öffentlich lesbar, auch per Roh-REST. Die Id des Moderators daraufzuschreiben
   * hieße, jeder Community mitzuteilen, wer sie moderiert; das ist die
   * Einladung zur Vergeltung und nicht das Protokoll, das man wollte. Die
   * Abwägung dazu steht im Kopf der Route.
   *
   * KEIN Zod-Wert, kein Formularfeld — wie `status: 'hidden'`.
   */
  redactedAt: string | null
  /**
   * ÜBERSETZUNGEN VON TITEL UND BESCHREIBUNG als JSON, Sprachcode → Fassung —
   * `''`/fehlend = nichts übersetzt (Migration events-013).
   *
   * OPTIONAL im Typ: sie fehlt bei jeder Zeile aus der Zeit vor der Migration,
   * und eine Anlegestelle hat hier nichts zu entscheiden — ein frischer Termin
   * ist nie übersetzt. Gelesen wird sie AUSSCHLIESSLICH über
   * `core/shared/ugcTranslations.ts` (pur, fail-soft), aufgelöst im Browser;
   * das JSON-Feld heißt dort `body`, nicht `description` (EINE Regel für alle
   * vier Inhaltsarten).
   *
   * Der Inhalt ist ein CACHE, kein Inhalt des Verfassers. Er wird an ZWEI
   * Stellen geleert: beim Bearbeiten von Titel/Beschreibung (`[id].patch.ts`)
   * und beim SCHWÄRZEN (`[id]/redact.post.ts`) — eine geschwärzte Beschreibung,
   * die in der Übersetzung weiterlebt, wäre keine Schwärzung.
   */
  translations?: string
}

export const EVENT_RECURRENCES = ['weekly', 'biweekly', 'monthly'] as const
export type EventRecurrence = (typeof EVENT_RECURRENCES)[number]

/** Teil einer Serie? (Master ODER Instanz) */
export function isSeriesEvent(row: Pick<EventRow, 'seriesId'>): boolean {
  return typeof row.seriesId === 'string' && row.seriesId.length > 0
}

/** Serien-Master? (trägt die Regel, seriesId = eigene Id) */
export function isSeriesMaster(row: Pick<EventRow, '$id' | 'seriesId' | 'recurrence'>): boolean {
  return !!row.recurrence && row.seriesId === row.$id
}

export type EventAccess = 'free' | 'paid'

/** effektiver Zugang inkl. Ableitung für Bestandsrows (access null) */
export function effectiveAccess(row: Pick<EventRow, 'access'>): EventAccess {
  return row.access ?? 'free'
}

/**
 * Darf „Bezahlt" im Dashboard-Formular überhaupt gewählt werden? (F13)
 *
 * DIESELBE WAHRHEIT WIE DER KAUF-CTA, kein zweites Flag: verkaufen kann nur
 * eine App, die eine Checkout-Route mitbringt und sie über
 * `pukalani.events.ticketCheckoutPath` bekanntgibt (apps/comments). Fehlt der
 * Pfad — so im Pool, wo bezahlte Events gesperrt sind (D1/F7) — zeigt
 * EventDetail „Bald verfügbar"; ein Preisfeld im Formular wäre dort eine
 * sichtbare Sackgasse: der Owner trägt einen Betrag ein, den niemand zahlen
 * kann.
 *
 * BESTAND SCHLÄGT DIE SPERRE (`currentAccess`): ein Event, das schon 'paid'
 * IST (aus dem Silo, oder aus der Zeit vor dieser Sperre), behält die Option
 * im Formular. Sonst stünde die Auswahl auf einem Wert, den sie nicht kennt,
 * und das nächste Speichern schriebe den Zugang stillschweigend auf 'free'
 * zurück — eine Sperre darf Bestandsdaten nicht umschreiben.
 */
export function paidAccessChoosable(
  ticketCheckoutPath: string | undefined | null,
  currentAccess?: EventAccess | null,
): boolean {
  return Boolean(ticketCheckoutPath) || currentAccess === 'paid'
}

export type EventTicketStatus = 'paid' | 'refunded'

export interface EventTicketRow extends Models.Row {
  eventId: string
  userId: string
  status: EventTicketStatus
  stripeSessionId: string | null
  amount: number | null
  /**
   * Mandant (events-007, die Spalte hieß bis events-008 `tenantId`). Der
   * Stripe-Webhook hat keinen Tenant-Kontext, der Wert kommt deshalb aus der
   * Event-Row selbst (grantEventTicket) — im Silo/Altbestand ''.
   *
   * DER NAME IST HIER LADUNGSSICHERUNG, kein Kosmetikum (Befund vom
   * 2026-08-02): E8-3 hat `tenantId` in ALLEN events-Tabellen durch
   * `communityId` ersetzt, dieser Typ und der Schreibpfad blieben aber auf dem
   * alten Namen stehen. Appwrite lehnt unbekannte Felder ab — jeder Ticket-
   * Kauf lief seither in ein `400 row_invalid_structure`, der Stripe-Webhook
   * wiederholte endlos und der Zahlende stand vor einem 403. Gesehen hat es
   * niemand, weil der einzige Test den Row-Store MOCKTE: ein nachgebauter
   * Speicher nimmt jedes Feld an, das man ihm gibt. Der Beweis dafür läuft
   * seitdem gegen die echte Instanz (scripts/verify-paid-ticket.mjs).
   */
  communityId: string
}

export type EventVoteValue = 1 | -1

export interface EventVote extends Models.Row {
  eventId: string
  userId: string
  value: EventVoteValue
}

/**
 * Antwort von `POST /api/events/:id/score`: NUR Zähler + eigene Stimme
 * (SEC-031, 2026-11-13 — vorher der ganze Termin, gelesen an den
 * Row-Permissions vorbei). Die Oberfläche übernimmt die Zähler.
 */
export interface EventVoteResponse {
  event: VoteCounts
  myVote: EventVoteValue | null
}

/** Teilnehmer-Eintrag — Namen/Avatare liefert die API NUR für Eingeloggte */
export interface EventAttendee {
  userId: string
  name: string
  avatarUrl: string | null
}

/** effektiver Ortstyp inkl. Ableitung für Bestandsrows (locationType null) */
export function effectiveLocationType(row: Pick<EventRow, 'locationType' | 'url'>): EventLocationType {
  return row.locationType ?? (row.url ? 'online' : 'venue')
}

export interface EventRsvpRow extends Models.Row {
  eventId: string
  userId: string
  status: RsvpStatus
}

/** Event, wie es die Listen-/Detail-API anreichert */
export interface EventWithRsvp extends EventRow {
  /** eigene RSVP des eingeloggten Users (null = keine / Gast) */
  myRsvp: RsvpStatus | null
  /** eigener Up-/Downvote (null = keiner / Gast) */
  myVote: EventVoteValue | null
  /**
   * Avatar-Vorschau der Zusager für die Card — NUR für Eingeloggte gefüllt
   * (Gäste sehen die Anzahl, aber nicht wer: die UI rendert Platzhalter).
   */
  attendeeAvatars: Array<string | null>
}

/** Detail-Anreicherung: Teilnehmerliste (eingeloggt) + Organizer-Avatar */
export interface EventDetailResponse extends EventWithRsvp {
  /** Zusager mit Name+Avatar — für Gäste LEER (Privacy-Gate) */
  attendees: EventAttendee[]
  organizerAvatarUrl: string | null
}

export interface EventListResponse {
  rows: EventWithRsvp[]
  nextCursor: string | null
}

/**
 * Antwort von `POST /api/events/:id/rsvp`: NUR die Teilnehmerzahl + eigene
 * Zusage (SEC-031, 2026-11-13 — vorher der ganze Termin samt Beschreibung,
 * Link und Adresse, gelesen an den Row-Permissions vorbei). Feldauswahl:
 * `toEventRsvpCounts` (shared/eventCounts.ts).
 */
export interface RsvpResponse {
  event: Pick<EventRow, '$id' | 'attendeeCount'>
  myRsvp: RsvpStatus | null
}

/**
 * Antwort von `POST /api/events/:id/translate` — die Fassung EINES Termins in
 * EINER Sprache (Davids Entscheidung 2026-08-18).
 *
 * `title` ist `null`, wenn das Original keinen trägt (geschwärzte Termine
 * werden gar nicht erst übersetzt, siehe Route) — nie `''`: die Oberfläche soll
 * „kein Titel" nicht von „leerer Titel" unterscheiden müssen. `body` ist die
 * übersetzte BESCHREIBUNG; der Name folgt der geteilten Regel
 * (`core/shared/ugcTranslations.ts`), nicht dem Spaltennamen.
 *
 * `cached` sagt, ob dafür gerade ein KI-Aufruf bezahlt wurde (`false`) oder ob
 * die Fassung schon auf der Zeile lag (`true`).
 */
export interface EventTranslateResponse {
  locale: string
  title: string | null
  body: string
  cached: boolean
}

/**
 * Antwort der Moderations-Queue (`GET /api/events/moderation`, F15).
 *
 * Dieselbe Form wie `PostModerationResponse` — MINUS `aiAssist`: der
 * KI-Moderations-Assist ist für Termine bewusst nicht gebaut (Begründung im
 * Kopf von `server/api/events/moderation.get.ts`).
 */
export interface EventModerationResponse {
  rows: EventRow[]
  /**
   * Ids der Termine, die `hidden` sind, aber noch ein Leserecht tragen (ein
   * halb gescheitertes Ausblenden, KK1 c). Die Seite bietet dort „Ausblenden
   * abschließen" an; ausgerechnet wird es nur auf dem Server, weil nur er die
   * Schreibweisen von „veröffentlicht" dieser Community kennt.
   */
  hideIncomplete: string[]
  /** Anzahl OFFENER Meldungen je Event-Id (targetType 'event') */
  reportCounts: Record<string, number>
  /**
   * `prefs.avatarUrl` je Veranstalter-Id — NICHT an der Zeile: `events` trägt
   * `organizerName` denormalisiert, das Bild lebt in den Account-prefs und
   * wird je Liste gebündelt aufgelöst (`resolveAvatars`). Fehlt ein Eintrag,
   * zeigt die Tabelle Initialen.
   */
  avatarUrls: Record<string, string>
}
