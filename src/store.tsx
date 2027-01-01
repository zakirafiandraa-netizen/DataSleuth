import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react'
import { RAW_ROWS, COLUMNS } from './data/churn'
import { runPipeline, Step, Row } from './data/engine'

export type Page = 'Overview' | 'My Datasets' | 'Data Profiling' | 'Quality Assessment' | 'Statistical Analysis' | 'Transformation Studio' | 'Export History' | 'Settings'
export interface Toast { id: number; title: string; body?: string; tone: 'success' | 'info' | 'error' }
export interface DatasetEntry {
  name: string
  rows: number
  cols: number
  missing: number
  status: string
  updated: string
  size: string
  active?: boolean
  builtin?: boolean
}
export interface ExportEntry {
  file: string
  format: string
  rows: string
  size: string
  when: string
  by: string
}

export interface AnalysisResult {
  rows: number
  columns: number
  profile: {
    total_rows: number
    total_columns: number
    columns: Record<string, {
      data_type: string
      missing: number
      missing_percentage: number
      unique_values: number
    }>
    numeric_statistics: Record<string, Record<string, number>>
  }
  missing: any
  duplicates: any
  outliers: any[]
  data_types: {
    column: string
    stored_type: string
    numeric_as_text: boolean
    unique_values: number
    constant: boolean
  }[]
  categories: any[]
}

export interface ActiveDataset {
  name: string
  rows: Row[]
  cols: string[]
  analysis?: AnalysisResult
}

const SAMPLE_DATASET: DatasetEntry = {
  name: 'telco_churn_sample.csv',
  rows: RAW_ROWS.length,
  cols: COLUMNS.length,
  missing: RAW_ROWS.reduce((acc, r) => acc + COLUMNS.filter((c) => r[c] == null).length, 0),
  status: 'Needs attention',
  updated: 'Built-in sample',
  size: '38 KB',
  active: true,
  builtin: true,
}

interface Ctx {
  page: Page
  go: (p: Page) => void
  toasts: Toast[]
  notify: (title: string, body?: string, tone?: Toast['tone']) => void
  dismiss: (id: number) => void
  draft: Step[]
  setDraft: (s: Step[]) => void
  applied: Step[]
  apply: () => void
  undo: () => void
  processed: ReturnType<typeof runPipeline>
  upload: boolean
  setUpload: (v: boolean) => void
  rows: Row[]
  cols: string[]
  activeDataset: ActiveDataset
  setActiveDataset: (dataset: ActiveDataset) => void
  history: { when: string; text: string }[]
  datasets: DatasetEntry[]
  addDataset: (d: DatasetEntry) => void
  exports: ExportEntry[]
  addExport: (e: Omit<ExportEntry, 'when' | 'by'>) => void
}
const C = createContext<Ctx>(null as never)
export const useApp = () => useContext(C)

export function AppProvider({ children }: { children: ReactNode }) {
  const [page, setPage] = useState<Page>('Overview')
  const [toasts, setToasts] = useState<Toast[]>([])
  const [draft, setDraft] = useState<Step[]>([])
  const [applied, setApplied] = useState<Step[]>([])
  const [upload, setUpload] = useState(false)
  const [history, setHistory] = useState<{ when: string; text: string }[]>([])
  const [datasets, setDatasets] = useState<DatasetEntry[]>([SAMPLE_DATASET])
  const [exports, setExports] = useState<ExportEntry[]>([])
  const [activeDataset, setActiveDataset] = useState<ActiveDataset>({
    name: 'telco_churn_sample.csv',
    rows: RAW_ROWS,
    cols: COLUMNS,
  })

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const notify = useCallback((title: string, body?: string, tone: Toast['tone'] = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, title, body, tone }])
    setTimeout(() => dismiss(id), 4200)
  }, [dismiss])
  const processed = useMemo(
    () => runPipeline(activeDataset.rows, activeDataset.cols, applied),
    [activeDataset, applied]
  )
  const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  const value: Ctx = {
    page, go: setPage, toasts, notify, dismiss, draft, setDraft, applied, processed, upload, setUpload,
    rows: activeDataset.rows,
    cols: activeDataset.cols,
    activeDataset,
    setActiveDataset,
    history, datasets, exports,
    addDataset: (d) => setDatasets((prev) => [d, ...prev.filter((x) => x.name !== d.name)]),
    addExport: (e) => setExports((prev) => [{ ...e, when: now(), by: 'You' }, ...prev]),
    apply: () => {
      const s = draft.filter((d) => d.enabled)
      if (!s.length) return
      setApplied([...applied, ...s])
      setHistory([...history, ...s.map((x) => ({ when: now(), text: x.def + ':' + x.column + ':' + x.method }))])
      setDraft([])
    },
    undo: () => {
      if (draft.length) return setDraft(draft.slice(0, -1))
      setApplied(applied.slice(0, -1))
      setHistory(history.slice(0, -1))
    },
  }
  return <C.Provider value={value}>{children}</C.Provider>
}
