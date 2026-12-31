import { useMemo, useState } from 'react'
import { CircleSlash, Copy, EyeOff, Merge, SearchX, TrendingUp, Download } from 'lucide-react'
import { Badge, Bar, Button, Card, PageHeader, Table, Select, statusTone } from '../components/ui'
import { ScoreRing } from '../components/charts'
import { Stepper } from '../components/layout'
import { useApp } from '../store'
import { duplicates, inconsistent, outlierCount, profile, totalMissing, download } from '../data/engine'
import { PageSkeleton, useLoading } from './shared'

export interface Issue { type: string; column: string; detail: string; severity: 'Low' | 'Medium' | 'High' | 'Critical'; action: string }
export function useQuality() {
  const { rows, cols } = useApp()
  return useMemo(() => {
    const info = profile(rows, cols)
    const issues: Issue[] = []
    info.filter((c) => c.missing).forEach((c) => {
      const p = (c.missing / rows.length) * 100
      issues.push({ type: 'Missing values', column: c.name, detail: `${c.missing} nulls (${p.toFixed(1)}%)`, severity: p > 10 ? 'High' : p > 3 ? 'Medium' : 'Low', action: c.stored === 'object' ? 'Impute with mode' : 'Impute with median' })
    })
    const dup = duplicates(rows, cols)
    if (dup) issues.push({ type: 'Duplicates', column: 'All columns', detail: `${dup} duplicate rows (ignoring ID)`, severity: 'Medium', action: 'Remove duplicates' })
    ;['MonthlyCharges', 'tenure'].forEach((c) => { const o = outlierCount(rows, c); if (o) issues.push({ type: 'Outliers', column: c, detail: `${o} values outside 1.5×IQR`, severity: 'High', action: 'Clip at IQR fences' }) })
    info.filter((c) => c.constant).forEach((c) => issues.push({ type: 'Constant column', column: c.name, detail: 'Single unique value, no signal', severity: 'Low', action: 'Drop column' }))
    const inc = inconsistent(rows, 'PaymentMethod')
    if (inc.length) issues.push({ type: 'Inconsistent categories', column: 'PaymentMethod', detail: `Variants: ${[...inc[0]].join(' / ')}`, severity: 'Medium', action: 'Normalize categories' })
    info.filter((c) => c.mismatch && c.stored === 'object').forEach((c) => issues.push({ type: 'Type mismatch', column: c.name, detail: c.mismatch!, severity: 'High', action: 'Convert to numeric' }))
    const cells = rows.length * cols.length
    const completeness = 100 - (totalMissing(rows, cols) / cells) * 100
    const uniqueness = 100 - (dup / rows.length) * 100
    const consistency = 100 - (inc.reduce((s, g) => s + g.size, 0) / rows.length) * 100 * 3
    const validity = 100 - ((outlierCount(rows, 'MonthlyCharges') + info.filter((c) => c.mismatch).length * 6) / rows.length) * 100 * 1.5
    const dims = { Completeness: completeness, Uniqueness: uniqueness, Consistency: Math.max(0, consistency), Validity: Math.max(0, validity) }
    const score = Math.round(Object.values(dims).reduce((a, b) => a + b, 0) / 4)
    return { issues, dims, score, dup }
  }, [rows, cols])
}

export default function Quality() {
  const { go, notify, rows } = useApp()
  const loading = useLoading(600)
  const q = useQuality()
  const [filter, setFilter] = useState('All severities')
  const tone = (v: number) => (v >= 95 ? 'green' : v >= 85 ? 'amber' : 'red')
  const sev = ['Critical', 'High', 'Medium', 'Low']
  const list = q.issues.filter((i) => filter === 'All severities' || i.severity === filter).sort((a, b) => sev.indexOf(a.severity) - sev.indexOf(b.severity))
  const count = (t: string) => q.issues.filter((i) => i.type === t).length
  const tiles = [
    ['Missing values', SearchX, 'Columns with nulls'], ['Duplicates', Copy, 'Issue groups'], ['Outliers', TrendingUp, 'Columns affected'],
    ['Constant column', CircleSlash, 'Columns'], ['Inconsistent categories', Merge, 'Columns'],
  ] as const
  return (
    <div>
      <PageHeader title="Quality Assessment" desc="Indicative quality score computed from completeness, uniqueness, consistency and validity." actions={<><Button icon={<Download size={14} />} onClick={() => { download('quality_issues.json', JSON.stringify(q.issues, null, 2), 'application/json'); notify('Issue list exported') }}>Export issues</Button><Button variant="primary" onClick={() => go('Statistical Analysis')}>Continue to statistics</Button></>} />
      <Stepper />
      {loading ? <PageSkeleton /> : (
        <div className="space-y-5 anim-in">
          <div className="grid grid-cols-3 gap-5">
            <Card title="Overall quality score" desc="Indicative · based on 245 rows">
              <div className="flex items-center gap-6">
                <ScoreRing score={q.score} />
                <div className="space-y-2">
                  <Badge dot tone={statusTone(q.score >= 85 ? 'Good' : q.score >= 70 ? 'Fair' : 'Poor') as 'green'}>{q.score >= 85 ? 'Good' : q.score >= 70 ? 'Needs attention' : 'Poor'}</Badge>
                  <p className="text-xs text-muted leading-relaxed">{q.issues.length} issues detected. Resolving high severity items in Transformation Studio could raise the score above 95.</p>
                </div>
              </div>
            </Card>
            <Card className="col-span-2" title="Quality dimensions">
              <div className="grid grid-cols-2 gap-x-8 gap-y-5">
                {Object.entries(q.dims).map(([k, v]) => (
                  <div key={k}>
                    <div className="flex justify-between text-[13px] mb-1.5"><span className="font-medium">{k}</span><span className="font-mono">{v.toFixed(1)}%</span></div>
                    <Bar value={v} tone={tone(v)} />
                  </div>
                ))}
              </div>
            </Card>
          </div>
          <div className="grid grid-cols-5 gap-4">
            {tiles.map(([t, I, sub]) => (
              <Card key={t}><div className="flex items-center gap-2 text-xs text-muted"><I size={14} />{t}</div><div className="text-2xl font-semibold mt-2 font-mono">{t === 'Duplicates' ? q.dup : count(t)}</div><div className="text-xs text-muted">{t === 'Duplicates' ? 'Duplicate rows' : sub}</div></Card>
            ))}
          </div>
          <Card pad={false} title="Issues" desc={`${list.length} of ${q.issues.length} shown`} action={<Select className="w-40" value={filter} onChange={setFilter} options={['All severities', ...sev]} />}>
            <Table head={['Severity', 'Issue', 'Column', 'Details', 'Suggested action', '']}>
              {list.map((i, k) => (
                <tr key={k} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5"><Badge dot tone={statusTone(i.severity) as 'red'}>{i.severity}</Badge></td>
                  <td className="px-4 py-2.5 font-medium">{i.type}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">{i.column}</td>
                  <td className="px-4 py-2.5 text-muted">{i.detail}</td>
                  <td className="px-4 py-2.5">{i.action}</td>
                  <td className="px-4 py-2.5 text-right"><Button size="sm" onClick={() => go('Transformation Studio')}>Fix</Button></td>
                </tr>
              ))}
            </Table>
          </Card>
          <div className="text-xs text-muted flex items-center gap-1.5"><EyeOff size={12} />Scores are heuristic and intended as guidance, not a certification. Based on {rows.length} rows.</div>
        </div>
      )}
    </div>
  )
}
