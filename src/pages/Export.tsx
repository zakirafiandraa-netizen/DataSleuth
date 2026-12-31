import { useState } from 'react'
import { FileJson, FileSpreadsheet, FileText, Download, ArrowRight, Wand2 } from 'lucide-react'
import { Badge, Button, Card, PageHeader, Table, Tabs } from '../components/ui'
import { Stepper } from '../components/layout'
import { useApp } from '../store'
import { describeStep, download, toCSV, totalMissing, profile, Row } from '../data/engine'

function Mini({ rows, cols, title }: { rows: Row[]; cols: string[]; title: string }) {
  return (
    <Card title={title} desc={`${rows.length} rows · ${cols.length} columns`} pad={false}>
      <div className="overflow-auto max-h-80">
        <table className="text-xs w-full">
          <thead className="sticky top-0 bg-canvas"><tr>{cols.map((c) => <th key={c} className="px-2.5 py-1.5 text-left font-medium text-muted border-b border-line whitespace-nowrap">{c}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">{rows.slice(0, 12).map((r, i) => <tr key={i}>{cols.map((c) => <td key={c} className="px-2.5 py-1.5 font-mono whitespace-nowrap">{r[c] == null ? <span className="text-red-500">null</span> : String(r[c])}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </Card>
  )
}

export default function Export() {
  const { rows, cols, processed: p, applied, notify, exports, addExport } = useApp()
  const [tab, setTab] = useState('Comparison')
  const m0 = totalMissing(rows, cols), m1 = totalMissing(p.rows, p.cols)
  const report = () => `# DataSleuth preprocessing report\n\nDataset: telco_churn_sample.csv\n\n| Metric | Original | Processed |\n|---|---|---|\n| Rows | ${rows.length} | ${p.rows.length} |\n| Columns | ${cols.length} | ${p.cols.length} |\n| Missing values | ${m0} | ${m1} |\n\n## Pipeline\n${applied.map((s, i) => `${i + 1}. ${describeStep(s)}`).join('\n') || 'No transformations applied.'}\n`
  const fmtBytes = (n: number) => (n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(1)} KB` : `${(n / (1024 * 1024)).toFixed(1)} MB`)
  const ex = (kind: string) => {
    if (kind === 'CSV') {
      const content = toCSV(p.rows, p.cols)
      download('telco_churn_processed.csv', content, 'text/csv')
      addExport({ file: 'telco_churn_processed.csv', format: 'CSV', rows: p.rows.length.toLocaleString(), size: fmtBytes(new Blob([content]).size) })
    } else if (kind === 'JSON') {
      const content = JSON.stringify(p.rows, null, 2)
      download('telco_churn_processed.json', content, 'application/json')
      addExport({ file: 'telco_churn_processed.json', format: 'JSON', rows: p.rows.length.toLocaleString(), size: fmtBytes(new Blob([content]).size) })
    } else if (kind === 'Report') {
      const content = report()
      download('preprocessing_report.md', content, 'text/markdown')
      addExport({ file: 'preprocessing_report.md', format: 'Report', rows: '—', size: fmtBytes(new Blob([content]).size) })
    } else {
      const content = JSON.stringify(applied, null, 2)
      download('pipeline.json', content, 'application/json')
      addExport({ file: 'pipeline.json', format: 'Pipeline', rows: String(applied.length), size: fmtBytes(new Blob([content]).size) })
    }
    notify('Download started', `${kind} export generated from the processed dataset.`)
  }
  const cards = [
    ['CSV', 'Comma-separated values, UTF-8', FileSpreadsheet], ['JSON', 'Array of records', FileJson], ['Report', 'Markdown preprocessing report', FileText], ['Pipeline', 'Reproducible pipeline definition (JSON)', Wand2],
  ] as const
  const stats = [['Rows removed', p.removed, `${rows.length} → ${p.rows.length}`], ['Columns modified', p.modified.size, `${cols.length} → ${p.cols.length} columns`], ['Missing values resolved', p.resolvedMissing, `${m0} → ${m1} remaining`], ['Steps applied', applied.length, 'in pipeline']]
  const info = profile(p.rows, p.cols)
  return (
    <div>
      <PageHeader title="Compare & Export" desc="Review what changed, then export the processed dataset and reports." />
      <Stepper />
      <div className="space-y-5 anim-in">
        <div className="grid grid-cols-4 gap-4">
          {stats.map(([k, v, s]) => <Card key={k as string}><div className="text-xs text-muted">{k}</div><div className="text-2xl font-semibold mt-1.5 font-mono">{v}</div><div className="text-xs text-muted mt-1 font-mono">{s}</div></Card>)}
        </div>
        {!applied.length && <div className="flex items-center gap-3 rounded-lg border border-primary-100 bg-primary-50 px-4 py-3 text-[13px] text-primary-700"><Wand2 size={15} />No pipeline applied yet, so the processed dataset equals the original. Apply steps in Transformation Studio to see changes.</div>}
        <Tabs tabs={['Comparison', 'Transformation history', 'Export history']} value={tab} onChange={setTab} />
        {tab === 'Comparison' && (
          <>
            <div className="grid grid-cols-2 gap-5"><Mini rows={rows} cols={cols} title="Original" /><Mini rows={p.rows} cols={p.cols} title="Processed" /></div>
            <Card title="Schema changes" pad={false}>
              <Table head={['Column', 'Status', 'Type']}>
                {info.map((c) => <tr key={c.name}><td className="px-4 py-2 font-mono text-xs">{c.name}</td><td className="px-4 py-2">{p.modified.has(c.name) ? <Badge tone="blue">Modified</Badge> : cols.includes(c.name) ? <Badge>Unchanged</Badge> : <Badge tone="green">New</Badge>}</td><td className="px-4 py-2 font-mono text-xs text-muted">{c.stored}</td></tr>)}
                {cols.filter((c) => !p.cols.includes(c) && !p.modified.has(c)).map((c) => <tr key={c}><td className="px-4 py-2 font-mono text-xs line-through text-muted">{c}</td><td className="px-4 py-2"><Badge tone="red">Removed</Badge></td><td /></tr>)}
              </Table>
            </Card>
          </>
        )}
        {tab === 'Transformation history' && (
          <Card title="Transformation history">
            {applied.length ? <ol className="relative border-l border-line ml-2 space-y-4">{applied.map((s, i) => <li key={s.uid} className="pl-5 relative"><span className="absolute -left-[5px] top-1.5 size-2.5 rounded-full bg-primary" /><div className="text-[13px] font-medium">{describeStep(s)}</div><div className="text-xs text-muted">Step {i + 1}</div></li>)}</ol> : <p className="text-[13px] text-muted">Nothing applied yet.</p>}
          </Card>
        )}
        {tab === 'Export history' && (
          exports.length ? (
            <Card pad={false}><Table head={['File', 'Format', 'Rows', 'Size', 'Exported', 'By', '']}>{exports.map((e, i) => <tr key={`${e.file}-${i}`} className="hover:bg-slate-50"><td className="px-4 py-2.5 font-medium font-mono text-xs">{e.file}</td><td className="px-4 py-2.5"><Badge tone="blue">{e.format}</Badge></td><td className="px-4 py-2.5 font-mono text-xs">{e.rows}</td><td className="px-4 py-2.5 text-muted">{e.size}</td><td className="px-4 py-2.5 text-muted">{e.when}</td><td className="px-4 py-2.5">{e.by}</td><td className="px-4 py-2.5 text-right"><Button size="sm" variant="ghost" onClick={() => ex(e.format)}><Download size={13} /></Button></td></tr>)}</Table></Card>
          ) : (
            <Card title="Export history"><p className="text-[13px] text-muted">No exports in this session yet. Use the download buttons below to export the processed dataset, report, or pipeline.</p></Card>
          )
        )}
        <div>
          <h2 className="text-[13px] font-semibold mb-3">Export</h2>
          <div className="grid grid-cols-4 gap-4">
            {cards.map(([k, d, I]) => (
              <Card key={k}><div className="size-8 rounded-md bg-primary-50 text-primary flex items-center justify-center"><I size={16} /></div><div className="text-[13px] font-semibold mt-3">{k === 'Report' ? 'Preprocessing report' : k === 'Pipeline' ? 'Pipeline config' : k}</div><div className="text-xs text-muted mt-0.5 mb-3">{d}</div><Button size="sm" icon={<Download size={13} />} onClick={() => ex(k)}>Download</Button></Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
