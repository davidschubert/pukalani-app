<script setup lang="ts">
import { resolveDashboardPlace } from '../../../../../core/shared/dashboardNav'

/**
 * PERSONEN — zwei Listen, ein Menüpunkt (KH2, 2026-11-30).
 *
 * Auf dem Kontroll-Host des Pools gibt es keinen Mandanten: die Gesamtliste
 * zeigte dort die Konten ALLER Communities. Dort wählt der Betreiber zuerst
 * eine Community und sieht nur deren Mitglieder (`AdminPoolPeople`, Route
 * `/api/admin/pool/users`). Überall sonst (Silo, Einzelbetrieb, Playground)
 * bleibt die bisherige Liste (`AdminPeopleDirectory`, `/api/admin/users`).
 *
 * `controlApi` nennt die Route AM KONTROLL-HOST
 * (`packages/admin/shared/instancePages.ts`).
 */
definePageMeta({ layout: 'dashboard', middleware: ['auth', 'admin'], requiredCapability: 'users.manage', dashboardScope: 'operator', controlApi: '/api/admin/pool/users' })

const appConfig = useAppConfig()
const place = resolveDashboardPlace(
  (appConfig.pukalani as { tenancy?: { enabled?: boolean } }).tenancy?.enabled === true,
  useIsTenantHost(),
)
</script>

<template>
  <AdminPoolPeople v-if="place === 'control'" />
  <AdminPeopleDirectory v-else />
</template>
