import { useEffect, useRef, useState } from 'react'
import { LayoutDashboard, Database, ScanSearch, ShieldCheck, BarChart3, Wand2, History, Settings, Search, ChevronRight, ChevronDown, Bell, CheckCircle2, Info, X, AlertCircle, LogOut, User, Fingerprint } from 'lucide-react'
import { Page, useApp } from '../../store'
import { cx } from '../ui'

const NAV: [Page, typeof Database][] = [
  ['Overview', LayoutDashboard], ['My Datasets', Database], ['Data Profiling', ScanSearch], ['Quality Assessment', ShieldCheck],
  ['Statistical Analysis', BarChart3], ['Transformation Studio', Wand2], ['Export History', History], ['Settings', Settings],
]
export const FLOW: Page[] = ['My Datasets', 'Data Profiling', 'Quality Assessment', 'Statistical Analysis', 'Transformation Studio', 'Export History']
const FLOW_LABEL = ['Upload', 'Explore', 'Assess', 'Analyze', 'Preprocess', 'Compare & export']

export function Sidebar() {
  const { page, go } = useApp()
  return (
    <aside className="fixed inset-y-0 left-0 w-60 bg-white border-r border-line flex flex-col z-20">
      <div className="h-14 px-4 flex items-center gap-2.5 border-b border-line">
        <div className="size-7 rounded-md bg-primary text-white flex items-center justify-center"><Fingerprint size={16} /></div>
        <span className="font-semibold tracking-tight text-[15px]">DataSleuth</span>
        <span className="ml-auto text-[10px] font-mono text-muted border border-line rounded px-1">v1.4</span>
      </div>
      <nav className="p-2 space-y-0.5 flex-1 overflow-auto">
        <div className="px-2.5 pt-2 pb-1 text-[11px] uppercase tracking-wide text-muted">Workspace</div>
        {NAV.slice(0, 7).map(([n, I]) => <Item key={n} n={n} I={I} active={page === n} go={go} />)}
        <div className="px-2.5 pt-4 pb-1 text-[11px] uppercase tracking-wide text-muted">Account</div>
        <Item n="Settings" I={Settings} active={page === 'Settings'} go={go} />
      </nav>
      <div className="m-3 p-3 rounded-lg border border-line bg-canvas">
        <div className="text-xs font-medium">Active dataset</div>
        <div className="text-xs text-muted mt-0.5 font-mono truncate">telco_churn_sample.csv</div>
        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-muted"><span className="size-1.5 rounded-full bg-emerald-500" />Profiled · 245 rows</div>
      </div>
    </aside>
  )
}
function Item({ n, I, active, go }: { n: Page; I: typeof Database; active: boolean; go: (p: Page) => void }) {
  return (
    <button onClick={() => go(n)} className={cx('w-full flex items-center gap-2.5 rounded-md px-2.5 h-8 text-[13px] font-medium cursor-pointer transition-colors', active ? 'bg-primary-50 text-primary' : 'text-slate-600 hover:bg-slate-50 hover:text-ink')}>
      <I size={16} strokeWidth={active ? 2.2 : 1.8} />
      {n}
    </button>
  )
}

