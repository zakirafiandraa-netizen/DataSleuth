import { useState } from 'react'
import { cx } from '../ui'

export function Histogram({ values, bins = 14, color = '#2563EB' }: { values: number[]; bins?: number; color?: string }) {
  const [hover, setHover] = useState<number | null>(null)
  if (!values.length) return null
  const lo = Math.min(...values), hi = Math.max(...values), w = (hi - lo) / bins || 1
  const counts = Array(bins).fill(0)
  values.forEach((v) => counts[Math.min(bins - 1, Math.floor((v - lo) / w))]++)
  const max = Math.max(...counts)
  const fmt = (n: number) => (Math.abs(n) >= 100 ? n.toFixed(0) : n.toFixed(1))
  return (
    <div>
      <div className="relative flex items-end gap-[3px] h-40 border-b border-l border-line pl-1">
        {[0.25, 0.5, 0.75].map((g) => <div key={g} className="absolute left-0 right-0 border-t border-dashed border-slate-100" style={{ bottom: `${g * 100}%` }} />)}
        {counts.map((c, i) => (
          <div key={i} className="relative flex-1 h-full flex items-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <div className="w-full rounded-t-sm transition-opacity" style={{ height: `${(c / max) * 100}%`, background: color, opacity: hover === null || hover === i ? 1 : 0.45 }} />
            {hover === i && (
              <div className="absolute -top-9 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap rounded bg-ink px-2 py-1 text-[11px] text-white">
                {fmt(lo + i * w)}–{fmt(lo + (i + 1) * w)}: {c}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[11px] text-muted mt-1 font-mono"><span>{fmt(lo)}</span><span>{fmt((lo + hi) / 2)}</span><span>{fmt(hi)}</span></div>
    </div>
  )
}

export function BarList({ data, total }: { data: [string, number][]; total: number }) {
  const max = Math.max(...data.map((d) => d[1]), 1)
  return (
    <div className="space-y-2">
      {data.map(([k, v]) => (
        <div key={k} className="flex items-center gap-3 text-xs">
          <div className="w-36 truncate text-ink">{k}</div>
          <div className="flex-1 h-5 bg-slate-50 rounded-sm overflow-hidden">
            <div className="h-full bg-primary/80 rounded-sm" style={{ width: `${(v / max) * 100}%` }} />
          </div>
          <div className="w-20 text-right font-mono text-muted">{v} · {((v / total) * 100).toFixed(0)}%</div>
        </div>
      ))}
    </div>
  )
}

export function Heatmap({ labels, matrix }: { labels: string[]; matrix: number[][] }) {
  const [tip, setTip] = useState<string>('')
  const color = (v: number) => (v >= 0 ? `rgba(37,99,235,${0.08 + Math.abs(v) * 0.92})` : `rgba(244,63,94,${0.08 + Math.abs(v) * 0.92})`)
  return (
    <div>
      <div className="grid gap-1" style={{ gridTemplateColumns: `110px repeat(${labels.length}, minmax(0,1fr))` }}>
        <div />
        {labels.map((l) => <div key={l} className="text-[11px] text-muted text-center truncate">{l}</div>)}
        {matrix.map((row, i) => (
          <div key={i} className="contents">
            <div className="text-[11px] text-muted text-right pr-2 self-center truncate">{labels[i]}</div>
            {row.map((v, j) => (
              <div key={j} onMouseEnter={() => setTip(`${labels[i]} × ${labels[j]}: ${v.toFixed(3)}`)} className={cx('aspect-[1.6] rounded-[3px] flex items-center justify-center text-[11px] font-mono cursor-default', Math.abs(v) > 0.55 ? 'text-white' : 'text-ink')} style={{ background: color(v) }}>
                {v.toFixed(2)}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between mt-3 text-xs text-muted">
        <span className="font-mono">{tip || 'Hover a cell for details'}</span>
        <span className="flex items-center gap-2">-1<span className="h-2 w-28 rounded-full" style={{ background: 'linear-gradient(90deg,#f43f5e,#f1f5f9,#2563eb)' }} />+1</span>
      </div>
    </div>
  )
}

export function ScoreRing({ score, size = 132 }: { score: number; size?: number }) {
  const r = size / 2 - 9, c = 2 * Math.PI * r
  const col = score >= 85 ? '#10b981' : score >= 65 ? '#f59e0b' : '#ef4444'
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f1f5f9" strokeWidth={8} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={col} strokeWidth={8} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} style={{ transition: 'stroke-dashoffset .8s' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-3xl font-semibold tracking-tight">{score}</div>
        <div className="text-[11px] text-muted">/ 100</div>
      </div>
    </div>
  )
}
