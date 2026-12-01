/**
 * CI-Setup für die BÜHNE (OPS-009): zwei Projekte auf der frischen
 * Wegwerf-Appwrite der CI — `admin` (Control Plane) und `account` (der Pool,
 * alle Communities und alle Konten) — und die zwei `.env`-Dateien, mit denen
 * die Betreiber-App und der Platform-Server gegeneinander laufen.
 *
 *   node scripts/ci/buehne-setup.mjs --endpoint http://localhost:8080/v1
 *
 * Nur nachts kommen drei weitere Projekte dazu: `--einzel-port N` (Projekt
 * `comments`, die Einzel-Instanz), `--branding-port N` (Projekt `branding`,
 * branding.supply) und `--portfolio-port N` (Projekt `portfolio`, die
 * Studio-Site); `--pool-platforms` gibt dem Schlüssel des Pool-Projekts die
 * Scopes für Web-Platforms (eigene Domain bis `active`).
 *
 * Die Projekt-Ids sind NICHT frei wählbar: der Migrations-Runner vergleicht
 * sie mit `appwriteProjects` im `site.manifest.ts` der App (`apps/control`
 * lässt nur `admin` zu, `apps/platform` nur `account`).
 *
 * Danach, je App:
 *   node --env-file=apps/control/.env  scripts/bootstrap.mjs --app control
 *   node --env-file=apps/platform/.env scripts/bootstrap.mjs --app platform
 * dann beide Server starten und `pnpm buehne up`.
 *
 * WAS HIER BEWUSST FEHLT: Schlüssel für Stripe, Ploi, KI und ein Mail-Versand
 * nach draußen. Die Bühne spricht mit keinem Fremddienst. Mails gehen nur an
 * einen lokalen Briefkasten, wenn `--smtp-port` gesetzt ist (sonst ist der
 * Mail-Zweig aus).
 *
 * Geheimnisse (Schlüssel, Naht-Geheimnis) stehen nur in den `.env`-Dateien —
 * nie in der Ausgabe: das Protokoll eines Laufs ist öffentlich.
 */
