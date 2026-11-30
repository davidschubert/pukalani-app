<script setup lang="ts">
import type { DropdownMenuItem, EditorToolbarItem, FormSubmitEvent, TableColumn } from '@nuxt/ui'
import { z } from 'zod'
import type { ChangelogEntry, ChangelogListResponse } from '../../../../shared/types/admin'

definePageMeta({ layout: 'dashboard', middleware: ['auth', 'admin'], requiredCapability: 'changelog.manage', dashboardScope: 'operator', controlApi: '/api/admin/changelog' })

const { t, locale } = useI18n()
const toast = useToast()
const confirm = useConfirm()
const today = () => new Date().toISOString().slice(0, 10)
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(locale.value, { day: '2-digit', month: 'short', year: 'numeric' })

useBrandTitle(() => t('admin.changelog.title'))

const { data, error, refresh } = useFetch<ChangelogListResponse>('/api/admin/changelog', { lazy: true, server: false })
const entries = computed(() => data.value?.entries ?? [])

// Edit-Awareness: zeigt, wenn ein anderer Admin die Changelog-Verwaltung offen hat.
const { editors } = useEditAwareness('changelog')

const CATEGORIES = ['feature', 'improvement', 'fix'] as const
function categoryColor(c: string) {
  return c === 'fix' ? 'error' : c === 'improvement' ? 'success' : 'primary'
}

// Markdown-Toolbar für die Body-Editoren (UEditor, content-type="markdown")
const toolbarItems: EditorToolbarItem[] = [
  { kind: 'mark', mark: 'bold', icon: 'i-ph-text-b' },
  { kind: 'mark', mark: 'italic', icon: 'i-ph-text-italic' },
  { kind: 'heading', level: 2, icon: 'i-ph-text-h-two' },
  { kind: 'heading', level: 3, icon: 'i-ph-text-h-three' },
  { kind: 'bulletList', icon: 'i-ph-list-bullets' },
  { kind: 'orderedList', icon: 'i-ph-list-numbers' },
  { kind: 'link', icon: 'i-ph-link' },
  { kind: 'blockquote', icon: 'i-ph-quotes' },
  { kind: 'codeBlock', icon: 'i-ph-code' },
]

const schema = z.object({
  // Englisch = Hauptsprache (Pflicht); Deutsch = optionale Alternative.
  titleEn: z.string().min(1, t('admin.changelog.form.titleRequired')).max(200),
  bodyEn: z.string().min(1, t('admin.changelog.form.bodyRequired')).max(5000),
  title: z.string().max(200),
  body: z.string().max(5000),
  category: z.enum(CATEGORIES),
  version: z.string().max(30),
  published: z.boolean(),
  date: z.string().min(1),
})
type FormInput = z.infer<typeof schema>
const categoryItems = computed(() => CATEGORIES.map(c => ({ label: t(`admin.changelog.category.${c}`), value: c })))

// Anzeige je UI-Sprache mit Fallback auf die jeweils andere
function localized(entry: ChangelogEntry, field: 'title' | 'body') {
  const en = field === 'title' ? entry.titleEn : entry.bodyEn
  const de = field === 'title' ? entry.title : entry.body
  return locale.value === 'en' ? (en || de) : (de || en)
}

const DEFAULTS = (): FormInput => ({ title: '', body: '', titleEn: '', bodyEn: '', category: 'feature', version: '', published: true, date: today() })

const open = ref(false)
const editingId = ref<string | null>(null)
const busy = ref(false)
const state = reactive<FormInput>(DEFAULTS())

function reset(values: Partial<FormInput> = {}) {
  Object.assign(state, DEFAULTS(), values)
}
function openCreate() {
  editingId.value = null
  reset()
  open.value = true
}
function openEdit(entry: ChangelogEntry) {
  editingId.value = entry.$id
  reset({ title: entry.title, body: entry.body, titleEn: entry.titleEn, bodyEn: entry.bodyEn, category: (entry.category || 'feature') as FormInput['category'], version: entry.version, published: entry.published, date: (entry.date || entry.$createdAt).slice(0, 10) })
  open.value = true
}

