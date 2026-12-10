import { useState, useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Building2, CheckCircle } from 'lucide-react'
import { tenantsApi } from '../../api/tenants'
import { queryKeys } from '../../lib/queryKeys'

const schema = z.object({
  tenantName: z.string().min(1, 'Name is required'),
  tenantSlug: z
    .string()
    .min(1, 'Slug is required')
    .regex(/^[a-z0-9-]+$/, 'Lowercase letters, numbers and hyphens only'),
  adminEmail: z.string().email('Enter a valid email'),
  adminDisplayName: z.string().min(1, 'Display name is required'),
  adminPassword: z.string().min(8, 'Password must be at least 8 characters'),
})

type FormInput = z.infer<typeof schema>

export function TenantsPage() {
  const qc = useQueryClient()
  const { data: tenants = [], isLoading, error: listError } = useQuery({
    queryKey: queryKeys.tenants.list(),
    queryFn: tenantsApi.list,
  })
  const [successName, setSuccessName] = useState<string | null>(null)

  useEffect(() => {
    if (!successName) return
    const t = setTimeout(() => setSuccessName(null), 4000)
    return () => clearTimeout(t)
  }, [successName])

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormInput>({
    resolver: zodResolver(schema),
  })

  const { mutate, isPending, error } = useMutation({
    mutationFn: tenantsApi.create,
    onSuccess: data => {
      qc.invalidateQueries({ queryKey: queryKeys.tenants.list() })
      setSuccessName(data.name)
      reset()
    },
  })

  return (
    <section className="px-4 py-6 pb-24 sm:px-10 sm:py-8 max-w-screen w-full">
      <div className="mb-6">
        <h1 className="text-page-title">Tenants</h1>
        <p className="text-body text-ink-2 mt-1">Create and manage tenant workspaces.</p>
      </div>

      <div className="flex flex-col gap-5 max-w-[960px]">
        {/* Create form */}
        <div className="card p-[22px]">
          <div className="mb-1">
            <h2 className="text-card-heading flex items-center gap-[9px]">
              <span className="text-ink-2"><Building2 size={18} strokeWidth={1.75} /></span>
              New tenant
            </h2>
            <p className="text-[13px] text-ink-2 mt-[3px] leading-snug">
              Creates a tenant workspace and its first admin account.
            </p>
          </div>

          <form onSubmit={handleSubmit(d => mutate(d))} className="mt-[18px]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[14px] max-w-[620px]">
              <div className="field">
                <label htmlFor="tenantName">Tenant name</label>
                <input id="tenantName" className="inp" placeholder="Acme Corp" {...register('tenantName')} />
                {errors.tenantName && <p className="text-[12px] text-fail-ink">{errors.tenantName.message}</p>}
              </div>

              <div className="field">
                <label htmlFor="tenantSlug">Slug</label>
                <input id="tenantSlug" className="inp font-mono" placeholder="acme-corp" {...register('tenantSlug')} />
                {errors.tenantSlug && <p className="text-[12px] text-fail-ink">{errors.tenantSlug.message}</p>}
              </div>

              <div className="field">
                <label htmlFor="adminEmail">Admin email</label>
                <input id="adminEmail" type="email" className="inp" placeholder="admin@acme.com" {...register('adminEmail')} />
                {errors.adminEmail && <p className="text-[12px] text-fail-ink">{errors.adminEmail.message}</p>}
              </div>

              <div className="field">
                <label htmlFor="adminDisplayName">Admin display name</label>
                <input id="adminDisplayName" className="inp" placeholder="Jordan Ellis" {...register('adminDisplayName')} />
                {errors.adminDisplayName && <p className="text-[12px] text-fail-ink">{errors.adminDisplayName.message}</p>}
              </div>

              <div className="field sm:col-span-2">
                <label htmlFor="adminPassword">Admin password</label>
                <input id="adminPassword" type="password" className="inp max-w-[300px]" placeholder="Min. 8 characters" {...register('adminPassword')} />
                {errors.adminPassword && <p className="text-[12px] text-fail-ink">{errors.adminPassword.message}</p>}
              </div>

              {successName && (
                <div className="sm:col-span-2 flex items-center gap-2 text-[13px] font-semibold text-ok-ink bg-ok-bg px-3 py-2 rounded">
                  <CheckCircle size={15} strokeWidth={2} />
                  {successName} created successfully.
                </div>
              )}

              {error && (
                <p className="sm:col-span-2 text-[13px] text-fail-ink">{error.message}</p>
              )}

              <div className="sm:col-span-2">
                <button type="submit" disabled={isPending} className="btn btn-primary">
                  <Plus size={18} strokeWidth={1.75} />
                  {isPending ? 'Creating…' : 'Create tenant'}
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* All tenants */}
        <div className="card p-[22px]">
          <h2 className="text-card-heading flex items-center gap-[9px] mb-[18px]">
            <span className="text-ink-2"><Building2 size={18} strokeWidth={1.75} /></span>
            All tenants{tenants.length > 0 && <span className="text-ink-2 font-normal">· {tenants.length}</span>}
          </h2>
          {isLoading && <p className="text-[13px] text-ink-2">Loading…</p>}
          {listError && <p className="text-[13px] text-fail-ink">Couldn't load tenants: {listError.message}</p>}
          {!isLoading && !listError && tenants.length === 0 && (
            <p className="text-[13px] text-ink-2">No tenants yet. Create one above.</p>
          )}
          {tenants.length > 0 && (
            <div className="border border-line rounded bg-card overflow-x-auto shadow-[0_1px_4px_rgba(16,24,40,.15),_0_1px_2px_rgba(16,24,40,.09)]">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    {['Name', 'Slug', 'Admin email', 'Users', 'Documents', 'Created'].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-[11.5px] font-semibold tracking-[0.05em] uppercase text-ink-2 border-b border-line bg-[#FAFBFC]">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tenants.map(t => (
                    <tr key={t.id} className="border-b border-line-soft last:border-b-0 hover:bg-[#FAFBFC]">
                      <td className="px-4 py-3 text-[13.5px] font-semibold text-ink">{t.name}</td>
                      <td className="px-4 py-3 font-mono text-[13px] text-ink-2">{t.slug}</td>
                      <td className="px-4 py-3 text-[13px] text-ink-2">{t.adminEmail ?? '—'}</td>
                      <td className="px-4 py-3 text-[13px] text-ink-2 tabular-nums">{t.userCount}</td>
                      <td className="px-4 py-3 text-[13px] text-ink-2 tabular-nums">{t.documentCount}</td>
                      <td className="px-4 py-3 text-[13px] text-ink-2">
                        {new Date(t.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
