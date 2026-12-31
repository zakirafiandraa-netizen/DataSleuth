import { useMemo, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUp, Check, Eye, Layers, Lock, Play, Plus, Search, Trash2, Undo2, Loader2, Sigma, Binary, Scaling, Scissors, Columns3 } from 'lucide-react'
import { Badge, Button, Card, Input, Modal, Select, Toggle, cx } from '../components/ui'
import { useApp } from '../store'
import { CATALOG, Category, Step, describeStep, isNum, mean, nums, profile, runPipeline, std, totalMissing } from '../data/engine'

const CAT_ICON: Record<Category, typeof Sigma> = { Imputation: Sigma, Encoding: Binary, Scaling: Scaling, 'Outlier handling': Scissors, 'Feature management': Columns3 }

export default function Studio() {
  const { rows, cols, draft, setDraft, applied, apply, undo, processed, go, notify } = useApp()
  const [sel, setSel] = useState(CATALOG[0].id)
  const [q, setQ] = useState('')
  const def = CATALOG.find((c) => c.id === sel)!
  const info = useMemo(() => profile(processed.rows, processed.cols), [processed])
  const options = useMemo(() => {
    if (def.needs === 'none') return ['—']
    const f = info.filter((c) => (def.needs === 'numeric' ? c.stored !== 'object' : def.needs === 'categorical' ? c.stored === 'object' && c.category !== 'Identifier' : true))
    const list = f.map((c) => c.name)
    return def.id === 'impute' || def.id === 'dropna' ? info.filter((c) => c.missing).map((c) => c.name).concat(list.filter((n) => !info.find((i) => i.name === n)!.missing)) : list
  }, [def, info])
  const [column, setColumn] = useState('')
  const [method, setMethod] = useState('')
  const [param, setParam] = useState('0')
  const col = options.includes(column) ? column : options[0]
  const meth = def.methods.includes(method) ? method : def.methods[0]
  const [busy, setBusy] = useState(false)
  const [previewed, setPreviewed] = useState(false)
  const [confirm, setConfirm] = useState(false)

  const projected = useMemo(() => runPipeline(rows, cols, [...applied, ...draft]), [rows, cols, applied, draft])
  const base = processed
  const add = () => {
    setDraft([...draft, { uid: Math.random().toString(36).slice(2), def: def.id, column: col ?? '—', method: meth, param, enabled: true }])
    setPreviewed(false)
  }
  const move = (i: number, d: number) => { const n = [...draft]; const j = i + d; if (j < 0 || j >= n.length) return;[n[i], n[j]] = [n[j], n[i]]; setDraft(n) }
  const preview = () => { setBusy(true); setTimeout(() => { setBusy(false); setPreviewed(true); notify('Preview ready', `${draft.filter((d) => d.enabled).length} step(s) simulated on a copy of the data.`, 'info') }, 800) }
  const doApply = () => { apply(); setConfirm(false); setPreviewed(false); notify('Pipeline applied', 'Processed dataset is ready to compare and export.') }
  const numCols = ['tenure', 'MonthlyCharges', 'TotalCharges'].filter((c) => projected.cols.includes(c) || base.cols.includes(c))
  const stat = (r: typeof base, c: string) => { const v = nums(r.rows, c); return v.length ? { m: mean(v), s: std(v) } : null }
  const delta = (a: number, b: number) => (b === a ? 'text-muted' : b < a ? 'text-emerald-600' : 'text-primary')
  const live = draft.some((d) => d.enabled)
  const groups = (['Imputation', 'Encoding', 'Scaling', 'Outlier handling', 'Feature management'] as Category[])

  return (
    <div className="-mx-6 -my-6 flex flex-col h-[calc(100vh-56px)]">
      <div className="flex items-center justify-between px-6 h-14 bg-white border-b border-line shrink-0">
        <div>
          <h1 className="text-[15px] font-semibold tracking-tight">Transformation Studio</h1>
          <p className="text-xs text-muted">{applied.length} applied · {draft.length} pending</p>
        </div>
        <div className="flex items-center gap-2">
          <Button icon={<Undo2 size={14} />} disabled={!draft.length && !applied.length} onClick={() => { undo(); setPreviewed(false) }}>Undo</Button>
          <Button icon={busy ? <Loader2 size={14} className="animate-spin" /> : <Eye size={14} />} disabled={!draft.length || busy} onClick={preview}>Preview</Button>
          <Button variant="primary" icon={<Play size={14} />} disabled={!live} onClick={() => setConfirm(true)}>Apply pipeline</Button>
          <Button onClick={() => go('Export History')} icon={<ArrowRight size={14} />}>Compare & export</Button>
        </div>
      </div>
      <div className="flex-1 grid grid-cols-[272px_minmax(0,1fr)_332px] min-h-0">
        {/* Left */}
        <div className="bg-white border-r border-line flex flex-col min-h-0">
          <div className="p-3 border-b border-line relative"><Search size={14} className="absolute left-5.5 top-5.5 text-muted" /><Input className="pl-8" placeholder="Search transformations" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="overflow-auto p-2 space-y-3 flex-1">
            {groups.map((g) => {
              const items = CATALOG.filter((c) => c.category === g && c.name.toLowerCase().includes(q.toLowerCase()))
              if (!items.length) return null
              const I = CAT_ICON[g]
              return (
                <div key={g}>
                  <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] uppercase tracking-wide text-muted"><I size={12} />{g}</div>
                  {items.map((c) => (
                    <button key={c.id} onClick={() => setSel(c.id)} className={cx('w-full text-left rounded-md px-2.5 py-2 cursor-pointer border', sel === c.id ? 'bg-primary-50 border-primary-100' : 'border-transparent hover:bg-slate-50')}>
                      <div className={cx('text-[13px] font-medium', sel === c.id && 'text-primary')}>{c.name}</div>
                      <div className="text-xs text-muted">{c.desc}</div>
                    </button>
                  ))}
                </div>
              )
            })}
          </div>
        </div>
        {/* Center */}
        <div className="overflow-auto p-5 space-y-5 min-w-0">
          <Card title={def.name} desc={def.desc} action={<Badge tone="blue">{def.category}</Badge>}>
            <div className="grid grid-cols-3 gap-3 items-end">
              {def.needs !== 'none' ? <Select label="Column" value={col ?? ''} onChange={setColumn} options={options} /> : <div className="text-xs text-muted pb-2">Applies to the entire dataset</div>}
              <Select label="Method" value={meth} onChange={setMethod} options={def.methods} />
              {def.param && meth === 'Constant' ? <Input label={def.param.label} value={param} onChange={(e) => setParam(e.target.value)} /> : <div />}
            </div>
            {def.needs !== 'none' && options.length === 0 && <p className="text-xs text-amber-600 mt-3">No eligible columns remain for this transformation.</p>}
            <div className="mt-4 flex justify-end"><Button variant="primary" icon={<Plus size={14} />} disabled={def.needs !== 'none' && !col} onClick={add}>Add to pipeline</Button></div>
          </Card>
          <Card title="Preprocessing pipeline" desc="Steps run top to bottom" action={<Badge>{applied.length + draft.length} steps</Badge>} pad={false}>
            <ol className="divide-y divide-line">
              {applied.map((s, i) => (
                <li key={s.uid} className="flex items-center gap-3 px-4 py-2.5 bg-canvas/70">
                  <span className="size-5 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center"><Check size={12} /></span>
                  <span className="text-[13px] text-slate-600 flex-1">{i + 1}. {describeStep(s)}</span>
                  <Badge tone="green"><Lock size={10} />Applied</Badge>
                </li>
              ))}
              {draft.map((s, i) => (
                <li key={s.uid} className={cx('flex items-center gap-3 px-4 py-2.5 anim-in', !s.enabled && 'opacity-50')}>
                  <span className="size-5 rounded-full bg-primary-50 text-primary text-[11px] font-medium flex items-center justify-center">{applied.length + i + 1}</span>
                  <span className="text-[13px] flex-1 font-medium">{describeStep(s)}</span>
                  <Toggle on={s.enabled} onChange={(v) => setDraft(draft.map((d) => (d.uid === s.uid ? { ...d, enabled: v } : d)))} />
                  <Button size="sm" variant="ghost" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={13} /></Button>
                  <Button size="sm" variant="ghost" aria-label="Move down" disabled={i === draft.length - 1} onClick={() => move(i, 1)}><ArrowDown size={13} /></Button>
                  <Button size="sm" variant="ghost" aria-label="Remove" onClick={() => setDraft(draft.filter((d: Step) => d.uid !== s.uid))}><Trash2 size={13} /></Button>
                </li>
              ))}
              {!applied.length && !draft.length && (
                <li className="py-10 text-center"><Layers size={20} className="mx-auto text-slate-300" /><div className="text-[13px] font-medium mt-2">Pipeline is empty</div><div className="text-xs text-muted">Pick a transformation on the left and add it here.</div></li>
              )}
            </ol>
          </Card>
        </div>
        {/* Right */}
        <div className="bg-white border-l border-line overflow-auto p-4 space-y-4">
          <div className="flex items-center justify-between"><h2 className="text-[13px] font-semibold">Dataset impact</h2>{previewed ? <Badge tone="blue" dot>Preview</Badge> : <Badge>{live ? 'Pending changes' : 'No changes'}</Badge>}</div>
          {busy ? <div className="space-y-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-14 rounded animate-pulse bg-slate-100" />)}</div> : (
            <>
              <div className="space-y-2">
                {[['Rows', base.rows.length, projected.rows.length], ['Columns', base.cols.length, projected.cols.length], ['Missing values', totalMissing(base.rows, base.cols), totalMissing(projected.rows, projected.cols)]].map(([k, a, b]) => (
                  <div key={k as string} className="rounded-md border border-line px-3 py-2.5">
                    <div className="text-xs text-muted">{k}</div>
                    <div className="flex items-baseline gap-2 font-mono"><span className="text-muted text-sm">{a}</span><ArrowRight size={12} className="text-slate-400" /><span className={cx('text-lg font-semibold', delta(a as number, b as number))}>{b}</span>
                      {a !== b && <span className="text-xs text-muted">({(b as number) - (a as number) > 0 ? '+' : ''}{(b as number) - (a as number)})</span>}</div>
                  </div>
                ))}
              </div>
              <div>
                <div className="text-xs font-medium text-muted mb-2">Feature statistics (mean · std)</div>
                <div className="rounded-md border border-line divide-y divide-line text-xs">
                  {numCols.map((c) => {
                    const a = stat(base, c), b = stat(projected, c)
                    const changed = a && b && (Math.abs(a.m - b.m) > 1e-6 || Math.abs(a.s - b.s) > 1e-6)
                    return (
                      <div key={c} className="px-3 py-2">
                        <div className="flex items-center justify-between font-medium"><span>{c}</span>{changed && <Badge tone="blue">changed</Badge>}</div>
                        <div className="font-mono text-muted mt-1">{a ? `${a.m.toFixed(2)} · ${a.s.toFixed(2)}` : 'n/a'}{changed && b && <> <ArrowRight size={10} className="inline" /> <span className="text-ink">{b.m.toFixed(2)} · {b.s.toFixed(2)}</span></>}</div>
                      </div>
                    )
                  })}
                  {projected.cols.filter((c) => !base.cols.includes(c)).length > 0 && <div className="px-3 py-2 text-muted">+{projected.cols.filter((c) => !base.cols.includes(c)).join(', ')}</div>}
                </div>
              </div>
              <div className="text-xs text-muted flex gap-4"><span>Removed rows: <b className="text-ink font-mono">{projected.removed}</b></span><span>Modified cols: <b className="text-ink font-mono">{projected.modified.size}</b></span></div>
            </>
          )}
        </div>
      </div>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Apply preprocessing pipeline?" footer={<><Button onClick={() => setConfirm(false)}>Cancel</Button><Button variant="primary" onClick={doApply}>Apply {draft.filter((d) => d.enabled).length} steps</Button></>}>
        <p className="text-[13px] text-muted mb-3">The following steps will run on a processed copy. Your original dataset stays untouched and you can undo steps afterwards.</p>
        <ol className="space-y-1.5 text-[13px] list-decimal pl-5">{draft.filter((d) => d.enabled).map((d) => <li key={d.uid}>{describeStep(d)}</li>)}</ol>
        <div className="mt-4 text-xs rounded-md bg-canvas border border-line p-3 font-mono">rows {base.rows.length} → {projected.rows.length} · columns {base.cols.length} → {projected.cols.length}</div>
      </Modal>
    </div>
  )
}
