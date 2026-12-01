import { createHash, createHmac } from 'node:crypto'
import Stripe from 'stripe'
import { describe, expect, it } from 'vitest'
import { classifyWebhookSignatureFailure, webhookSignatureWarning, type WebhookSignatureFailure } from '../server/utils/webhookSignatureFailure'

/**
 * WARUM DIE SIGNATUR NICHT PASST (stripe-node 23.2).
 *
 * Die Fehler erzeugt das ECHTE installierte SDK — keine nachgebauten Texte.
 * Ändert ein SDK-Sprung Stripes Sätze, landet ein Fall bei
 * `signature_mismatch`, und dieser Test wird rot (Beweis-Regel 1: der
 * Erwartungswert kommt aus dem Aufbau des Falls, nicht aus der Meldung).
 */

const stripe = new Stripe('sk_test_unused')
const SECRET = 'probe-secret-ours-1234567890abcd'
const OTHER = 'probe-secret-theirs-0987654321zy'
const BODY = JSON.stringify({ id: 'evt_test', object: 'event', type: 'invoice.paid' })

function sign(body: string, secret: string, timestamp: number): string {
  return createHmac('sha256', secret).update(`${timestamp}.${body}`, 'utf8').digest('hex')
}

/** Wie Stripe es mit Diagnose-Feldern sendet: `secret=` maskiert, `payload=` die letzten 4 Bytes des SHA-256. */
function header(parts: { t: number, v1: string, secret?: string, payload?: string }): string {
  const items = [`t=${parts.t}`, `v1=${parts.v1}`]
  if (parts.secret) items.push(`secret=${parts.secret}`)
  if (parts.payload) items.push(`payload=${parts.payload}`)
  return items.join(',')
}

function masked(secret: string): string {
  return `${'*'.repeat(secret.length - 4)}${secret.slice(-4)}`
}

function bodyHashEnd(body: string): string {
  return createHash('sha256').update(body, 'utf8').digest('hex').slice(-8)
}

function failureOf(body: string, signatureHeader: string): unknown {
  try {
    stripe.webhooks.constructEvent(body, signatureHeader, SECRET)
  }
  catch (error) {
    return error
  }
  throw new Error('constructEvent hat nicht abgelehnt')
}

const now = () => Math.floor(Date.now() / 1000)

describe('classifyWebhookSignatureFailure (echtes SDK)', () => {
  it('Gegenprobe: richtig signiert wird angenommen', () => {
    const t = now()
    expect(stripe.webhooks.constructEvent(BODY, header({ t, v1: sign(BODY, SECRET, t) }), SECRET).id).toBe('evt_test')
  })

  it('Stripe signiert mit einem ANDEREN Secret und sagt es in der Kopfzeile ⇒ secret_mismatch', () => {
    const t = now()
    const error = failureOf(BODY, header({ t, v1: sign(BODY, OTHER, t), secret: masked(OTHER) }))
    expect(classifyWebhookSignatureFailure(error)).toBe('secret_mismatch')
  })

  it('gleiches Secret, aber der Inhalt kam verändert an ⇒ body_altered', () => {
    const t = now()
    const altered = `${BODY}\n`
    const error = failureOf(altered, header({ t, v1: sign(BODY, SECRET, t), secret: masked(SECRET), payload: bodyHashEnd(BODY) }))
    expect(classifyWebhookSignatureFailure(error)).toBe('body_altered')
  })

  it('zu alter Zeitstempel ⇒ timestamp_outside_tolerance', () => {
    const t = now() - 3600
    const error = failureOf(BODY, header({ t, v1: sign(BODY, SECRET, t) }))
    expect(classifyWebhookSignatureFailure(error)).toBe('timestamp_outside_tolerance')
  })

  it('Kopfzeile ohne Zeitstempel/Signatur ⇒ header_malformed', () => {
    expect(classifyWebhookSignatureFailure(failureOf(BODY, 'garbage'))).toBe('header_malformed')
    expect(classifyWebhookSignatureFailure(failureOf(BODY, `t=${now()}`))).toBe('header_malformed')
  })

  it('ohne Diagnose-Felder bleibt es die alte Aussage ⇒ signature_mismatch', () => {
    const t = now()
    const error = failureOf(BODY, header({ t, v1: sign(BODY, OTHER, t) }))
    expect(classifyWebhookSignatureFailure(error)).toBe('signature_mismatch')
  })

  it('kein Error-Objekt ⇒ signature_mismatch', () => {
    expect(classifyWebhookSignatureFailure('kaputt')).toBe('signature_mismatch')
    expect(classifyWebhookSignatureFailure(undefined)).toBe('signature_mismatch')
  })
})

describe('webhookSignatureWarning', () => {
  const reasons: WebhookSignatureFailure[] = ['secret_mismatch', 'body_altered', 'timestamp_outside_tolerance', 'header_malformed', 'signature_mismatch']

  it('nennt Grund und Quelle, nie etwas aus dem Secret', () => {
    for (const reason of reasons) {
      const line = webhookSignatureWarning(reason, 'db')
      expect(line).toContain(`(${reason}, Secret-Quelle: db)`)
      expect(line).not.toContain(SECRET.slice(-4))
      expect(line).not.toContain('whsec_')
    }
  })

  it('Stripes eigener Text enthält das Secret-Ende — darum loggen wir ihn nicht', () => {
    // Die Begründung der ganzen Datei, festgehalten: fiele das weg, könnte
    // man den Text wieder durchreichen.
    const t = now()
    const error = failureOf(BODY, header({ t, v1: sign(BODY, OTHER, t), secret: masked(OTHER) })) as Error
    expect(error.message).toContain(SECRET.slice(-4))
  })
})