export function Topbar() {
  const { page, go, notify } = useApp()
  const [menu, setMenu] = useState(false)
  const [q, setQ] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setMenu(false)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  const hits = q ? NAV.filter(([n]) => n.toLowerCase().includes(q.toLowerCase())).map(([n]) => n) : []
  return (
    <header className="sticky top-0 z-10 h-14 bg-white/90 backdrop-blur border-b border-line flex items-center gap-4 px-6">
      <nav className="flex items-center gap-1.5 text-[13px]">
        <button onClick={() => go('My Datasets')} className="text-muted hover:text-ink cursor-pointer">Datasets</button>
        <ChevronRight size={13} className="text-slate-300" />
        <span className="text-muted font-mono text-xs">telco_churn_sample.csv</span>
        <ChevronRight size={13} className="text-slate-300" />
        <span className="font-medium text-ink">{page}</span>
      </nav>
      <div className="relative ml-auto w-72">
        <Search size={14} className="absolute left-2.5 top-2.5 text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search datasets, columns, pages…" className="w-full h-8 pl-8 pr-8 rounded-md border border-line bg-canvas text-[13px] outline-none focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15" />
        <kbd className="absolute right-2 top-2 text-[10px] text-muted border border-line rounded px-1 bg-white">/</kbd>
        {q && (
          <div className="absolute mt-1 w-full rounded-md border border-line bg-white shadow-lg py-1 anim-in">
            {hits.length ? hits.map((h) => <button key={h} onClick={() => { go(h); setQ('') }} className="w-full text-left px-3 py-1.5 text-[13px] hover:bg-slate-50 cursor-pointer">{h}</button>) : <div className="px-3 py-2 text-xs text-muted">No results for "{q}"</div>}
          </div>
        )}
      </div>
      <button onClick={() => notify('No new notifications', 'You are all caught up.', 'info')} className="size-8 rounded-md flex items-center justify-center text-muted hover:bg-slate-100 cursor-pointer" aria-label="Notifications"><Bell size={16} /></button>
      <div className="relative" ref={ref}>
        <button onClick={() => setMenu(!menu)} className="flex items-center gap-2 rounded-md pl-1 pr-2 h-8 hover:bg-slate-100 cursor-pointer">
          <span className="size-6 rounded-full bg-slate-800 text-white text-[11px] font-medium flex items-center justify-center">MC</span>
          <span className="text-[13px] font-medium">Maya Chen</span>
          <ChevronDown size={13} className="text-muted" />
        </button>
        {menu && (
          <div className="absolute right-0 mt-1 w-52 rounded-md border border-line bg-white shadow-lg py-1 anim-in">
            <div className="px-3 py-2 border-b border-line"><div className="text-[13px] font-medium">Maya Chen</div><div className="text-xs text-muted">maya@northwind.io</div></div>
            <button onClick={() => { go('Settings'); setMenu(false) }} className="w-full flex items-center gap-2 px-3 py-1.5 text-[13px] hover:bg-slate-50 cursor-pointer"><User size={14} />Profile & settings</button>
            <button onClick={() => { setMenu(false); notify('Signed out (demo)', undefined, 'info') }} className="w-full flex items-center gap-2 px-3 py-1.5 text-[13px] hover:bg-slate-50 cursor-pointer"><LogOut size={14} />Sign out</button>
          </div>
        )}
      </div>
    </header>
  )
}

export function Stepper() {
  const { page, go } = useApp()
  const idx = FLOW.indexOf(page)
  if (idx < 0) return null
  return (
    <div className="flex items-center gap-1 mb-5 text-xs overflow-x-auto">
      {FLOW.map((p, i) => (
        <div key={p} className="flex items-center gap-1">
          <button onClick={() => go(p)} className={cx('flex items-center gap-1.5 rounded-full px-2.5 h-6 cursor-pointer', i === idx ? 'bg-primary text-white' : i < idx ? 'text-primary hover:bg-primary-50' : 'text-muted hover:bg-slate-100')}>
            <span className={cx('size-4 rounded-full text-[10px] flex items-center justify-center font-medium', i === idx ? 'bg-white/25' : i < idx ? 'bg-primary-100' : 'bg-slate-100')}>{i < idx ? '✓' : i + 1}</span>
            {FLOW_LABEL[i]}
          </button>
          {i < FLOW.length - 1 && <ChevronRight size={12} className="text-slate-300" />}
        </div>
      ))}
    </div>
  )
}

export function Toasts() {
  const { toasts, dismiss } = useApp()
  return (
    <div className="fixed bottom-5 right-5 z-[60] space-y-2 w-80">
      {toasts.map((t) => (
        <div key={t.id} className="anim-slide flex gap-3 rounded-lg border border-line bg-white p-3 shadow-lg">
          {t.tone === 'success' ? <CheckCircle2 size={18} className="text-emerald-500 shrink-0" /> : t.tone === 'error' ? <AlertCircle size={18} className="text-red-500 shrink-0" /> : <Info size={18} className="text-primary shrink-0" />}
          <div className="flex-1 min-w-0"><div className="text-[13px] font-medium">{t.title}</div>{t.body && <div className="text-xs text-muted mt-0.5">{t.body}</div>}</div>
          <button onClick={() => dismiss(t.id)} className="text-muted hover:text-ink cursor-pointer self-start" aria-label="Dismiss"><X size={14} /></button>
        </div>
      ))}
    </div>
  )
}
