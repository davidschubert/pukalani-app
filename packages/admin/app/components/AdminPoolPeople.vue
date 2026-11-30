<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { PoolCommunityListResponse, PoolPeopleResponse, PoolPersonRow } from '../../shared/types/admin'
import { parseControlCommunityParam } from '../../../core/shared/controlCommunityScope'
import { POOL_PEOPLE_PAGE_SIZE } from '../../shared/poolPeople'

/**
 * PERSONEN EINER COMMUNITY auf dem Kontroll-Host (KH2). Erst die Wahl, dann
 * die Daten: ohne `?community=` fragt die Seite nichts ab und zeigt nur die
 * Aufforderung zu wählen. Die Wahl steht in der Adresse (teilbar, Zurück
 * funktioniert); geprüft wird sie auf dem Server (`requireControlCommunity`).
 *
 * Nur lesend und ohne Detailseite: Sperren, Löschen, Sitzungen und Export
 * wirken auf das Konto in ALLEN Communities des Pools.
 */

const { t, te } = useI18n()
const { formatDate } = useFormatDate()
const { formatRelativeTime } = useFormatRelativeTime()
const route = useRoute()
const router = useRouter()

useBrandTitle(() => t('admin.nav.people'))

const { data: communityData, status: communityStatus, error: communityError, refresh: refreshCommunities } = await useFetch<PoolCommunityListResponse>('/api/admin/pool/communities')

const communityItems = computed(() => (communityData.value?.communities ?? []).map(community => ({
  label: community.name,
  value: community.id,
  description: community.status === 'active' ? community.host : t('admin.poolPeople.disabled', { host: community.host }),
})))

const communityId = computed(() => parseControlCommunityParam(route.query.community))
const selectedCommunity = computed({
  get: () => communityId.value ?? undefined,
  set: (value: string | undefined) => {
    const query = { ...route.query }
    delete query.page
    if (value) query.community = value
    else delete query.community
    void router.replace({ query })
  },
})

const search = ref('')
const activeSearch = ref('')
const { page, setPage } = usePagination()
const { sortField, sortDir, toggle } = useTableSort('joinedAt', 'desc')
watch([sortField, sortDir, communityId], () => setPage(1))

const { data, status, error, refresh } = await useFetch<PoolPeopleResponse>('/api/admin/pool/users', {
  query: computed(() => ({
    community: communityId.value ?? '',
    search: activeSearch.value,
    page: page.value,
    sort: sortField.value,
    dir: sortDir.value,
  })),
  // Ohne Wahl keine Abfrage — der Server antwortete ohnehin 400.
  immediate: communityId.value !== null,
  watch: false,
})
watch(() => [communityId.value, activeSearch.value, page.value, sortField.value, sortDir.value], () => {
  if (communityId.value) void refresh()
})

function runSearch() {
  activeSearch.value = search.value.trim()
  setPage(1)
}
function resetSearch() {
  search.value = ''
  activeSearch.value = ''
  setPage(1)
}

const communitiesState = computed(() => listState({
  status: communityStatus.value,
  error: communityError.value,
  empty: !communityData.value?.communities.length,
}))
const peopleState = computed(() => listState({
  status: status.value,
  error: error.value,
  empty: !data.value?.users.length && activeSearch.value === '',
}))

const roleLabel = (role: string) => te(`community.roles.${role}`) ? t(`community.roles.${role}`) : role

const columns: TableColumn<PoolPersonRow>[] = [
  { accessorKey: 'name', header: () => t('admin.users.name') },
  { accessorKey: 'email', header: () => t('admin.users.email') },
  { accessorKey: 'role', header: () => t('admin.poolPeople.role'), id: 'role' },
  { accessorKey: 'joinedAt', header: () => t('admin.poolPeople.joinedCommunity'), id: 'joinedAt' },
  { accessorKey: 'accessedAt', header: () => t('admin.users.lastActivity'), id: 'lastActivity' },
  { accessorKey: 'status', header: () => t('admin.users.status'), id: 'status' },
]
</script>

