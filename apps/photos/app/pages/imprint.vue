<script setup lang="ts">
// Impressum: Text 1:1 aus Davids Dateien unter apps/photos/legal/ (Entwurf zur
// anwaltlichen Prüfung, siehe LegalMarkdownPage.vue).
import de from '../../legal/impressum-de.md?raw'
import en from '../../legal/legal-notice-en.md?raw'

definePageMeta({ layout: 'site' })
</script>

<template>
  <LegalMarkdownPage :source="{ de, en }" />
</template>