async function onSubmit(event: FormSubmitEvent<FormInput>) {
  busy.value = true
  // Datum (YYYY-MM-DD) → ISO-Zeitstempel für das Appwrite-datetime-Feld
  const body = { ...event.data, date: new Date(`${event.data.date}T12:00:00`).toISOString() }
  try {
    if (editingId.value) {
      await $fetch(`/api/admin/changelog/${editingId.value}`, { method: 'PATCH', body })
    }
    else {
      await $fetch('/api/admin/changelog', { method: 'POST', body })
    }
    // „Gespeichert" allein verrät nicht, ob der Eintrag schon draußen ist —
    // genau das ist hier der Unterschied zwischen Entwurf und Veröffentlichung.
    toast.add({
      title: t('admin.changelog.saved'),
      description: t(event.data.published ? 'admin.changelog.savedLiveDesc' : 'admin.changelog.savedDraftDesc'),
      color: 'success',
    })
    open.value = false
    await refresh()
  }
  catch {
    // Das Modal bleibt bei einem Fehler offen — der Text ist also nicht weg.
    toast.add({
      title: t('admin.users.actionFailed'),
      description: t('admin.changelog.saveFailedDesc'),
      color: 'error',
    })
  }
  finally {
    busy.value = false
  }
}

async function remove(entry: ChangelogEntry) {
  try {
    const ok = await confirm({
      title: t('admin.changelog.delete'),
      description: t('admin.changelog.confirmDelete', { title: localized(entry, 'title') }),
      confirmLabel: t('admin.changelog.delete'),
      action: () => $fetch(`/api/admin/changelog/${entry.$id}`, { method: 'DELETE' }),
    })
    if (!ok) return
    toast.add({ title: t('admin.changelog.deleted'), color: 'success' })
    await refresh()
  }
  catch {
    toast.add({
      title: t('admin.users.actionFailed'),
      description: t('admin.changelog.deleteFailedDesc'),
      color: 'error',
    })
  }
}

const HIDE_SM = { td: 'hidden sm:table-cell', th: 'hidden sm:table-cell' }
const HIDE_MD = { td: 'hidden md:table-cell', th: 'hidden md:table-cell' }

const columns = computed<TableColumn<ChangelogEntry>[]>(() => [
  { accessorKey: 'category', header: () => t('admin.changelog.col.category'), meta: { class: HIDE_SM } },
  { id: 'entry', header: () => t('admin.changelog.col.entry') },
  { accessorKey: 'version', header: () => t('admin.changelog.col.version'), meta: { class: HIDE_MD } },
  { id: 'state', header: () => t('admin.changelog.col.state') },
  { accessorKey: 'date', header: () => t('admin.changelog.col.date') },
  { id: 'actions', header: srOnlyHeader(() => t('ui.table.actions')) },
])

