<script setup lang="ts">
// Impressum: auf der Marketing-Domain SELBST erreichbar, nicht nur verlinkt.
// Text 1:1 aus Davids Dateien unter apps/marketing/legal/ (Entwurf zur
// anwaltlichen Prüfung, siehe LegalMarkdownPage.vue).
import de from '../../legal/impressum-de.md?raw'
import en from '../../legal/legal-notice-en.md?raw'

definePageMeta({ layout: 'site' })
defineI18nRoute({ paths: { en: '/imprint', de: '/impressum' } })
</script>

<template>
  <LegalMarkdownPage :source="{ de, en }" />
</template>
