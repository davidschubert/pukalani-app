<script setup lang="ts">
// Widerrufsbelehrung mit Musterformular.
// Text 1:1 aus Davids Dateien unter apps/marketing/legal/ (Entwurf zur
// anwaltlichen Prüfung, siehe LegalMarkdownPage.vue).
import de from '../../legal/widerruf-de.md?raw'
import en from '../../legal/withdrawal-en.md?raw'

definePageMeta({ layout: 'site' })
defineI18nRoute({ paths: { en: '/withdrawal', de: '/widerruf' } })
</script>

<template>
  <LegalMarkdownPage :source="{ de, en }" />
</template>
