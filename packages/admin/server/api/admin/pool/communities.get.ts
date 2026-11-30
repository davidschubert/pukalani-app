import type { PoolCommunityListResponse } from '../../../../shared/types/admin'

/**
 * Auswahl der Community auf dem Kontroll-Host (KH2): alle Communities des
 * Pool-Projekts dieser App, mit Name, Host und Status. Nur für den Betreiber
 * (`users.manage`), nur auf dem Kontroll-Host (sonst 404).
 */
export default defineEventHandler(async (event): Promise<PoolCommunityListResponse> => {
  requirePermission(event, 'users.manage')
  const communities = await listControlCommunities(event)
  return { communities }
})