function rowActions(entry: ChangelogEntry): DropdownMenuItem[][] {
  return [
    [{ label: t('admin.changelog.edit'), icon: 'i-ph-pencil-simple', onSelect: () => openEdit(entry) }],
    [{ label: t('admin.changelog.delete'), icon: 'i-ph-trash', color: 'error', onSelect: () => { void remove(entry) } }],
  ]
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-4">
      <p class="text-sm text-muted">{{ t('admin.changelog.description') }}</p>
      <UButton icon="i-ph-plus" size="sm" @click="openCreate">{{ t('admin.changelog.new') }}</UButton>
    </div>

    <UAlert
      v-if="editors.length"
      color="warning"
      variant="subtle"
      icon="i-ph-users-three"
      :title="t('admin.presence.alsoEditing', { names: editors.join(', ') })"
      :description="t('admin.presence.alsoEditingHint')"
    />

    <!-- Fehler statt „keine Einträge" (FE-004, LZ1) -->
    <div v-if="error && !data" role="alert">
      <CoreLoadError :retry="refresh" />
    </div>

    <UTable v-else :data="entries" :columns="columns" data-changelog-table>
      <template #category-cell="{ row }">
        <UBadge :color="categoryColor(row.original.category)" variant="subtle" size="sm">
          {{ t(`admin.changelog.category.${row.original.category || 'feature'}`) }}
        </UBadge>
      </template>
      <template #entry-cell="{ row }">
        <div class="max-w-md min-w-0">
          <p class="font-semibold">{{ localized(row.original, 'title') }}</p>
          <p class="line-clamp-2 whitespace-pre-line text-sm text-muted">{{ localized(row.original, 'body') }}</p>
        </div>
      </template>
      <template #version-cell="{ row }">
        <UBadge v-if="row.original.version" color="neutral" variant="subtle" size="sm">{{ row.original.version }}</UBadge>
        <span v-else class="text-muted">—</span>
      </template>
      <template #state-cell="{ row }">
        <div class="flex flex-wrap items-center gap-1">
          <UBadge v-if="!row.original.published" color="warning" variant="subtle" size="sm">{{ t('admin.changelog.draft') }}</UBadge>
          <UBadge v-if="!row.original.titleEn || !row.original.bodyEn" color="warning" variant="subtle" size="sm">{{ t('admin.changelog.missingEn') }}</UBadge>
          <UBadge v-if="row.original.published && row.original.titleEn && row.original.bodyEn" color="success" variant="subtle" size="sm">
            {{ t('admin.changelog.live') }}
          </UBadge>
        </div>
      </template>
      <template #date-cell="{ row }">
        <span class="whitespace-nowrap text-sm text-muted">{{ fmtDate(row.original.date || row.original.$createdAt) }}</span>
      </template>
      <template #actions-cell="{ row }">
        <div class="flex justify-end">
          <UDropdownMenu :items="rowActions(row.original)" :content="{ align: 'end' }">
            <UButton
              icon="i-ph-dots-three-vertical"
              color="neutral"
              variant="ghost"
              size="xs"
              :aria-label="t('admin.changelog.rowActions')"
            />
          </UDropdownMenu>
        </div>
      </template>

      <template #empty>
        <CoreEmptyState
          icon="i-ph-megaphone"
          :title="t('admin.changelog.emptyTitle')"
          :description="t('admin.changelog.empty')"
          :action-label="t('admin.changelog.new')"
          action-icon="i-ph-plus"
          @action="openCreate"
        />
      </template>
    </UTable>

    <UModal v-model:open="open" :title="editingId ? t('admin.changelog.editTitle') : t('admin.changelog.new')">
      <template #body>
        <UForm :schema="schema" :state="state" class="space-y-4" @submit="onSubmit">
          <p class="text-xs font-semibold uppercase tracking-wide text-dimmed">{{ t('admin.changelog.form.langEn') }}</p>
          <UFormField :label="t('admin.changelog.form.title')" name="titleEn" required>
            <UInput v-model="state.titleEn" class="w-full" />
          </UFormField>
          <UFormField :label="t('admin.changelog.form.body')" name="bodyEn" required>
            <UEditor
              v-slot="{ editor }"
              v-model="state.bodyEn"
              content-type="markdown"
              class="w-full rounded-md border border-default"
              :ui="{ base: 'px-3 sm:px-3 py-2', content: 'min-h-32' }"
            >
              <UEditorToolbar :editor="editor" :items="toolbarItems" class="border-b border-default px-1.5 py-1" />
            </UEditor>
          </UFormField>

          <p class="border-t border-default pt-3 text-xs font-semibold uppercase tracking-wide text-dimmed">{{ t('admin.changelog.form.langDe') }}</p>
          <UFormField :label="t('admin.changelog.form.title')" name="title">
            <UInput v-model="state.title" class="w-full" />
          </UFormField>
          <UFormField :label="t('admin.changelog.form.body')" name="body" :help="t('admin.changelog.form.altHint')">
            <UEditor
              v-slot="{ editor }"
              v-model="state.body"
              content-type="markdown"
              class="w-full rounded-md border border-default"
              :ui="{ base: 'px-3 sm:px-3 py-2', content: 'min-h-32' }"
            >
              <UEditorToolbar :editor="editor" :items="toolbarItems" class="border-b border-default px-1.5 py-1" />
            </UEditor>
          </UFormField>

          <div class="flex flex-wrap gap-3 border-t border-default pt-3">
            <UFormField :label="t('admin.changelog.form.category')" name="category" class="flex-1">
              <USelect v-model="state.category" :items="categoryItems" class="w-full" />
            </UFormField>
            <UFormField :label="t('admin.changelog.form.version')" name="version" class="flex-1">
              <UInput v-model="state.version" placeholder="v1.4" class="w-full" />
            </UFormField>
            <UFormField :label="t('admin.changelog.form.date')" name="date" class="flex-1">
              <UInput v-model="state.date" type="date" class="w-full" />
            </UFormField>
          </div>
          <UFormField name="published">
            <USwitch v-model="state.published" :label="t('admin.changelog.form.published')" />
          </UFormField>
          <div class="flex justify-end gap-2">
            <UButton color="neutral" variant="ghost" @click="() => { open = false }">{{ t('ui.cancel') }}</UButton>
            <UButton type="submit" :loading="busy">{{ t('admin.changelog.save') }}</UButton>
          </div>
        </UForm>
      </template>
    </UModal>

  </div>
</template>
