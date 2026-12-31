import { useMemo, useState } from 'react'
import { Card, PageHeader, Select, Table, Tabs, Button } from '../components/ui'
import { BarList, Heatmap, Histogram } from '../components/charts'
import { Stepper } from '../components/layout'
import { useApp } from '../store'
import { freq, mean, median, quantile, skew, std, Row } from '../data/engine'
import { PageSkeleton, useLoading } from './shared'

const NUM = ['tenure', 'MonthlyCharges', 'TotalCharges', 'SeniorCitizen']
const val = (r: Row, c: string) => (r[c] == null || r[c] === '' ? null : Number(r[c]))
const col = (rows: Row[], c: string) => rows.map((r) => val(r, c)).filter((v): v is number => v != null && !isNaN(v))
function corr(rows: Row[], a: string, b: string) {
  const p = rows.map((r) => [a === 'Churn' ? +(r.Churn === 'Yes') : val(r, a), b === 'Churn' ? +(r.Churn === 'Yes') : val(r, b)]).filter((x): x is [number, number] => x[0] != null && x[1] != null)
  const ma = mean(p.map((x) => x[0])), mb = mean(p.map((x) => x[1]))
  let n = 0, da = 0, db = 0
  p.forEach(([x, y]) => { n += (x - ma) * (y - mb); da += (x - ma) ** 2; db += (y - mb) ** 2 })
  return da && db ? n / Math.sqrt(da * db) : 0
}

export default function Statistics() {
  const { rows, go } = useApp()
  const loading = useLoading(550)
  const [tab, setTab] = useState('Distributions')
  const [c, setC] = useState('MonthlyCharges')
  const [cat, setCat] = useState('Contract')
  const labels = [...NUM, 'Churn']
  const matrix = useMemo(() => labels.map((a) => labels.map((b) => (a === b ? 1 : corr(rows, a, b)))), [rows])
  const stats = NUM.map((n) => { const v = col(rows, n); return { n, count: v.length, mean: mean(v), median: median(v), std: std(v), min: Math.min(...v), q1: quantile(v, 0.25), q3: quantile(v, 0.75), max: Math.max(...v), skew: skew(v) } })
  const f = (x: number) => x.toFixed(2)
  const s = stats.find((x) => x.n === c)!
  return (
    <div>
      <PageHeader title="Statistical Analysis" desc="Distributions, relationships and descriptive statistics." actions={<Button variant="primary" onClick={() => go('Transformation Studio')}>Start preprocessing</Button>} />
      <Stepper />
      {loading ? <PageSkeleton /> : (
        <div className="space-y-5 anim-in">
          <Tabs tabs={['Distributions', 'Correlations', 'Categorical']} value={tab} onChange={setTab} />
          {tab === 'Distributions' && (
            <div className="grid grid-cols-3 gap-5">
              <Card className="col-span-2" title={`Distribution of ${c}`} desc={`n = ${s.count} · skewness ${f(s.skew)} (${Math.abs(s.skew) < 0.5 ? 'approximately symmetric' : s.skew > 0 ? 'right-skewed' : 'left-skewed'})`} action={<Select className="w-44" value={c} onChange={setC} options={NUM} />}>
                <Histogram values={col(rows, c)} />
              </Card>
              <div className="space-y-5">
                {['tenure', 'TotalCharges'].map((n) => <Card key={n} title={n}><Histogram values={col(rows, n)} bins={10} color="#64748B" /></Card>)}
              </div>
            </div>
          )}
          {tab === 'Correlations' && (
            <Card title="Pearson correlation matrix" desc="Pairwise complete observations · Churn encoded as Yes=1"><Heatmap labels={labels} matrix={matrix} /></Card>
          )}
          {tab === 'Categorical' && (
            <div className="grid grid-cols-2 gap-5">
              {['Contract', 'InternetService', 'PaymentMethod', 'Churn'].map((k) => (
                <Card key={k} title={k} desc={`${freq(rows, k).length} categories`}><BarList data={freq(rows, k)} total={rows.length} /></Card>
              ))}
            </div>
          )}
          <Card pad={false} title="Descriptive statistics">
            <Table head={['Feature', 'Count', 'Mean', 'Median', 'Std dev', 'Min', 'Q1', 'Q3', 'Max', 'Skewness']}>
              {stats.map((r) => (
                <tr key={r.n} className="hover:bg-slate-50 font-mono text-xs">
                  <td className="px-4 py-2.5 font-sans text-[13px] font-medium">{r.n}</td>
                  {[r.count, r.mean, r.median, r.std, r.min, r.q1, r.q3, r.max].map((x, i) => <td key={i} className="px-4 py-2.5">{i === 0 ? x : f(x)}</td>)}
                  <td className={`px-4 py-2.5 ${Math.abs(r.skew) > 1 ? 'text-amber-600' : ''}`}>{f(r.skew)}</td>
                </tr>
              ))}
            </Table>
          </Card>
        </div>
      )}
    </div>
  )
}
