import { createPortal } from 'react-dom'

export function ConfirmModal({ title, message, confirmLabel = 'Confirm', confirmClassName, isPending, onConfirm, onClose }: {
  title: string
  message: React.ReactNode
  confirmLabel?: string
  confirmClassName?: string
  isPending?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  return createPortal(
    <div className="fixed inset-0 bg-ink/45 z-[9999] grid place-items-center p-6" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-card rounded shadow-pop w-full max-w-[400px] p-6">
        <h3 className="text-[17px] font-bold text-ink">{title}</h3>
        <p className="text-body text-ink-2 mt-2 leading-relaxed">{message}</p>
        <div className="flex justify-end gap-[10px] mt-6">
          <button onClick={onClose} className="btn btn-secondary btn-sm">Cancel</button>
          <button onClick={onConfirm} disabled={isPending} className={confirmClassName ?? 'btn btn-sm bg-[#B91C1C] text-white hover:bg-[#991B1B] border-transparent'}>
            {isPending ? 'Loading…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
