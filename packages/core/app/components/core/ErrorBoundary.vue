<script setup lang="ts">
import { stripAddressForLog } from '../../../shared/logAddress'
import { logEvent, shapeErrorLog } from '../../../server/utils/logEvent'

/**
 * EIN KAPUTTER BAUSTEIN REISST NICHT DIE SEITE MIT (Nuxt 4.7,
 * `experimental.ssrErrorBoundary` in `packages/core/nuxt.config.ts`).
 *
 * Wirft der Inhalt beim Rendern — auf dem Server wie im Browser —, steht an
 * seiner Stelle der `#error`-Slot, und die Seite antwortet weiter mit 200.
 * Ohne die Grenze wird aus demselben Fehler die 500-Seite.
 *
 * NUR UM BAUSTEINE, NIE UM EINE SEITE: die Grenze fängt ALLES, was im Slot
 * geworfen wird, auch ein absichtliches `createError({ status: 404 })`. Um
 * eine Seite gelegt, würde aus „nicht gefunden" eine Seite mit Status 200.
 * Darum gehört sie um Teile, die nie absichtlich werfen (Darstellung von
 * Mitglieder-Texten, Kacheln).
 *
 * NICHT STILL: auf dem Server schreibt die Grenze eine `server.error`-Zeile
 * (die zählt der tägliche Kontroll-Lauf, OPS-011) mit `boundary` = `name`;
 * im Browser ruft Nuxt `vue:error`, das nimmt die Client-Fehlerablage
 * (`plugins/observability-errors.client.ts`). `name` ist ein festes Literal
 * je Einsatzort, nie mit Ids zusammengesetzt (wie bei `softFail`).
 */
const props = defineProps<{
  name: string
}>()

const route = useRoute()

function onError(error: unknown): void {
  if (!import.meta.server) return
  logEvent('error', 'server.error', {
    ...shapeErrorLog(error, { path: stripAddressForLog(route.fullPath), method: 'GET' }),
    boundary: props.name,
  })
}
</script>

<template>
  <NuxtErrorBoundary @error="onError">
    <slot />
    <template #error="{ error }">
      <slot
        name="error"
        :error="error"
      />
    </template>
  </NuxtErrorBoundary>
</template>