<template>
  <UDashboardPanel id="pool-people">
    <template #header>
      <UDashboardNavbar :title="data && communityId ? `${t('admin.nav.people')} (${data.total})` : t('admin.nav.people')">
        <template #leading>
          <CoreSidebarCollapse />
        </template>
      </UDashboardNavbar>

      <UDashboardToolbar>
        <div class="flex w-full flex-wrap items-center gap-2 py-1">
          <USelectMenu
            v-model="selectedCommunity"
            :items="communityItems"
            value-key="value"
            :placeholder="t('admin.poolPeople.choose')"
            :search-input="{ placeholder: t('admin.poolPeople.searchCommunity') }"
            :loading="communityStatus === 'pending'"
            :aria-label="t('admin.poolPeople.community')"
            icon="i-ph-users-three"
            class="w-full sm:w-80"
            data-pool-community-select
          />
        </div>
      </UDashboardToolbar>
    </template>

    <template #body>
      <CoreListState
        :state="communitiesState"
        :retry="refreshCommunities"
        empty-icon="i-ph-users-three"
        :empty-title="t('admin.poolPeople.noCommunitiesTitle')"
        :empty-description="t('admin.poolPeople.noCommunitiesText')"
      >
        <CoreEmptyState
          v-if="!communityId"
          icon="i-ph-hand-pointing"
          :title="t('admin.poolPeople.chooseTitle')"
          :description="t('admin.poolPeople.chooseText')"
          data-pool-people-choose
        />

        <template v-else>
          <p class="mb-4 text-sm text-muted">
            {{ t('admin.poolPeople.scopeNote') }}
          </p>

          <UAlert
            v-if="data?.truncated"
            class="mb-4"
            color="warning"
            variant="subtle"
            icon="i-ph-warning"
            :title="t('admin.poolPeople.truncated')"
          />

          <form class="mb-4 flex max-w-md gap-2" @submit.prevent="runSearch">
            <UInput v-model="search" icon="i-ph-magnifying-glass" :placeholder="t('admin.users.searchPlaceholder')" class="flex-1" />
            <UButton type="submit" color="neutral" variant="subtle">{{ t('admin.users.search') }}</UButton>
          </form>

          <CoreListState
            :state="peopleState"
            :retry="refresh"
            empty-icon="i-ph-users"
            :empty-title="t('admin.poolPeople.emptyTitle')"
            :empty-description="t('admin.poolPeople.emptyText')"
            data-pool-people-list
          >
            <UTable :data="data?.users ?? []" :columns="columns" :loading="isFetchLoading(status)" data-pool-people-table>
              <template #name-header>
                <SortableHeader :label="t('admin.users.name')" field="name" :active="sortField" :dir="sortDir" @toggle="toggle" />
              </template>
              <template #email-header>
                <SortableHeader :label="t('admin.users.email')" field="email" :active="sortField" :dir="sortDir" @toggle="toggle" />
              </template>
              <template #role-header>
                <SortableHeader :label="t('admin.poolPeople.role')" field="role" :active="sortField" :dir="sortDir" @toggle="toggle" />
              </template>
              <template #joinedAt-header>
                <SortableHeader :label="t('admin.poolPeople.joinedCommunity')" field="joinedAt" :active="sortField" :dir="sortDir" @toggle="toggle" />
              </template>

              <template #name-cell="{ row }">
                <div class="flex items-center gap-2">
                  <UAvatar :src="row.original.avatarUrl || undefined" :alt="row.original.name || row.original.email" size="xs" />
                  <span class="font-medium">{{ row.original.name || '—' }}</span>
                </div>
              </template>
              <template #role-cell="{ row }">
                <UBadge color="neutral" variant="subtle">{{ roleLabel(row.original.role) }}</UBadge>
              </template>
              <template #joinedAt-cell="{ row }">
                {{ formatDate(row.original.joinedAt) }}
              </template>
              <template #lastActivity-cell="{ row }">
                {{ row.original.accessedAt ? formatRelativeTime(row.original.accessedAt) : '—' }}
              </template>
              <template #status-cell="{ row }">
                <UBadge :color="row.original.status ? 'success' : 'error'" variant="subtle">
                  {{ row.original.status ? t('admin.users.active') : t('admin.users.blockedBadge') }}
                </UBadge>
              </template>

              <template #empty>
                <CoreEmptyState
                  icon="i-ph-funnel"
                  :title="t('ui.empty.noResultsTitle')"
                  :description="t('ui.empty.noResultsText')"
                  :action-label="t('ui.empty.resetFilters')"
                  @action="resetSearch"
                />
              </template>
            </UTable>
          </CoreListState>

          <UPagination
            v-if="(data?.total ?? 0) > POOL_PEOPLE_PAGE_SIZE"
            class="mt-4"
            :page="page"
            :total="data?.total ?? 0"
            :items-per-page="POOL_PEOPLE_PAGE_SIZE"
            @update:page="setPage"
          />
        </template>
      </CoreListState>
    </template>
  </UDashboardPanel>
</template>
