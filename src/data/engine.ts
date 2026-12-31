export type Cell = string | number | null
export type Row = Record<string, Cell>

export const isNum = (v: Cell): v is number => typeof v === 'number' && !Number.isNaN(v)
export const nums = (rows: Row[], c: string) => rows.map((r) => r[c]).filter(isNum)
export const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0)
export const quantile = (a: number[], q: number) => {
  if (!a.length) return 0
  const s = [...a].sort((x, y) => x - y)
  const p = (s.length - 1) * q
  const lo = Math.floor(p)
  return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (p - lo)
}
export const median = (a: number[]) => quantile(a, 0.5)
export const std = (a: number[]) => {
  if (a.length < 2) return 0
  const m = mean(a)
  return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1))
}
export const skew = (a: number[]) => {
  const s = std(a)
  if (!s) return 0
  const m = mean(a)
  return a.reduce((t, x) => t + ((x - m) / s) ** 3, 0) / a.length
}
export const mode = (rows: Row[], c: string) => {
  const f = freq(rows, c)
  return f[0]?.[0] ?? null
}
export const freq = (rows: Row[], c: string): [string, number][] => {
  const m = new Map<string, number>()
  rows.forEach((r) => r[c] != null && m.set(String(r[c]), (m.get(String(r[c])) ?? 0) + 1))
  return [...m.entries()].sort((a, b) => b[1] - a[1])
}
export const missing = (rows: Row[], c: string) => rows.filter((r) => r[c] == null).length
export const totalMissing = (rows: Row[], cols: string[]) => cols.reduce((s, c) => s + missing(rows, c), 0)

export type DType = 'numeric' | 'categorical' | 'text' | 'identifier'
export interface ColInfo {
  name: string
  dtype: string
  stored: string
  missing: number
  unique: number
  category: string
  mismatch?: string
  constant: boolean
}

export function profile(rows: Row[], cols: string[]): ColInfo[] {
  return cols.map((name) => {
    const vals = rows.map((r) => r[name]).filter((v) => v != null) as (string | number)[]
    const unique = new Set(vals).size
    const allNum = vals.length > 0 && vals.every(isNum)
    const numericStrings = !allNum && vals.length > 0 && vals.every((v) => v !== '' && !Number.isNaN(Number(v)))
    const stored = allNum ? (vals.every((v) => Number.isInteger(v)) ? 'int64' : 'float64') : 'object'
    let category = 'Categorical'
    let mismatch: string | undefined
    if (/id$/i.test(name) && unique > rows.length * 0.8) category = 'Identifier'
    else if (allNum && unique <= 2) {
      category = 'Binary flag'
      if (!/^(churn|senior)/i.test(name) && false) mismatch = undefined
    } else if (allNum) category = 'Continuous'
    else if (numericStrings) {
      category = 'Continuous'
      mismatch = 'Numeric values stored as text'
    } else if (unique > 12) category = 'Free text'
    if (allNum && unique <= 2 && /senior/i.test(name)) mismatch = 'Binary flag stored as numeric; should be categorical'
    return {
      name, stored, dtype: stored, category, mismatch,
      missing: rows.length - vals.length, unique, constant: unique <= 1 && vals.length > 0,
    }
  })
}

export function duplicates(rows: Row[], cols: string[]) {
  const seen = new Set<string>()
  let d = 0
  rows.forEach((r) => {
    const k = cols.filter((c) => !/^customerid$/i.test(c)).map((c) => r[c]).join('|')
    seen.has(k) ? d++ : seen.add(k)
  })
  return d
}

export function outlierCount(rows: Row[], c: string) {
  const v = nums(rows, c)
  const q1 = quantile(v, 0.25), q3 = quantile(v, 0.75), i = q3 - q1
  return v.filter((x) => x < q1 - 1.5 * i || x > q3 + 1.5 * i).length
}

export function inconsistent(rows: Row[], c: string) {
  const groups = new Map<string, Set<string>>()
  freq(rows, c).forEach(([v]) => {
    const k = v.toLowerCase().replace(/[^a-z]/g, '').replace('automatic', 'auto')
    const k2 = k.replace('creditcardauto', 'creditcard').replace('bankxfer', 'banktransfer')
    groups.set(k2, (groups.get(k2) ?? new Set()).add(v))
  })
  return [...groups.values()].filter((s) => s.size > 1)
}

