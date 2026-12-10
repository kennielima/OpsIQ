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

export interface TenantSummary {
  id: string
  name: string
  slug: string
  createdAt: string
  adminEmail: string | null
  userCount: number
  documentCount: number
}

export const tenantsApi = {
  list: () => apiClient.get<TenantSummary[]>('/tenants'),
  create: (body: CreateTenantInput) =>
    apiClient.post<CreateTenantResponse>('/tenants', body),
}
