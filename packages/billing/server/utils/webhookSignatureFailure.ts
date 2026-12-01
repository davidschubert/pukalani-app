/**
 * WARUM DIE SIGNATUR NICHT PASST — als fester Grund, nie als Stripes Text.
 *
 * Seit stripe-node 23.2 erklärt `constructEvent` einen Fehlschlag genauer:
 * trägt die `Stripe-Signature`-Kopfzeile Stripes Diagnose-Felder (`secret=`
 * maskiert, `payload=` Hash-Ende), sagt die Meldung, ob das GEHEIMNIS oder der
 * INHALT nicht passt. Genau das ist unsere häufigste Störung (F55: zwei
 * Secret-Quellen, DB vor Env).
 *
 * Den Text selbst loggen wir NICHT:
 * - er enthält Länge und die letzten vier Zeichen UNSERES Geheimnisses;
 * - er enthält Werte aus der Kopfzeile, die jeder Fremde setzen kann
 *   (die Route ist öffentlich) — eine Log-Zeile, deren Inhalt ein Fremder
 *   schreibt, ist keine Diagnose.
 * Stattdessen ein Grund aus einer festen Liste. Auch der ist nur ein HINWEIS:
 * ein Fremder kann die Diagnose-Felder fälschen. Ein echtes Ereignis von
 * Stripe mit falschem Geheimnis ergibt aber zuverlässig `secret_mismatch`.
 *
 * Die Zuordnung liest Stripes Meldung. Ändert ein SDK-Sprung die Sätze, fällt
 * sie auf `signature_mismatch` zurück (die alte Aussage) — und
 * `packages/billing/tests/webhookSignatureFailure.test.ts` wird rot, weil er
 * die Fälle mit dem ECHTEN installierten SDK erzeugt.
 */
export type WebhookSignatureFailure =
  | 'secret_mismatch'
  | 'body_altered'
  | 'timestamp_outside_tolerance'
  | 'header_malformed'
  | 'signature_mismatch'

export function classifyWebhookSignatureFailure(error: unknown): WebhookSignatureFailure {
  const message = error instanceof Error ? error.message : ''
  if (message.includes('signing secret you provided')) return 'secret_mismatch'
  if (message.includes('request body you passed')) return 'body_altered'
  if (message.startsWith('Timestamp outside the tolerance zone')) return 'timestamp_outside_tolerance'
  if (message.startsWith('Unable to extract timestamp and signatures') || message.startsWith('No signatures found with expected scheme')) {
    return 'header_malformed'
  }
  return 'signature_mismatch'
}

/** Der Satz fürs Server-Log, je Grund. Nennt die Quelle des Geheimnisses, nie seinen Wert. */
export function webhookSignatureWarning(reason: WebhookSignatureFailure, secretSource: string): string {
  const prefix = `[billing] Stripe-Webhook-Signatur ungültig (${reason}, Secret-Quelle: ${secretSource})`
  switch (reason) {
    case 'secret_mismatch':
      return `${prefix} — laut Stripes Kopfzeile gehört das gespeicherte Secret nicht zu diesem Endpunkt. Endpunkt über /dashboard/stripe neu anlegen ersetzt das Secret.`
    case 'body_altered':
      return `${prefix} — der Inhalt kam verändert an (Webserver oder Zwischenstation formt den Body um). Das Secret ist nicht die Ursache.`
    case 'timestamp_outside_tolerance':
      return `${prefix} — Zeitstempel zu alt: Server-Uhr prüfen oder eine sehr spät wiederholte Zustellung.`
    case 'header_malformed':
      return `${prefix} — Kopfzeile ohne gültige Signatur, vermutlich kein Aufruf von Stripe.`
    case 'signature_mismatch':
      return `${prefix} — gespeichertes Secret passt nicht zum sendenden Endpunkt, oder der Aufruf kam nicht von Stripe. Endpunkt über /dashboard/stripe neu anlegen ersetzt das Secret.`
  }
}
