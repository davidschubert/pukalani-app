<script setup lang="ts">
// Rechtsseite aus einer Markdown-Datei (Impressum · Datenschutz · AGB ·
// Widerruf), seit 2026-12-01 — Muster `apps/marketing/app/components/LegalMarkdownPage.vue`.
//
// Die Texte liegen 1:1 als Davids Dateien unter `apps/photos/legal/`, je
// Sprache eine Datei; hier wird nichts umformuliert. Die erste Zeile
// (`# Titel`) wird zum Seitentitel, der Rest läuft unverändert durch
// `MarkdownContent` (vnodes, kein v-html). Dass es ein Entwurf ist, sagt die
// Datei selbst in ihrem ersten Block; solange das gilt, bleibt die Seite
// `noindex`.
const props = defineProps<{
  /** Markdown je Sprache, als `?raw`-Import der Seite. */
  source: { de: string, en: string }
}>()

const { locale } = useI18n()

const TITLE_LINE = /^#\s+(.+)\n+/

const markdown = computed(() => locale.value === 'de' ? props.source.de : props.source.en)
const title = computed(() => TITLE_LINE.exec(markdown.value)?.[1]?.trim() ?? '')
const body = computed(() => markdown.value.replace(TITLE_LINE, ''))

useSeoMeta({
  title: () => `${title.value} — maui.photos`,
  robots: 'noindex, follow',
})
</script>

<template>
  <div>
    <section class="page-head">
      <div class="container">
        <h1 class="page-head__title">
          {{ title }}
        </h1>
      </div>
    </section>

    <section class="section container">
      <div class="legal">
        <MarkdownContent :source="body" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.page-head {
  padding-top: clamp(8rem, 18vh, 12rem);
  padding-bottom: clamp(1rem, 3vw, 2rem);
}
.page-head__title {
  font-size: var(--text-4xl);
  margin-top: 0.6rem;
}
.legal {
  max-width: 72ch;
  color: var(--text-soft);
  line-height: 1.7;
}
/* photos.css setzt Abstände auf null — die Blöcke des Textes brauchen eigene. */
.legal :deep(:where(p, ul, ol, blockquote) + *) {
  margin-top: 1.1em;
}
.legal :deep(h2) {
  font-size: var(--text-2xl);
  color: var(--text);
  margin-top: 2.2em;
}
.legal :deep(h3) {
  font-size: var(--text-xl);
  color: var(--text);
  margin-top: 1.8em;
}
.legal :deep(:where(h2, h3) + *) {
  margin-top: 0.7em;
}
.legal :deep(:where(ul, ol)) {
  padding-left: 1.3em;
  list-style: disc;
}
.legal :deep(blockquote) {
  border-left: 2px solid var(--accent);
  padding-left: 1em;
}
.legal :deep(a) {
  color: var(--accent);
}
</style>
