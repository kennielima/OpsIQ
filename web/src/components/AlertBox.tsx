const variants = {
  warn: 'bg-warn-bg text-warn-ink',
  fail: 'bg-fail-bg text-fail-ink',
}

export function AlertBox({ icon, title, children, variant = 'warn' }: {
  icon: React.ReactNode
  title: string
  children?: React.ReactNode
  variant?: keyof typeof variants
}) {
  return (
    <div className="flex items-start gap-4">
      <div className={`w-10 h-10 rounded-[10px] ${variants[variant]} grid place-items-center flex-none shrink-0`}>
        {icon}
      </div>
      <div className="min-w-0">
        <h3 className="text-[17px] font-bold text-ink">{title}</h3>
        {children && <div className="text-body text-ink-2 mt-[6px] leading-relaxed">{children}</div>}
      </div>
    </div>
  )
}
