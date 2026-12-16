import type { ProductManifest } from '../core/shared/types/manifest'

export default {
  key: 'moderation',
  tier: 'optional',
  kind: 'foundation',
  hasMigrations: true,
  userData: true,
  // Schema-Probe (OPS-008): moderation-006 legt reports.resolvedAt an (003: communityId); 004 löscht nur tenantId (nicht ablesbar).
  schema: { latest: '006', probe: { migration: '006', table: 'reports', column: 'resolvedAt' } },
  apiPrefixes: ['/api/reports'],
  title: { en: 'Moderation', de: 'Moderation' },
  description: {
    en: 'Reports, escalation handling and moderator workflows. Activated automatically by content products like comments and posts.',
    de: 'Meldungen, Eskalations-Handling und Moderations-Workflows. Wird von Content-Produkte wie Kommentaren und Posts automatisch mitaktiviert.',
  },
  customerDescription: {
    en: 'Collect and handle reports. Comes automatically with posts and comments.',
    de: 'Meldungen sammeln und bearbeiten. Kommt automatisch mit Beiträgen und Kommentaren.',
  },
  icon: 'i-ph-shield-check',
} satisfies ProductManifest
