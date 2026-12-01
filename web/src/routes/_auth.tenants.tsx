import { createFileRoute, redirect } from '@tanstack/react-router'
import { TenantsPage } from '../features/tenants/TenantsPage'
import { queryClient } from '../lib/queryClient'
import { queryKeys } from '../lib/queryKeys'

export const Route = createFileRoute('/_auth/tenants')({
  beforeLoad: async () => {
    const user = queryClient.getQueryData<{ role: string }>(queryKeys.me())
    if (user?.role !== 'SuperAdmin') {
      throw redirect({ to: '/not-allowed' })
    }
  },
  component: TenantsPage,
})
