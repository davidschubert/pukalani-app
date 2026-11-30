<script setup lang="ts">
// AGB für das Pukalani-Konto und die Plattformleistungen.
// Text 1:1 aus Davids Dateien unter apps/marketing/legal/ (Entwurf zur
// anwaltlichen Prüfung, siehe LegalMarkdownPage.vue).
import de from '../../legal/agb-de.md?raw'
import en from '../../legal/terms-en.md?raw'

definePageMeta({ layout: 'site' })
defineI18nRoute({ paths: { en: '/terms', de: '/agb' } })
</script>

<template>
  <LegalMarkdownPage :source="{ de, en }" />
</template>
