import { useMemo, useState } from 'react'
import { AlertTriangle, ArrowDown, ArrowUp, Download } from 'lucide-react'
import { Badge, Bar, Button, Card, PageHeader, Select, Table, Tabs, cx } from '../components/ui'
import { Stepper } from '../components/layout'
import { useApp } from '../store'
import { profile, totalMissing, duplicates, toCSV, download, isNum } from '../data/engine'
import { PageSkeleton, useLoading } from './shared'

export default function Profiling() {
  const { rows, cols, go, notify, activeDataset } = useApp()
  const analysis = activeDataset.analysis
  const loading = useLoading()
  const [tab, setTab] = useState('Data preview')
  const [sort, setSort] = useState<{ c: string; dir: 1 | -1 } | null>(null)
  const [sel, setSel] = useState<[number, number] | null>(null)
  const [page, setPage] = useState(0)
  const [size, setSize] = useState('25')
  const info = useMemo(() => {
    const localInfo = profile(rows, cols)

    return cols.map((name) => {
      const backend = analysis?.profile?.columns?.[name]
      const typeInfo = analysis?.data_types?.find(
        (item) => item.column === name
      )
      const local = localInfo.find((item) => item.name === name)

      return {
        name,
        dtype: backend?.data_type ?? local?.dtype ?? 'unknown',
        stored: typeInfo?.stored_type ?? local?.stored ?? 'unknown',
        missing: backend?.missing ?? local?.missing ?? 0,
        unique: backend?.unique_values ?? local?.unique ?? 0,
        mismatch: typeInfo?.numeric_as_text
          ? 'Numeric values stored as text'
          : local?.mismatch ?? '',
        constant: typeInfo?.constant ?? local?.constant ?? false,
        category: typeInfo?.numeric_as_text
          ? 'Numeric-like text'
          : local?.category ?? 'Unknown',
      }
    })
  }, [rows, cols, analysis])

  const miss = analysis
    ? Object.values(analysis.profile.columns).reduce(
      (total, column) => total + column.missing,
      0
    )
    : totalMissing(rows, cols)
  const sorted = useMemo(() => {
    if (!sort) return rows
    return [...rows].sort((a, b) => {
      const x = a[sort.c], y = b[sort.c]
      if (x == null) return 1
      if (y == null) return -1
      return (isNum(x) && isNum(y) ? x - y : String(x).localeCompare(String(y))) * sort.dir
    })
  }, [rows, sort])
  const n = +size
  const mismatches = info.filter((c) => c.mismatch)
  return (
    <div>
      <PageHeader title="Data Profiling" desc="Explore structure, types and values of your dataset." actions={<><Button icon={<Download size={14} />} onClick={() => { download('telco_churn_sample.csv', toCSV(rows, cols), 'text/csv'); notify('Original dataset downloaded') }}>Download original</Button><Button variant="primary" onClick={() => go('Quality Assessment')}>Assess quality</Button></>} />
      <Stepper />
      {loading ? <PageSkeleton /> : (
        <div className="space-y-5 anim-in">
          <Card>
            <div className="grid grid-cols-6 gap-6">
              {[['File', activeDataset.name], ['Format', activeDataset.name.split('.').pop()?.toUpperCase() ?? 'Unknown'], ['Size', '—'], ['Uploaded', activeDataset.analysis ? 'Analyzed' : 'Built-in sample'], ['Rows', rows.length.toLocaleString()], ['Columns', cols.length.toLocaleString()],].map(([k, v]) => (
                <div key={k}><div className="text-xs text-muted">{k}</div><div className="text-[13px] font-medium mt-0.5 truncate">{v}</div></div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-line grid grid-cols-5 gap-6">
              {[['Rows', rows.length], ['Columns', cols.length], ['Missing cells', miss], ['Duplicate rows', duplicates(rows, cols)], ['Type warnings', mismatches.length]].map(([k, v]) => (
                <div key={k as string}><div className="text-xs text-muted">{k}</div><div className="text-xl font-semibold tracking-tight font-mono">{(v as number).toLocaleString()}</div></div>
              ))}
            </div>
          </Card>
          {mismatches.length > 0 && (
            <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-800">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              <div><b>{mismatches.length} potential data type mismatches.</b> {mismatches.map((m) => m.name).join(', ')} may need conversion before modeling.</div>
              <Button size="sm" className="ml-auto" onClick={() => go('Transformation Studio')}>Fix in Studio</Button>
            </div>
          )}
          <Card pad={false}>
            <div className="px-4 pt-1"><Tabs tabs={['Data preview', 'Column details']} value={tab} onChange={setTab} /></div>
            {tab === 'Data preview' ? (
              <>
                <div className="overflow-auto max-h-[460px]">
                  <table className="text-[12.5px] border-separate border-spacing-0 min-w-full">
                    <thead className="sticky top-0 z-10">
                      <tr>
                        <th className="bg-canvas border-b border-r border-line w-10 px-2 py-1.5 text-muted font-normal">#</th>
                        {cols.map((c) => {
                          const m = info.find((i) => i.name === c)!
                          return (
                            <th key={c} onClick={() => setSort(sort?.c === c ? (sort.dir === 1 ? { c, dir: -1 } : null) : { c, dir: 1 })} className="bg-canvas border-b border-r border-line px-3 py-1.5 text-left font-medium whitespace-nowrap cursor-pointer hover:bg-slate-100">
                              <span className="flex items-center gap-1.5">{c}{m.mismatch && <AlertTriangle size={12} className="text-amber-500" />}{sort?.c === c && (sort.dir === 1 ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}</span>
                              <span className="block text-[10px] font-mono font-normal text-muted">{m.dtype}</span>
                            </th>
                          )
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {sorted.slice(page * n, page * n + n).map((r, ri) => (
                        <tr key={ri} className="hover:bg-primary-50/40">
                          <td className="border-b border-r border-line bg-canvas text-center text-[11px] text-muted font-mono">{page * n + ri + 1}</td>
                          {cols.map((c, ci) => {
                            const v = r[c]
                            const active = sel?.[0] === ri && sel[1] === ci
                            return (
                              <td key={c} onClick={() => setSel([ri, ci])} className={cx('border-b border-r border-line px-3 py-1.5 whitespace-nowrap cursor-cell', isNum(v) && 'font-mono text-right', active && 'outline outline-2 -outline-offset-2 outline-primary bg-primary-50')}>
                                {v == null ? <span className="rounded bg-red-50 text-red-500 px-1 font-mono text-[11px]">null</span> : String(v)}
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex items-center justify-between px-4 py-2.5 border-t border-line text-xs text-muted">
                  <span>Showing {page * n + 1}–{Math.min(rows.length, page * n + n)} of {rows.length}{sel && <> · selected: <span className="font-mono text-ink">{cols[sel[1]]}</span></>}</span>
                  <div className="flex items-center gap-2">
                    <Select className="w-24" value={size} onChange={(v) => { setSize(v); setPage(0) }} options={['10', '25', '50']} />
                    <Button size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
                    <Button size="sm" disabled={(page + 1) * n >= rows.length} onClick={() => setPage(page + 1)}>Next</Button>
                  </div>
                </div>
              </>
            ) : (
              <Table head={['Column', 'Data type', 'Missing', 'Unique', 'Inferred category', 'Notes']}>
                {info.map((c) => (
                  <tr key={c.name} className={cx('hover:bg-slate-50', c.mismatch && 'bg-amber-50/40')}>
                    <td className="px-4 py-2.5 font-medium font-mono text-xs">{c.name}</td>
                    <td className="px-4 py-2.5"><Badge tone={c.mismatch ? 'amber' : 'gray'}>{c.stored}</Badge></td>
                    <td className="px-4 py-2.5 w-52"><div className="flex items-center gap-2"><span className="w-16 font-mono text-xs">{c.missing} ({((c.missing / rows.length) * 100).toFixed(1)}%)</span><Bar value={(c.missing / rows.length) * 100 * 4} tone={c.missing ? 'amber' : 'green'} /></div></td>
                    <td className="px-4 py-2.5 font-mono text-xs">{c.unique}</td>
                    <td className="px-4 py-2.5"><Badge tone="blue">{c.category}</Badge></td>
                    <td className="px-4 py-2.5 text-xs">{c.mismatch ? <span className="flex items-center gap-1.5 text-amber-700"><AlertTriangle size={12} />{c.mismatch}</span> : c.constant ? <span className="text-muted">Constant column</span> : <span className="text-muted">—</span>}</td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>
        </div>
      )}
    </div>
  )
}
