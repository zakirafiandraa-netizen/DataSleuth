import { ReactNode, useEffect, useState } from 'react'
import { Card, Skeleton } from '../components/ui'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'

export function useLoading(ms = 450) {
  const [l, setL] = useState(true)
  useEffect(() => { const t = setTimeout(() => setL(false), ms); return () => clearTimeout(t) }, [ms])
  return l
}
export function PageSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}</div>
      <Skeleton className="h-72" />
    </div>
  )
}
export function Stat({ label, value, icon, delta, up }: { label: string; value: ReactNode; icon: ReactNode; delta?: string; up?: boolean }) {
  return (
    <Card>
      <div className="flex items-center justify-between text-muted text-xs font-medium">{label}<span className="size-7 rounded-md bg-slate-50 border border-line flex items-center justify-center">{icon}</span></div>
      <div className="mt-2 text-2xl font-semibold tracking-tight">{value}</div>
      {delta && <div className={`mt-1 flex items-center gap-1 text-xs ${up ? 'text-emerald-600' : 'text-muted'}`}>{up ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}{delta}</div>}
    </Card>
  )
}
