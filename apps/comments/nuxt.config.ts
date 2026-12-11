export default defineNuxtConfig({
  // früher gelistet = höhere Priorität — Produkt Layer vor dem Core
  // feedback + tickets sind mit E10 (Davids Entscheidung 7, 2026-07-30) nach
  // apps/control gezogen — Rückmeldungen laufen zentral beim Betreiber auf.
  // Der Bestand dieser Instanz bleibt in der Tabelle `feedback` stehen
  // (Entscheidung 6: nicht migrieren, nicht löschen); gesichert wird er vorher
  // mit packages/feedback/scripts/backup-feedback.mjs.
  extends: ['../../packages/themes', '../../packages/admin', '../../packages/blueprint', '../../packages/comments', '../../packages/posts', '../../packages/events', '../../packages/media', '../../packages/billing', '../../packages/courses', '../../packages/activity', '../../packages/messages', '../../packages/moderation', '../../packages/analytics', '../../packages/domains', '../../packages/core', '../../packages/system'],

  // MDC-Modul + ProseMirror-Prebundling bringt der admin-Layer selbst mit.

  devServer: {
    port: 3001,
  },

  /**
   * DevTools sind AUS, auch beim täglichen Entwickeln (2026-12-11, PR 724,
   * Entscheidung über den Leitstand).
   *
   * WARUM: das Schrift-Modul `@nuxt/fonts` 1.x (kommt mit Nuxt UI 4.13) lädt
   * bei eingeschalteten DevTools im Dev-Server das Zusatzteil `devframe`, und
   * das braucht h3 v2. Der Katalog hält h3 über `overrides` auf v1 (Begründung
   * in pnpm-workspace.yaml) — der Dev-Server bricht dann beim Bündeln ab
   * („does not provide an export named 'H3'"). Production, CI und Bühne
   * trifft es nicht.
   *
   * WIEDER AN, sobald `devframe` mit h3 v1 auskommt, `@nuxt/fonts` es nicht
   * mehr mit den DevTools lädt, oder der h3-v2-Sprung als eigene Entscheidung
   * kommt. Probe: `enabled: true` setzen, `pnpm --filter comments dev`
   * starten, die Seite muss mit 200 laden.
   *
   * Nebenwirkung, gewollt: auch das DevTools-Abzeichen ist weg, das sonst in
   * den Theme-Baselines landete (F9-Rest). `PW_E2E` in playwright.config.ts
   * bleibt trotzdem gesetzt, falls die DevTools wieder angehen.
   */
  devtools: { enabled: false },

  // Eigene Keys der App — werden mit den Core-Locales gemergt (gleicher code)
  i18n: {
    locales: [
      { code: 'de', language: 'de-DE', name: 'Deutsch', file: 'de.json' },
      { code: 'en', language: 'en-US', name: 'English', file: 'en.json' },
    ],
  },
})
