import { apiClient } from './client'

export interface CreateTenantInput {
  tenantName: string
  tenantSlug: string
  adminEmail: string
  adminDisplayName: string
  adminPassword: string
}

export interface CreateTenantResponse {
  tenantId: string
  name: string
  slug: string
  adminId: string
  adminEmail: string
  displayName: string
  role: string
}

export const tenantsApi = {
  create: (body: CreateTenantInput) =>
    apiClient.post<CreateTenantResponse>('/tenants', body),
}
