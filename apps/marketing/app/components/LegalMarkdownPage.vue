<script setup lang="ts">
// Rechtsseite aus einer Markdown-Datei (Impressum · Datenschutz · AGB ·
// Widerruf), seit 2026-12-01.
//
// Die Texte liegen 1:1 als Davids Dateien unter `apps/marketing/legal/` — je
// Sprache eine Datei, nichts wird hier umformuliert oder in i18n-Schlüssel
// zerlegt. Die erste Zeile (`# Titel`) wird zum Seitentitel, der Rest läuft
// unverändert durch `MarkdownContent` (vnodes, kein v-html; eckige Klammern
// ohne Ziel bleiben als Text stehen).
//
// Solange die Texte Entwürfe sind, bleibt der Entwurfs-Hinweis der erste Block
// und die Seite `noindex` (Gegenstück in marketingRoutes.test.ts).
const props = defineProps<{
  /** Markdown je Sprache, als `?raw`-Import der Seite. */
  source: { de: string, en: string }
  /** Verweis auf die technische Erklärseite /gdpr (nur Datenschutz). */
  gdprLink?: boolean
}>()

const { t, locale } = useI18n()
const localePath = useLocalePath()
useReveal()

const TITLE_LINE = /^#\s+(.+)\n+/

const markdown = computed(() => locale.value === 'de' ? props.source.de : props.source.en)
const title = computed(() => TITLE_LINE.exec(markdown.value)?.[1]?.trim() ?? '')
const body = computed(() => markdown.value.replace(TITLE_LINE, ''))

useSeoMeta({
  title: () => `${title.value} – Pukalani`,
  robots: 'noindex, follow',
})
</script>

<template>
  <div class="legal-page">
    <UPageHero
      as="section"
      class="tone-mist [--mkt-hero-pb:clamp(2rem,4vw,3rem)] [--mkt-hero-pt:clamp(3rem,7vw,5rem)] [--mkt-hero-title:clamp(1.8rem,4.2vw,2.6rem)]"
      :title="title"
      :ui="{ body: 'mt-7' }"
    >
      <template #headline>
        <UButton
          :to="localePath('/')" variant="link" color="neutral" size="sm"
          icon="i-ph-arrow-left-bold"
          class="mb-3 px-0 font-semibold text-toned hover:text-primary-600"
          :label="t('marketing.legal.backHome')"
        />
      </template>

      <template #body>
        <UAlert
          color="primary" variant="subtle" icon="i-ph-warning-bold"
          :title="t('marketing.legal.draftBadge')"
          :ui="{ title: 'text-sm font-extrabold uppercase tracking-wide' }"
        />

        <p v-if="gdprLink" class="mt-5">
          <ULink
            :to="localePath({ name: 'dsgvo' })"
            class="inline-flex items-center gap-1.5 font-bold text-primary-600"
          >
            {{ t('marketing.legal.privacy.seeAlso') }}
            <UIcon name="i-ph-arrow-right-bold" class="size-4" />
          </ULink>
        </p>
      </template>
    </UPageHero>

    <section class="mkt-section tone-cloud">
      <div class="mkt-inner mkt-narrow legal-markdown" data-reveal>
        <MarkdownContent :source="body" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.legal-markdown {
  color: hsl(var(--puka-ink-soft));
  line-height: 1.65;
}
</style>
