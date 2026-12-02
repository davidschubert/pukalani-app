<script setup lang="ts">
// AGB: Text 1:1 aus Davids Dateien unter apps/photos/legal/ (Entwurf zur
// anwaltlichen Prüfung, siehe LegalMarkdownPage.vue).
import de from '../../legal/agb-de.md?raw'
import en from '../../legal/terms-en.md?raw'

definePageMeta({ layout: 'site' })
</script>

<template>
  <LegalMarkdownPage :source="{ de, en }" />
</template>