// ---------- transformation catalog ----------
export type Category = 'Imputation' | 'Encoding' | 'Scaling' | 'Outlier handling' | 'Feature management'
export interface TransformDef {
  id: string
  category: Category
  name: string
  desc: string
  methods: string[]
  needs: 'numeric' | 'categorical' | 'any' | 'none'
  param?: { label: string; default: string }
}
export const CATALOG: TransformDef[] = [
  { id: 'impute', category: 'Imputation', name: 'Impute missing values', desc: 'Fill nulls using a statistic', methods: ['Mean', 'Median', 'Mode', 'Constant'], needs: 'any', param: { label: 'Constant value (if Constant)', default: '0' } },
  { id: 'dropna', category: 'Imputation', name: 'Drop rows with nulls', desc: 'Remove incomplete records', methods: ['Any selected column'], needs: 'any' },
  { id: 'onehot', category: 'Encoding', name: 'One-hot encoding', desc: 'Binary column per category', methods: ['Drop first', 'Keep all'], needs: 'categorical' },
  { id: 'label', category: 'Encoding', name: 'Label encoding', desc: 'Integer code per category', methods: ['Alphabetical', 'By frequency'], needs: 'categorical' },
  { id: 'standard', category: 'Scaling', name: 'Standardization', desc: 'Zero mean, unit variance', methods: ['Z-score'], needs: 'numeric' },
  { id: 'minmax', category: 'Scaling', name: 'Min-max scaling', desc: 'Rescale to a range', methods: ['0 to 1'], needs: 'numeric' },
  { id: 'clip', category: 'Outlier handling', name: 'Clip outliers', desc: 'Winsorize at IQR fences', methods: ['IQR 1.5x', 'IQR 3x'], needs: 'numeric' },
  { id: 'rmout', category: 'Outlier handling', name: 'Remove outlier rows', desc: 'Drop rows beyond fences', methods: ['IQR 1.5x', 'IQR 3x'], needs: 'numeric' },
  { id: 'dedupe', category: 'Feature management', name: 'Remove duplicates', desc: 'Drop exact duplicate rows', methods: ['Keep first'], needs: 'none' },
  { id: 'cast', category: 'Feature management', name: 'Convert to numeric', desc: 'Fix text-typed numbers', methods: ['Coerce errors to null'], needs: 'any' },
  { id: 'normcat', category: 'Feature management', name: 'Normalize categories', desc: 'Merge inconsistent labels', methods: ['Lowercase + merge variants'], needs: 'categorical' },
  { id: 'drop', category: 'Feature management', name: 'Drop column', desc: 'Remove an unneeded feature', methods: ['Drop'], needs: 'any' },
]
export interface Step { uid: string; def: string; column: string; method: string; param?: string; enabled: boolean }

export interface Result { rows: Row[]; cols: string[]; removed: number; modified: Set<string>; resolvedMissing: number }

export function describeStep(s: Step) {
  const d = CATALOG.find((c) => c.id === s.def)!
  const t = d.needs === 'none' ? '' : ` on ${s.column}`
  return `${d.name}${t} (${s.method})`
}

