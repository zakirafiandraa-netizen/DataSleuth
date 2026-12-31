import { useRef, useState } from 'react'
import { Database, Rows3, AlertTriangle, CheckCheck, Upload, FileSpreadsheet, ShieldCheck, Wand2, Download, BarChart3, ArrowRight } from 'lucide-react'
import { Badge, Button, Card, Modal, PageHeader, Table, statusTone, Bar } from '../components/ui'
import { useApp } from '../store'
import { duplicates, inconsistent, outlierCount, profile, totalMissing } from '../data/engine'
import { PageSkeleton, Stat, useLoading } from './shared'

const ICONS: Record<string, typeof Upload> = { upload: Upload, shield: ShieldCheck, wand: Wand2, download: Download, chart: BarChart3 }

export function UploadModal() {
  const { upload, setUpload, notify, go, addDataset } = useApp()
  const [file, setFile] = useState('')
  const [fileSize, setFileSize] = useState('')
  const [prog, setProg] = useState(0)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const close = () => { setUpload(false); setFile(''); setFileSize(''); setProg(0); setBusy(false) }
  const start = () => {
    setBusy(true)
    let p = 0
    const t = setInterval(() => {
      p += 12 + Math.random() * 14
      setProg(Math.min(100, p))
      if (p >= 100) {
        clearInterval(t)
        setTimeout(() => {
          const name = file || 'telco_churn_sample.csv'
          if (file) {
            addDataset({
              name,
              rows: 0,
              cols: 0,
              missing: 0,
              status: 'Good',
              updated: 'Just now',
              size: fileSize || '—',
            })
          }
          close()
          notify('Dataset uploaded', `${name} was added to your workspace.`)
          go('Data Profiling')
        }, 350)
      }
    }, 180)
  }
  return (
    <Modal open={upload} onClose={close} title="Upload dataset" footer={<><Button onClick={close}>Cancel</Button><Button variant="primary" disabled={busy} onClick={start}>{busy ? 'Uploading…' : 'Upload & profile'}</Button></>}>
      <input ref={input} type="file" hidden accept=".csv,.json,.parquet,.xlsx" onChange={(e) => {
        const f = e.target.files?.[0]
        setFile(f?.name ?? '')
        setFileSize(f ? (f.size < 1024 ? `${f.size} B` : f.size < 1024 * 1024 ? `${(f.size / 1024).toFixed(1)} KB` : `${(f.size / (1024 * 1024)).toFixed(1)} MB`) : '')
      }} />
      <button onClick={() => input.current?.click()} className="w-full rounded-lg border-2 border-dashed border-line hover:border-primary hover:bg-primary-50/40 transition-colors py-8 flex flex-col items-center gap-2 cursor-pointer">
        <div className="size-10 rounded-full bg-primary-50 text-primary flex items-center justify-center"><FileSpreadsheet size={20} /></div>
        <div className="text-[13px] font-medium">{file || 'Click to choose a file or drag it here'}</div>
        <div className="text-xs text-muted">CSV, JSON, Parquet or XLSX up to 500 MB. Leave empty to use the sample.</div>
      </button>
      {busy && <div className="mt-4"><div className="flex justify-between text-xs text-muted mb-1"><span>{prog < 60 ? 'Uploading…' : prog < 100 ? 'Inferring schema…' : 'Done'}</span><span>{Math.round(prog)}%</span></div><Bar value={prog} /></div>}
    </Modal>
  )
}

export default function Dashboard() {
  const { go, setUpload, datasets, processed, applied, history } = useApp()
  const loading = useLoading()
  const pRows = processed.rows
  const pCols = processed.cols
  const miss = totalMissing(pRows, pCols)
  const dups = duplicates(pRows, pCols)
  const colInfo = profile(pRows, pCols)
  const typeMismatches = colInfo.filter((c) => c.mismatch).length
  const constants = colInfo.filter((c) => c.constant).length
  const outliers = pCols.reduce((s, c) => s + outlierCount(pRows, c), 0)
  const incons = pCols.reduce((s, c) => s + inconsistent(pRows, c).length, 0)
  const issueCount =
    (miss > 0 ? 1 : 0) +
    (dups > 0 ? 1 : 0) +
    typeMismatches +
    constants +
    (outliers > 0 ? 1 : 0) +
    (incons > 0 ? 1 : 0)
  const highSeverity = (miss > 0 ? 1 : 0) + (dups > 0 ? 1 : 0) + typeMismatches
  return (
    <div>
      <PageHeader title="Overview" desc="Profile, assess and prepare datasets for modeling." actions={<Button variant="primary" icon={<Upload size={14} />} onClick={() => setUpload(true)}>Upload Dataset</Button>} />
      {loading ? <PageSkeleton /> : (
        <div className="space-y-5 anim-in">
          <div className="grid grid-cols-4 gap-4">
            <Stat label="Total datasets" value={String(datasets.length)} icon={<Database size={14} />} delta={`${datasets.filter((d) => !d.builtin).length} imported this session`} up={datasets.length > 1} />
            <Stat label="Analyzed records" value={pRows.length.toLocaleString()} icon={<Rows3 size={14} />} delta={`${pCols.length} columns`} up />
            <Stat label="Open quality issues" value={String(issueCount)} icon={<AlertTriangle size={14} />} delta={`${highSeverity} high severity`} />
            <Stat label="Preprocessing jobs done" value={String(applied.length)} icon={<CheckCheck size={14} />} delta={applied.length ? `${processed.resolvedMissing} nulls resolved` : 'No steps applied yet'} up={applied.length > 0} />
          </div>
          <div className="grid grid-cols-3 gap-5">
            <Card className="col-span-2" title="Recent datasets" action={<Button size="sm" variant="ghost" onClick={() => go('My Datasets')}>View all <ArrowRight size={12} /></Button>} pad={false}>
              <Table head={['Dataset', 'Rows', 'Columns', 'Missing values', 'Quality']}>
                {datasets.map((d) => (
                  <tr key={d.name} onClick={() => go('Data Profiling')} className="hover:bg-slate-50 cursor-pointer">
                    <td className="px-4 py-2.5 font-medium"><span className="flex items-center gap-2"><FileSpreadsheet size={14} className="text-muted" />{d.name}</span></td>
                    <td className="px-4 py-2.5 font-mono text-xs">{d.rows.toLocaleString()}</td>
                    <td className="px-4 py-2.5 font-mono text-xs">{d.cols}</td>
                    <td className="px-4 py-2.5 font-mono text-xs">{d.missing.toLocaleString()}</td>
                    <td className="px-4 py-2.5"><Badge dot tone={statusTone(d.status) as 'green'}>{d.status}</Badge></td>
                  </tr>
                ))}
              </Table>
            </Card>
            <Card title="Recent activity">
              {history.length ? (
                <ul className="space-y-4">
                  {history.slice(-5).reverse().map((a, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="size-7 shrink-0 rounded-md bg-slate-50 border border-line flex items-center justify-center text-muted"><Wand2 size={13} /></span>
                      <div><div className="text-[13px] leading-snug">{a.text}</div><div className="text-xs text-muted mt-0.5">{a.when}</div></div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[13px] text-muted">No activity in this session yet.</p>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
