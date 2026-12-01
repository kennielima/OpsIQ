import { useState } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import {
  MessageSquare, FileText, Clock, Settings, LogOut, Building2,
} from 'lucide-react'
import { useAuth, useClearAuth } from '../../hooks/useAuth'
import { authApi } from '../../api/auth'
import { ConfirmModal } from '../ConfirmModal'

const NAV = [
  { label: 'Ask', to: '/ask', Icon: MessageSquare },
  { label: 'Documents', to: '/documents', Icon: FileText },
  { label: 'History', to: '/history', Icon: Clock },
] as const

export function Sidebar({ onClose }: { onClose?: () => void } = {}) {
  const { user, isAdmin, isSuperAdmin } = useAuth()
  const clearAuth = useClearAuth()
  const pathname = useRouterState({ select: s => s.location.pathname })
  const [confirmLogout, setConfirmLogout] = useState(false)

  async function handleLogout() {
    await authApi.logout()
    clearAuth()
    sessionStorage.clear()
    window.location.replace('/login')
  }

  function active(to: string) {
    return pathname.startsWith(to)
  }

  const displayName = user?.displayName ?? user?.name ?? user?.email ?? ''
  const initials = displayName.slice(0, 2).toUpperCase()

  return (
    <aside
      className="bg-navy text-ink-nav flex flex-col sticky top-0 h-screen"
      style={{ padding: '18px 14px', gap: '4px' }}
    >
      {/* Brand */}
      <div className="flex items-center gap-[10px] px-2 pb-[14px]">
        {/* <div className="w-[30px] h-[30px] rounded-sm bg-accent text-white grid place-items-center font-bold text-base flex-none">
          O
        </div> */}
        <img
          src="/favicon.svg"
          alt="OpsIQ Logo"
          className="w-[30px] h-[30px] rounded-lg shadow-sm" />
        <span className="font-bold text-base text-white tracking-[-0.01em]">OpsIQ</span>
      </div>

      {/* Workspace chip */}
      <div
        className="mx-1 mb-[14px] px-3 py-[10px] rounded-sm bg-navy-pill border border-navy-line"
        style={{ marginTop: '2px' }}
      >
        <div className="text-[10.5px] font-semibold tracking-[0.09em] uppercase text-ink-nav-2">
          Workspace
        </div>
        <div className="text-body font-semibold text-white mt-[2px]">
          {(s => s.charAt(0).toUpperCase() + s.slice(1))(user?.tenant?.name ?? user?.tenantName ?? '—')}
        </div>
      </div>

      {/* Nav */}
      <nav className="flex flex-col gap-[2px]" aria-label="Primary">
        <div className="text-[10.5px] font-semibold tracking-[0.09em] uppercase text-ink-nav-2 px-[10px] py-[8px]">
          Menu
        </div>

        {NAV.filter(() => !isSuperAdmin).map(({ label, to, Icon }) => (
          <Link
            key={to}
            to={to}
            onClick={onClose}
            aria-current={active(to) ? 'page' : undefined}
            className={`flex items-center gap-[11px] h-control px-3 rounded-sm font-medium text-body border-none w-full transition-colors ${active(to)
              ? 'bg-navy-pill text-white shadow-[inset_0_0_0_1px_#1C2A41]'
              : 'text-ink-nav hover:bg-navy-pill hover:text-white'
              }`}
          >
            <Icon size={18} className={active(to) ? 'text-[#9FB4FF]' : 'text-ink-nav-2'} strokeWidth={1.75} />
            <span>{label}</span>
          </Link>
        ))}

        {isSuperAdmin && (
          <Link
            to="/tenants"
            onClick={onClose}
            aria-current={active('/tenants') ? 'page' : undefined}
            className={`flex items-center gap-[11px] h-control px-3 rounded-sm font-medium text-body border-none w-full transition-colors ${active('/tenants')
              ? 'bg-navy-pill text-white shadow-[inset_0_0_0_1px_#1C2A41]'
              : 'text-ink-nav hover:bg-navy-pill hover:text-white'
              }`}
          >
            <Building2 size={18} className={active('/tenants') ? 'text-[#9FB4FF]' : 'text-ink-nav-2'} strokeWidth={1.75} />
            <span>Tenants</span>
          </Link>
        )}

        {isAdmin && (
          <Link
            to="/settings"
            onClick={onClose}
            aria-current={active('/settings') ? 'page' : undefined}
            className={`flex items-center gap-[11px] h-control px-3 rounded-sm font-medium text-body border-none w-full transition-colors ${active('/settings')
              ? 'bg-navy-pill text-white shadow-[inset_0_0_0_1px_#1C2A41]'
              : 'text-ink-nav hover:bg-navy-pill hover:text-white'
              }`}
          >
            <Settings size={18} className={active('/settings') ? 'text-[#9FB4FF]' : 'text-ink-nav-2'} strokeWidth={1.75} />
            <span>Settings</span>
          </Link>
        )}
      </nav>

      {/* User footer */}
      <div className="mt-auto pt-[14px] border-t border-navy-line flex items-center gap-[11px]">
        <Link to="/me" className="flex items-center gap-[11px] min-w-0 flex-1 rounded-sm px-1 py-1 hover:bg-navy-pill transition-colors">
          <div className="w-9 h-9 rounded-full bg-[#24416F] text-[#CFE0FF] grid place-items-center font-bold text-[13px] flex-none">
            {initials}
          </div>
          <div className="min-w-0">
            <div className="text-[13.5px] font-semibold text-white truncate">
              {displayName}
            </div>
            <div className="text-label text-ink-nav-2">{user?.role === 'SuperAdmin' ? 'Super Admin' : user?.role === 'TenantAdmin' ? 'Admin' : 'Staff'}</div>
          </div>
        </Link>
        <button
          onClick={() => setConfirmLogout(true)}
          title="Sign out"
          aria-label="Sign out"
          className="text-ink-nav-2 bg-transparent border-none p-2 rounded-sm grid place-items-center hover:bg-navy-pill hover:text-white transition-colors"
        >
          <LogOut size={18} strokeWidth={1.75} />
        </button>
      </div>

      {confirmLogout && (
        <ConfirmModal
          title="Sign out?"
          message="Are you sure you want to log out?"
          confirmLabel="Sign out"
          onConfirm={handleLogout}
          onClose={() => setConfirmLogout(false)}
        />
      )}
    </aside>
  )
}
