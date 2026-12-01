<script setup lang="ts">
// Widerruf: Text 1:1 aus Davids Dateien unter apps/photos/legal/ (Entwurf zur
// anwaltlichen Prüfung, siehe LegalMarkdownPage.vue).
import de from '../../legal/widerruf-de.md?raw'
import en from '../../legal/withdrawal-en.md?raw'

definePageMeta({ layout: 'site' })
</script>

<template>
  <LegalMarkdownPage :source="{ de, en }" />
</template>
