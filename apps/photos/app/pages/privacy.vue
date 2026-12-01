<script setup lang="ts">
// Datenschutz: Text 1:1 aus Davids Dateien unter apps/photos/legal/ (Entwurf zur
// anwaltlichen Prüfung, siehe LegalMarkdownPage.vue).
import de from '../../legal/datenschutz-de.md?raw'
import en from '../../legal/privacy-en.md?raw'

definePageMeta({ layout: 'site' })
</script>

<template>
  <LegalMarkdownPage :source="{ de, en }" />
</template>
