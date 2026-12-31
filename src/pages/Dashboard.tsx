import { useRef, useState } from 'react'
import { Database, Rows3, AlertTriangle, CheckCheck, Upload, FileSpreadsheet, ShieldCheck, Wand2, Download, BarChart3, ArrowRight } from 'lucide-react'
import { Badge, Button, Card, Modal, PageHeader, Table, statusTone, Bar } from '../components/ui'
import { useApp } from '../store'
import {
  duplicates,
  inconsistent,
  outlierCount,
  profile,
  totalMissing,
  type Row,
} from '../data/engine'
import { PageSkeleton, Stat, useLoading } from './shared'
import Papa from 'papaparse';

const ICONS: Record<string, typeof Upload> = { upload: Upload, shield: ShieldCheck, wand: Wand2, download: Download, chart: BarChart3 }

function parseCsvFile(file: File): Promise<{ rows: Row[]; cols: string[] }> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: 'greedy',
      dynamicTyping: (field) => {
        const name = String(field).toLowerCase().replace(/[^a-z0-9]/g, '')

        // Preserve identifiers that may contain leading zeros.
        return !/(id|code|zip|postal|phone|account)$/.test(name)
      },
      complete: (results) => {
        const cols = results.meta.fields ?? []

        if (!cols.length) {
          reject(new Error('No column headers were found in this CSV.'))
          return
        }

        const rows: Row[] = results.data
          .map((record) => {
            const source = record as Record<string, unknown>
            const row: Row = {}

            for (const col of cols) {
              const value = source[col]

              if (value === null || value === undefined || value === '') {
                row[col] = null
              } else if (
                typeof value === 'number' &&
                Number.isFinite(value)
              ) {
                row[col] = value
              } else {
                row[col] = String(value)
              }
            }

            return row
          })
          .filter((row) => cols.some((col) => row[col] !== null))

        if (!rows.length) {
          reject(new Error('The CSV does not contain any data rows.'))
          return
        }

        resolve({ rows, cols })
      },
      error: (error) => reject(error),
    })
  })
}

export function UploadModal() {
  const {
    upload,
    setUpload,
    notify,
    go,
    addDataset,
    setActiveDataset,
  } = useApp()

  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const close = () => {
    if (busy) return

    setUpload(false)
    setFile(null)

    if (input.current) {
      input.current.value = ''
    }
  }

  const start = async () => {
    if (!file || busy) return

    setBusy(true)

    try {
      // 1. Parse the CSV in the browser.
      const { rows, cols } = await parseCsvFile(file)

      // 2. Send the parsed dataset to the Python backend.
      const response = await fetch('http://127.0.0.1:8000/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ rows, cols }),
      })

      const analysis = await response.json()

      if (!response.ok) {
        throw new Error(
          analysis.detail || 'The backend could not analyze this dataset.'
        )
      }

      // 3. Count actual missing values.
      const missing = rows.reduce(
        (total, row) =>
          total + cols.filter((col) => row[col] === null).length,
        0
      )

      // 4. Store the dataset and its diagnosis.
      setActiveDataset({
        name: file.name,
        rows,
        cols,
        analysis,
      })

      // 5. Add it to the dataset list.
      addDataset({
        name: file.name,
        rows: rows.length,
        cols: cols.length,
        missing,
        status: missing > 0 ? 'Needs attention' : 'Good',
        updated: 'Just now',
        size:
          file.size < 1024
            ? `${file.size} B`
            : file.size < 1024 * 1024
              ? `${(file.size / 1024).toFixed(1)} KB`
              : `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
      })

      setUpload(false)
      setFile(null)

      if (input.current) {
        input.current.value = ''
      }

      notify(
        'Dataset analyzed',
        `${file.name} — ${rows.length.toLocaleString()} rows and ${cols.length} columns.`
      )

      go('Data Profiling')
    } catch (error) {
      notify(
        'Upload failed',
        error instanceof Error ? error.message : 'An unexpected error occurred.',
        'error'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={upload}
      onClose={close}
      title="Upload dataset"
      footer={
        <>
          <Button onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!file || busy}
            onClick={start}
          >
            {busy ? 'Analyzing…' : 'Upload & analyze'}
          </Button>
        </>
      }
    >
      <input
        ref={input}
        type="file"
        hidden
        accept=".csv,text/csv"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />

      <button
        onClick={() => input.current?.click()}
        disabled={busy}
        className="w-full rounded-lg border-2 border-dashed border-line hover:border-primary hover:bg-primary-50/40 transition-colors py-8 flex flex-col items-center gap-2 cursor-pointer disabled:opacity-50"
      >
        <div className="size-10 rounded-full bg-primary-50 text-primary flex items-center justify-center">
          <FileSpreadsheet size={20} />
        </div>

        <div className="text-[13px] font-medium">
          {file?.name || 'Click to choose a CSV file'}
        </div>

        <div className="text-xs text-muted">
          CSV files supported for now.
        </div>

        {file && (
          <div className="text-xs text-muted">
            {(file.size / 1024).toFixed(1)} KB
          </div>
        )}
      </button>

      {busy && (
        <p className="mt-4 text-xs text-muted">
          Parsing your dataset and running the Python analysis…
        </p>
      )}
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
