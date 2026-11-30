<script setup lang="ts">
// Admin-Bereich: bündelt Aktivitätsprotokoll + Konfiguration als Tabs (wie Settings).
import type { NavigationMenuItem } from '@nuxt/ui'
import type { AdminTabKey } from '../../../shared/instancePages'
import { visibleAdminTabs } from '../../../shared/instancePages'

definePageMeta({ layout: 'dashboard', middleware: ['auth', 'admin'], dashboardScope: 'operator' })

const { t } = useI18n()
const localePath = useLocalePath()
const auth = useAuthStore()

useBrandTitle(() => t('admin.nav.admin'))

// Reiter nach Capability UND Ort filtern (KH1): auf dem Kontroll-Host fehlen
// die Reiter, deren Daten-Route dort gesperrt ist — Regel, Reihenfolge und
// Begründung (u. a. warum der Changelog-Reiter bleibt, obwohl sein Menüeintrag
// unter „Customer Feedback" steht) in packages/admin/shared/instancePages.ts.
const { place } = useDashboardNavModules()
const appConfig = useAppConfig()
const TAB_VIEW: Record<AdminTabKey, { labelKey: string, icon: string }> = {
  audit: { labelKey: 'admin.audit.title', icon: 'i-ph-scroll' },
  changelog: { labelKey: 'admin.changelog.title', icon: 'i-ph-megaphone' },
  config: { labelKey: 'admin.config.title', icon: 'i-ph-toggle-left' },
  integrations: { labelKey: 'admin.integrations.title', icon: 'i-ph-plugs-connected' },
  products: { labelKey: 'admin.products.title', icon: 'i-ph-puzzle-piece' },
  gdprExports: { labelKey: 'admin.gdprExports.title', icon: 'i-ph-file-lock' },
}
const links = computed<NavigationMenuItem[]>(() => {
  const prefixes = (appConfig.pukalani as { tenancy?: { controlApiPrefixes?: string[] } }).tenancy?.controlApiPrefixes ?? []
  return visibleAdminTabs(place, prefixes, capability => userHasCapability(auth.user, capability))
    .map(tab => ({
      label: t(TAB_VIEW[tab.key].labelKey),
      icon: TAB_VIEW[tab.key].icon,
      to: localePath(tab.to),
      ...(tab.key === 'audit' ? { exact: true } : {}),
    }))
})
</script>

<template>
  <UDashboardPanel id="admin">
    <template #header>
      <UDashboardNavbar :title="t('admin.nav.admin')">
        <template #leading>
          <CoreSidebarCollapse />
        </template>
      </UDashboardNavbar>

      <UDashboardToolbar>
        <UNavigationMenu :items="links" highlight class="-mx-1 flex-1" />
      </UDashboardToolbar>
    </template>

    <template #body>
      <NuxtPage />
    </template>
  </UDashboardPanel>
</template>
