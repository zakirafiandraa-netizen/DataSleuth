import { ReactNode, useEffect, useRef, useState } from 'react'
import { X, ChevronDown, Check } from 'lucide-react'

export const cx = (...a: (string | false | undefined | null)[]) => a.filter(Boolean).join(' ')

export function Button({ variant = 'secondary', size = 'md', icon, children, className, ...p }: {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md'
  icon?: ReactNode
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const v = {
    primary: 'bg-primary text-white hover:bg-primary-700 shadow-sm border-transparent',
    secondary: 'bg-white text-ink border-line hover:bg-slate-50 shadow-sm',
    ghost: 'bg-transparent text-muted hover:bg-slate-100 hover:text-ink border-transparent',
    danger: 'bg-white text-red-600 border-line hover:bg-red-50 shadow-sm',
  }[variant]
  return (
    <button {...p} className={cx('inline-flex items-center justify-center gap-1.5 rounded-md border font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer', size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-8 px-3 text-[13px]', v, className)}>
      {icon}
      {children}
    </button>
  )
}

export function Card({ title, desc, action, children, className, pad = true }: { title?: ReactNode; desc?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={cx('bg-white border border-line rounded-lg shadow-[0_1px_2px_rgba(15,23,42,.04)]', className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 px-4 py-3 border-b border-line">
          <div>
            <h3 className="text-[13px] font-semibold text-ink">{title}</h3>
            {desc && <p className="text-xs text-muted mt-0.5">{desc}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={pad ? 'p-4' : ''}>{children}</div>
    </section>
  )
}

const tones: Record<string, string> = {
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  blue: 'bg-primary-50 text-primary-700 border-primary-100',
  gray: 'bg-slate-50 text-slate-600 border-line',
}
export function Badge({ tone = 'gray', children, dot }: { tone?: keyof typeof tones; children: ReactNode; dot?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap', tones[tone])}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}
export const statusTone = (s: string) => ({ Good: 'green', Fair: 'amber', 'Needs attention': 'amber', Poor: 'red', Low: 'blue', Medium: 'amber', High: 'red', Critical: 'red' } as Record<string, string>)[s] ?? 'gray'

export function Tabs({ tabs, value, onChange }: { tabs: string[]; value: string; onChange: (t: string) => void }) {
  return (
    <div role="tablist" className="flex gap-1 border-b border-line">
      {tabs.map((t) => (
        <button key={t} role="tab" aria-selected={value === t} onClick={() => onChange(t)} className={cx('px-3 py-2 text-[13px] font-medium -mb-px border-b-2 cursor-pointer transition-colors', value === t ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-ink')}>
          {t}
        </button>
      ))}
    </div>
  )
}

export function Select({ value, onChange, options, label, className }: { value: string; onChange: (v: string) => void; options: string[]; label?: string; className?: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  return (
    <div className={cx('relative', className)} ref={ref}>
      {label && <div className="text-xs font-medium text-muted mb-1">{label}</div>}
      <button type="button" onClick={() => setOpen(!open)} className="w-full h-8 flex items-center justify-between gap-2 rounded-md border border-line bg-white px-2.5 text-[13px] text-ink shadow-sm hover:border-slate-300 cursor-pointer">
        <span className="truncate">{value || 'Select…'}</span>
        <ChevronDown size={14} className="text-muted shrink-0" />
      </button>
      {open && (
        <ul className="absolute z-30 mt-1 w-full max-h-56 overflow-auto rounded-md border border-line bg-white py-1 shadow-lg anim-in">
          {options.map((o) => (
            <li key={o}>
              <button type="button" onClick={() => { onChange(o); setOpen(false) }} className="w-full flex items-center justify-between px-2.5 py-1.5 text-left text-[13px] hover:bg-slate-50 cursor-pointer">
                {o}
                {o === value && <Check size={13} className="text-primary" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function Input(p: React.InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  const { label, className, ...r } = p
  return (
    <label className="block">
      {label && <div className="text-xs font-medium text-muted mb-1">{label}</div>}
      <input {...r} className={cx('w-full h-8 rounded-md border border-line bg-white px-2.5 text-[13px] shadow-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15', className)} />
    </label>
  )
}

export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button role="switch" aria-checked={on} onClick={() => onChange(!on)} className={cx('relative h-5 w-9 rounded-full transition-colors cursor-pointer', on ? 'bg-primary' : 'bg-slate-300')}>
      <span className={cx('absolute top-0.5 size-4 rounded-full bg-white shadow transition-all', on ? 'left-[18px]' : 'left-0.5')} />
    </button>
  )
}

export function Modal({ open, onClose, title, children, footer, width = 'max-w-md' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; width?: string }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/40 anim-in" onClick={onClose} />
      <div className={cx('relative w-full bg-white rounded-xl border border-line shadow-2xl anim-in', width)}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <h2 className="text-sm font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="text-muted hover:text-ink cursor-pointer"><X size={16} /></button>
        </div>
        <div className="p-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 px-5 py-3 border-t border-line bg-canvas rounded-b-xl">{footer}</div>}
      </div>
    </div>
  )
}

export const Skeleton = ({ className }: { className?: string }) => <div className={cx('animate-pulse rounded bg-slate-200/70', className)} />

export function Bar({ value, tone = 'primary', className }: { value: number; tone?: string; className?: string }) {
  const c = { primary: 'bg-primary', green: 'bg-emerald-500', amber: 'bg-amber-500', red: 'bg-red-500' }[tone] ?? 'bg-primary'
  return (
    <div className={cx('h-1.5 w-full rounded-full bg-slate-100 overflow-hidden', className)}>
      <div className={cx('h-full rounded-full transition-all duration-500', c)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  )
}

export function PageHeader({ title, desc, actions }: { title: string; desc?: string; actions?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 mb-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-ink">{title}</h1>
        {desc && <p className="text-[13px] text-muted mt-1">{desc}</p>}
      </div>
      <div className="flex items-center gap-2 shrink-0">{actions}</div>
    </div>
  )
}

export function Table({ head, children, className }: { head: ReactNode[]; children: ReactNode; className?: string }) {
  return (
    <div className={cx('overflow-auto', className)}>
      <table className="w-full text-[13px]">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wide text-muted bg-canvas">
            {head.map((h, i) => <th key={i} className="px-4 py-2 font-medium border-b border-line whitespace-nowrap">{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  )
}