function applyStep(res: Result, s: Step) {
  let { rows, cols } = res
  const c = s.column
  const mod = (x: string) => res.modified.add(x)
  switch (s.def) {
    case 'impute': {
      const before = missing(rows, c)
      let fill: Cell = null
      if (s.method === 'Mean') fill = +mean(nums(rows, c)).toFixed(2)
      else if (s.method === 'Median') fill = median(nums(rows, c))
      else if (s.method === 'Mode') fill = mode(rows, c)
      else fill = isNaN(Number(s.param)) || s.param === '' ? s.param ?? '' : Number(s.param)
      rows = rows.map((r) => (r[c] == null ? { ...r, [c]: fill } : r))
      res.resolvedMissing += before
      if (before) mod(c)
      break
    }
    case 'dropna': {
      const n = rows.length
      const miss = rows.filter((r) => r[c] == null).length
      rows = rows.filter((r) => r[c] != null)
      res.removed += n - rows.length
      res.resolvedMissing += miss
      mod(c)
      break
    }
    case 'onehot': {
      const cats = freq(rows, c).map(([v]) => v).sort()
      const use = s.method === 'Drop first' ? cats.slice(1) : cats
      rows = rows.map((r) => {
        const o: Row = {}
        Object.keys(r).forEach((k) => k !== c && (o[k] = r[k]))
        use.forEach((v) => (o[`${c}_${v}`] = r[c] == null ? null : r[c] === v ? 1 : 0))
        return o
      })
      cols = cols.filter((x) => x !== c).concat(use.map((v) => `${c}_${v}`))
      use.forEach((v) => mod(`${c}_${v}`))
      break
    }
    case 'label': {
      const cats = s.method === 'By frequency' ? freq(rows, c).map(([v]) => v) : freq(rows, c).map(([v]) => v).sort()
      rows = rows.map((r) => ({ ...r, [c]: r[c] == null ? null : cats.indexOf(String(r[c])) }))
      mod(c)
      break
    }
    case 'standard': {
      const v = nums(rows, c), m = mean(v), sd = std(v) || 1
      rows = rows.map((r) => (isNum(r[c]) ? { ...r, [c]: +(((r[c] as number) - m) / sd).toFixed(3) } : r))
      mod(c)
      break
    }
    case 'minmax': {
      const v = nums(rows, c), lo = Math.min(...v), hi = Math.max(...v)
      rows = rows.map((r) => (isNum(r[c]) ? { ...r, [c]: +(((r[c] as number) - lo) / (hi - lo || 1)).toFixed(3) } : r))
      mod(c)
      break
    }
    case 'clip':
    case 'rmout': {
      const v = nums(rows, c), k = s.method.includes('3') ? 3 : 1.5
      const q1 = quantile(v, 0.25), q3 = quantile(v, 0.75), lo = q1 - k * (q3 - q1), hi = q3 + k * (q3 - q1)
      if (s.def === 'clip') rows = rows.map((r) => (isNum(r[c]) ? { ...r, [c]: Math.min(hi, Math.max(lo, r[c] as number)) } : r))
      else {
        const n = rows.length
        rows = rows.filter((r) => !isNum(r[c]) || ((r[c] as number) >= lo && (r[c] as number) <= hi))
        res.removed += n - rows.length
      }
      mod(c)
      break
    }
    case 'dedupe': {
      const seen = new Set<string>(), n = rows.length
      rows = rows.filter((r) => {
        const k = cols.filter((x) => !/^customerid$/i.test(x)).map((x) => r[x]).join('|')
        if (seen.has(k)) return false
        seen.add(k)
        return true
      })
      res.removed += n - rows.length
      break
    }
    case 'cast':
      rows = rows.map((r) => {
        const n = Number(r[c])
        return { ...r, [c]: r[c] == null || r[c] === '' || Number.isNaN(n) ? null : n }
      })
      mod(c)
      break
    case 'normcat': {
      const groups = inconsistent(rows, c)
      const map = new Map<string, string>()
      groups.forEach((g) => {
        const arr = [...g]
        const canon = freq(rows, c).find(([v]) => g.has(v))![0]
        arr.forEach((v) => map.set(v, canon))
      })
      rows = rows.map((r) => (r[c] != null && map.has(String(r[c])) ? { ...r, [c]: map.get(String(r[c]))! } : r))
      mod(c)
      break
    }
    case 'drop':
      rows = rows.map((r) => {
        const o = { ...r }
        delete o[c]
        return o
      })
      cols = cols.filter((x) => x !== c)
      break
  }
  res.rows = rows
  res.cols = cols
}

export function runPipeline(rows: Row[], cols: string[], steps: Step[]): Result {
  const res: Result = { rows, cols, removed: 0, modified: new Set(), resolvedMissing: 0 }
  steps.filter((s) => s.enabled).forEach((s) => {
    if (s.column && s.column !== '—' && !res.cols.includes(s.column) && CATALOG.find((d) => d.id === s.def)!.needs !== 'none') return
    applyStep(res, s)
  })
  return res
}

export const toCSV = (rows: Row[], cols: string[]) =>
  [cols.join(','), ...rows.map((r) => cols.map((c) => (r[c] == null ? '' : /[",\n]/.test(String(r[c])) ? `"${String(r[c]).replace(/"/g, '""')}"` : r[c])).join(','))].join('\n')

export function download(name: string, text: string, type = 'text/plain') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
