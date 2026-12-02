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
const OURS = 'probe-ours-0001'
const THEIRS = 'probe-theirs-0002'
const BODY = JSON.stringify({ id: 'evt_test', object: 'event', type: 'invoice.paid' })

function sign(body: string, signingKey: string, timestamp: number): string {
  return createHmac('sha256', signingKey).update(`${timestamp}.${body}`, 'utf8').digest('hex')
}

/** Wie Stripe es mit Diagnose-Feldern sendet: `secret=` maskiert, `payload=` die letzten 4 Bytes des SHA-256. */
function header(parts: { t: number, v1: string, secret?: string, payload?: string }): string {
  const items = [`t=${parts.t}`, `v1=${parts.v1}`]
  if (parts.secret) items.push(`secret=${parts.secret}`)
  if (parts.payload) items.push(`payload=${parts.payload}`)
  return items.join(',')
}

function masked(value: string): string {
  return `${'*'.repeat(value.length - 4)}${value.slice(-4)}`
}

function bodyHashEnd(body: string): string {
  return createHash('sha256').update(body, 'utf8').digest('hex').slice(-8)
}

function failureOf(body: string, signatureHeader: string): unknown {
  try {
    stripe.webhooks.constructEvent(body, signatureHeader, OURS)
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
    expect(stripe.webhooks.constructEvent(BODY, header({ t, v1: sign(BODY, OURS, t) }), OURS).id).toBe('evt_test')
  })

  it('Stripe signiert mit einem ANDEREN Secret und sagt es in der Kopfzeile ⇒ secret_mismatch', () => {
    const t = now()
    const error = failureOf(BODY, header({ t, v1: sign(BODY, THEIRS, t), secret: masked(THEIRS) }))
    expect(classifyWebhookSignatureFailure(error)).toBe('secret_mismatch')
  })

  it('gleiches Secret, aber der Inhalt kam verändert an ⇒ body_altered', () => {
    const t = now()
    const altered = `${BODY}\n`
    const error = failureOf(altered, header({ t, v1: sign(BODY, OURS, t), secret: masked(OURS), payload: bodyHashEnd(BODY) }))
    expect(classifyWebhookSignatureFailure(error)).toBe('body_altered')
  })

  it('zu alter Zeitstempel ⇒ timestamp_outside_tolerance', () => {
    const t = now() - 3600
    const error = failureOf(BODY, header({ t, v1: sign(BODY, OURS, t) }))
    expect(classifyWebhookSignatureFailure(error)).toBe('timestamp_outside_tolerance')
  })

  it('Kopfzeile ohne Zeitstempel/Signatur ⇒ header_malformed', () => {
    expect(classifyWebhookSignatureFailure(failureOf(BODY, 'garbage'))).toBe('header_malformed')
    expect(classifyWebhookSignatureFailure(failureOf(BODY, `t=${now()}`))).toBe('header_malformed')
  })

  it('ohne Diagnose-Felder bleibt es die alte Aussage ⇒ signature_mismatch', () => {
    const t = now()
    const error = failureOf(BODY, header({ t, v1: sign(BODY, THEIRS, t) }))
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
      expect(line).not.toContain(OURS.slice(-4))
      expect(line).not.toContain('whsec_')
    }
  })

  it('Stripes eigener Text enthält das Secret-Ende — darum loggen wir ihn nicht', () => {
    // Die Begründung der ganzen Datei, festgehalten: fiele das weg, könnte
    // man den Text wieder durchreichen.
    const t = now()
    const error = failureOf(BODY, header({ t, v1: sign(BODY, THEIRS, t), secret: masked(THEIRS) })) as Error
    expect(error.message).toContain(OURS.slice(-4))
  })
})