import { randomBytes } from 'node:crypto'
import { existsSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { assertTarget } from '../lib/target.mjs'
import { openConsole, PLATFORM_SCOPES } from './console-lib.mjs'

const args = process.argv.slice(2)
function arg(name, fallback) {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args[i + 1] : fallback
}

const endpoint = arg('endpoint', 'http://localhost:8080/v1').replace(/\/$/, '')
const controlPort = arg('control-port', '3004')
const platformPort = arg('platform-port', '3150')
const controlHost = arg('control-host', 'app.localhost')
const smtpPort = arg('smtp-port', '')
// NUR NACHTS: die Einzel-Instanz `apps/comments` als drittes Projekt. Sie
// entsteht HIER und nicht über `appwrite-setup.mjs`, weil die Console nur
// EINEN Account zulässt (ein zweiter Aufruf scheitert mit 501) — alle drei
// Projekte kommen deshalb aus derselben Console-Sitzung.
const einzelPort = arg('einzel-port', '')
// NUR NACHTS: branding.supply (`apps/branding`) als viertes Projekt — aus
// derselben Console-Sitzung wie die anderen (s. o.).
const brandingPort = arg('branding-port', '')
// NUR NACHTS: die Studio-Site (`apps/portfolio`) als fünftes Projekt (BT1 a) —
// ihre Browser-Tests und die Gegenprobe von `verify-business-confirmation`.
const portfolioPort = arg('portfolio-port', '')
// NUR NACHTS (BT1 a, `verify-custom-domain` Abschnitt 12): der Schlüssel des
// Pool-Projekts darf Web-Platforms eintragen — der Platform-Server schaltet
// damit eine eigene Domain bis `active` frei. Auf Production darf er das
// nicht (F54, die Domain bleibt dort in `pending_platform`, bis jemand sie in
// der Konsole einträgt); am Pull Request bleibt er deshalb wie dort.
const poolPlatforms = args.includes('--pool-platforms')

const CONTROL_PROJECT = 'admin'
const POOL_PROJECT = 'account'
// Nicht frei: `apps/comments/site.manifest.ts` lässt `account` und `comments` zu.
const EINZEL_PROJECT = 'comments'
// Nicht frei: `apps/branding/site.manifest.ts` lässt nur `branding` zu.
const BRANDING_PROJECT = 'branding'
// Nicht frei: `apps/portfolio/site.manifest.ts` lässt nur `portfolio` zu.
const PORTFOLIO_PROJECT = 'portfolio'

// Wegwerf-Instanz: lokal durch, alles andere nur mit ausdrücklicher
// Bestätigung (OPS-002). Beide Projekte liegen auf demselben Endpunkt.
assertTarget({ script: 'ci/buehne-setup', endpoint, projectId: CONTROL_PROJECT })

// NIE EINE VORHANDENE `.env` ÜBERSCHREIBEN. Auf einem Entwickler-Rechner
// liegen dort die Zugänge der lokalen Instanz; dieses Skript ist für die CI,
// wo es die Dateien noch nicht gibt. Geprüft wird VOR dem ersten Schritt an
// der Console — sonst entstünden Projekt und Schlüssel, bevor der Abbruch kommt.
for (const appDir of ['apps/control', 'apps/platform', ...(einzelPort ? ['apps/comments'] : []), ...(brandingPort ? ['apps/branding'] : []), ...(portfolioPort ? ['apps/portfolio'] : [])]) {
  if (existsSync(resolve(appDir, '.env'))) {
    console.error(`✗ ${appDir}/.env gibt es schon — dieses Skript schreibt nur auf einer frischen CI-Instanz.`)
    console.error('  Lokal gilt die vorhandene `.env`; die Bühne baut dort `pnpm buehne up` auf.')
    process.exit(1)
  }
}

const consoleSteps = await openConsole(endpoint)
const controlKey = await consoleSteps.provisionProject(CONTROL_PROJECT)
const poolKey = await consoleSteps.provisionProject(POOL_PROJECT, { extraScopes: poolPlatforms ? PLATFORM_SCOPES : [] })
// Die Einzel-Instanz darf Web-Platforms eintragen (BT1 a, `verify-silo-domain`
// Abschnitt 8): ihr Schlüssel spielt den lokalen Schlüssel mit allen Scopes.
const einzelKey = einzelPort ? await consoleSteps.provisionProject(EINZEL_PROJECT, { extraScopes: PLATFORM_SCOPES }) : ''
const brandingKey = brandingPort ? await consoleSteps.provisionProject(BRANDING_PROJECT) : ''
// Die Studio-Site NICHT: ihr Schlüssel hat die Projects-API so wenig wie die
// Produktions-Schlüssel (der Fall von `verify-domain-settle`). Die „Konsole"
// dieses Beweises ist ein zweiter Schlüssel, der nur Web-Platforms darf.
const portfolioKey = portfolioPort ? await consoleSteps.provisionProject(PORTFOLIO_PROJECT) : ''
const portfolioPlatformsKey = portfolioPort
  ? await consoleSteps.createKey(PORTFOLIO_PROJECT, { keyId: `ci-platforms-${PORTFOLIO_PROJECT}`, name: 'ci-platforms', scopes: PLATFORM_SCOPES })
  : ''

/**
 * Der Port des Control-Plane-DOUBLES von `verify-domain-settle` (BT1 a). Die
 * Studio-Site zeigt mit ihrer Naht dorthin: außerhalb dieses einen Skripts
 * hört dort niemand — genau die TOTE Naht, gegen die `verify-silo-domain`
 * ihren Fail-soft-Abschnitt misst.
 */
const SETTLE_FAKE_CONTROL_PORT = 3028

// Das Naht-Geheimnis zwischen Platform-Server und Betreiber-App: je Lauf neu.
const seamSecret = randomBytes(32).toString('hex')

const smtp = smtpPort
  ? [
      'NUXT_SMTP_HOST=localhost',
      `NUXT_SMTP_PORT=${smtpPort}`,
      'NUXT_SMTP_FROM=buehne@example.test',
    ]
  : []

function writeEnv(appDir, lines) {
  const envPath = resolve(appDir, '.env')
  writeFileSync(envPath, [...lines, ''].join('\n'), { mode: 0o600 })
  console.log(`✔ ${envPath} geschrieben (${lines.filter(line => line && !line.startsWith('#')).length} Einträge)`)
}

writeEnv('apps/control', [
  '# Von scripts/ci/buehne-setup.mjs generiert (CI-Wegwerf-Instanz, Bühne)',
  `NUXT_APPWRITE_KEY=${controlKey}`,
  `NUXT_APPWRITE_MIGRATIONS_KEY=${controlKey}`,
  `NUXT_PUBLIC_APPWRITE_ENDPOINT=${endpoint}`,
  `NUXT_PUBLIC_APPWRITE_PROJECT_ID=${CONTROL_PROJECT}`,
  'NUXT_PUBLIC_APPWRITE_DATABASE_ID=main',
  'NUXT_PUBLIC_APPWRITE_AVATARS_BUCKET=avatars',
  'NUXT_PUBLIC_APPWRITE_GDPR_BUCKET=gdpr-exports',
  `NUXT_PUBLIC_APP_URL=http://localhost:${controlPort}`,
  `NUXT_CONTROL_ONBOARDING_SECRET=${seamSecret}`,
  `NUXT_PUBLIC_CONTROL_POOL_PROJECT=${POOL_PROJECT}`,
  ...smtp,
])

writeEnv('apps/platform', [
  '# Von scripts/ci/buehne-setup.mjs generiert (CI-Wegwerf-Instanz, Bühne)',
  `NUXT_APPWRITE_KEY=${poolKey}`,
  `NUXT_APPWRITE_MIGRATIONS_KEY=${poolKey}`,
  `NUXT_PUBLIC_APPWRITE_ENDPOINT=${endpoint}`,
  `NUXT_PUBLIC_APPWRITE_PROJECT_ID=${POOL_PROJECT}`,
  'NUXT_PUBLIC_APPWRITE_DATABASE_ID=main',
  'NUXT_PUBLIC_APPWRITE_AVATARS_BUCKET=avatars',
  'NUXT_PUBLIC_APPWRITE_GDPR_BUCKET=gdpr-exports',
  `NUXT_PUBLIC_APP_URL=http://${controlHost}:${platformPort}`,
  // Control Plane: Quelle der Communities. In der CI derselbe Schlüssel wie
  // die Betreiber-App (auf Production ist dieser eine nur lesend).
  `NUXT_PLATFORM_CONTROL_ENDPOINT=${endpoint}`,
  `NUXT_PLATFORM_CONTROL_PROJECT_ID=${CONTROL_PROJECT}`,
  'NUXT_PLATFORM_CONTROL_DATABASE_ID=main',
  `NUXT_PLATFORM_CONTROL_KEY=${controlKey}`,
  `NUXT_PUBLIC_TENANCY_CONTROL_HOSTS=${controlHost}`,
  `NUXT_ONBOARDING_CONTROL_URL=http://localhost:${controlPort}`,
  `NUXT_ONBOARDING_SERVICE_SECRET=${seamSecret}`,
  // Orts-Picker (BT1 a): der kleine Auszug aus dem Repo statt des vollen
  // GeoNames-Verzeichnisses — `verify-geo-cities` liest dieselbe Datei.
  `NUXT_GEO_CITIES_PATH=${resolve('scripts/buehne/fixtures/geo-cities.tsv')}`,
  ...smtp,
])

// Die Einzel-Instanz: ein Projekt ohne Mandanten, ohne Naht zum Control
// Plane — dieselben Einträge wie in e2e.yml (appwrite-setup.mjs). Mails
// schickt hier nur die Datenbank (Anmelde-Code), an den lokalen Briefkasten.
if (einzelPort) {
  writeEnv('apps/comments', [
    '# Von scripts/ci/buehne-setup.mjs generiert (CI-Wegwerf-Instanz, Einzel-Instanz der Bühne)',
    `NUXT_APPWRITE_KEY=${einzelKey}`,
    `NUXT_APPWRITE_MIGRATIONS_KEY=${einzelKey}`,
    `NUXT_PUBLIC_APPWRITE_ENDPOINT=${endpoint}`,
    `NUXT_PUBLIC_APPWRITE_PROJECT_ID=${EINZEL_PROJECT}`,
    'NUXT_PUBLIC_APPWRITE_DATABASE_ID=main',
    'NUXT_PUBLIC_APPWRITE_AVATARS_BUCKET=avatars',
    'NUXT_PUBLIC_APPWRITE_GDPR_BUCKET=gdpr-exports',
    `NUXT_PUBLIC_APP_URL=http://localhost:${einzelPort}`,
    // Naht zur Betreiber-App (BT1 a): die eigene Domain einer Silo-App
    // (`verify-silo-domain`). Ohne `websites`-Zeile für dieses Projekt
    // ändert sie nichts an den übrigen Beweisen.
    `NUXT_ONBOARDING_CONTROL_URL=http://localhost:${controlPort}`,
    `NUXT_ONBOARDING_SERVICE_SECRET=${seamSecret}`,
  ])
}

// branding.supply: ein Projekt ohne Mandanten und ohne Naht zum Control
// Plane. BEWUSST OHNE Schlüssel für KI, Stripe und Mail nach draußen — die
// Beweise laufen gegen gestellte Antworten, die der SERVER über seine
// Umgebung einschaltet (`BRAND_DEV_STUB_*`, `MARKET_DEV_STUB`, in
// `buehne.yml`). Mails (Erstgespräch) gehen an den lokalen Briefkasten.
if (brandingPort) {
  writeEnv('apps/branding', [
    '# Von scripts/ci/buehne-setup.mjs generiert (CI-Wegwerf-Instanz, branding.supply auf der Bühne)',
    `NUXT_APPWRITE_KEY=${brandingKey}`,
    `NUXT_APPWRITE_MIGRATIONS_KEY=${brandingKey}`,
    `NUXT_PUBLIC_APPWRITE_ENDPOINT=${endpoint}`,
    `NUXT_PUBLIC_APPWRITE_PROJECT_ID=${BRANDING_PROJECT}`,
    'NUXT_PUBLIC_APPWRITE_DATABASE_ID=main',
    'NUXT_PUBLIC_APPWRITE_AVATARS_BUCKET=avatars',
    'NUXT_PUBLIC_APPWRITE_GDPR_BUCKET=gdpr-exports',
    `NUXT_PUBLIC_APP_URL=http://localhost:${brandingPort}`,
    ...smtp,
  ])
}

// Die Studio-Site: ein Projekt ohne Mandanten und ohne Naht zum Control
// Plane. Kein Schlüssel für Statistik, KI oder Stripe. Mails (Registrierung der Gegenprobe) an den lokalen Briefkasten.
if (portfolioPort) {
  writeEnv('apps/portfolio', [
    '# Von scripts/ci/buehne-setup.mjs generiert (CI-Wegwerf-Instanz, Studio-Site auf der Bühne)',
    `NUXT_APPWRITE_KEY=${portfolioKey}`,
    `NUXT_APPWRITE_MIGRATIONS_KEY=${portfolioKey}`,
    `NUXT_PUBLIC_APPWRITE_ENDPOINT=${endpoint}`,
    `NUXT_PUBLIC_APPWRITE_PROJECT_ID=${PORTFOLIO_PROJECT}`,
    'NUXT_PUBLIC_APPWRITE_DATABASE_ID=main',
    'NUXT_PUBLIC_APPWRITE_AVATARS_BUCKET=avatars',
    'NUXT_PUBLIC_APPWRITE_GDPR_BUCKET=gdpr-exports',
    `NUXT_PUBLIC_APP_URL=http://localhost:${portfolioPort}`,
    // Naht zum Double von `verify-domain-settle` (BT1 a), sonst tot — siehe oben.
    `NUXT_ONBOARDING_CONTROL_URL=http://localhost:${SETTLE_FAKE_CONTROL_PORT}`,
    `NUXT_ONBOARDING_SERVICE_SECRET=${seamSecret}`,
    // Kein Eintrag der App: die „Konsole" des Beweises (nur Web-Platforms).
    `SETTLE_CONSOLE_KEY=${portfolioPlatformsKey}`,
    `FAKE_CONTROL_PORT=${SETTLE_FAKE_CONTROL_PORT}`,
    ...smtp,
  ])
}

console.log('\nBühnen-Setup fertig — weiter mit bootstrap je App, dann Server starten und `pnpm buehne up`.')
