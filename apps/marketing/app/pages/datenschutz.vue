<script setup lang="ts">
// Datenschutzerklärung; verweist zusätzlich auf die Erklärseite /gdpr.
// Text 1:1 aus Davids Dateien unter apps/marketing/legal/ (Entwurf zur
// anwaltlichen Prüfung, siehe LegalMarkdownPage.vue).
import de from '../../legal/datenschutz-de.md?raw'
import en from '../../legal/privacy-en.md?raw'

definePageMeta({ layout: 'site' })
defineI18nRoute({ paths: { en: '/privacy', de: '/datenschutz' } })
</script>

<template>
  <LegalMarkdownPage :source="{ de, en }" gdpr-link />
</template>
