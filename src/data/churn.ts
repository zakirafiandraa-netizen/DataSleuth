import { Row } from './engine'

let seed = 42
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296)
const pick = <T,>(a: T[], w?: number[]) => {
  if (!w) return a[Math.floor(rnd() * a.length)]
  let r = rnd() * w.reduce((x, y) => x + y, 0)
  for (let i = 0; i < a.length; i++) if ((r -= w[i]) < 0) return a[i]
  return a[a.length - 1]
}
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd())

export const COLUMNS = ['customerID', 'gender', 'SeniorCitizen', 'tenure', 'Contract', 'InternetService', 'PaymentMethod', 'MonthlyCharges', 'TotalCharges', 'Region', 'Churn']

function build(): Row[] {
  const rows: Row[] = []
  const ids = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  for (let i = 0; i < 240; i++) {
    const contract = pick(['Month-to-month', 'One year', 'Two year'], [55, 21, 24])
    const net = pick(['Fiber optic', 'DSL', 'No'], [44, 34, 22])
    const tenure = Math.max(1, Math.min(72, Math.round(contract === 'Month-to-month' ? 10 + gauss() * 12 : 38 + gauss() * 20)))
    let monthly = net === 'Fiber optic' ? 88 + gauss() * 14 : net === 'DSL' ? 55 + gauss() * 11 : 21 + gauss() * 3
    monthly = +Math.max(18.25, monthly).toFixed(2)
    const pay = pick(['Electronic check', 'Mailed check', 'Bank transfer (automatic)', 'Credit card (automatic)'], [34, 23, 22, 21])
    const p = (contract === 'Month-to-month' ? 0.42 : 0.07) + (net === 'Fiber optic' ? 0.1 : 0) - tenure / 300
    rows.push({
      customerID: `${1000 + i * 7}-${ids[i % 24]}${ids[(i * 5) % 24]}${ids[(i * 11) % 24]}${ids[(i * 3) % 24]}${ids[(i * 13) % 24]}`,
      gender: pick(['Female', 'Male']),
      SeniorCitizen: rnd() < 0.16 ? 1 : 0,
      tenure,
      Contract: contract,
      InternetService: net,
      PaymentMethod: pay,
      MonthlyCharges: monthly,
      TotalCharges: (monthly * tenure * (0.97 + rnd() * 0.06)).toFixed(2),
      Region: 'US',
      Churn: rnd() < p ? 'Yes' : 'No',
    })
  }
  // inject quality problems
  for (let i = 0; i < 240; i += 17) rows[i].TotalCharges = null // 15 missing
  for (let i = 5; i < 240; i += 29) rows[i].InternetService = null
  for (let i = 9; i < 240; i += 41) rows[i].tenure = null
    ;[12, 77, 150, 201].forEach((i, k) => (rows[i].MonthlyCharges = [214.5, 238.2, 199.9, 226.35][k]))
    ;[3, 40, 99, 130, 170, 215].forEach((i) => (rows[i].PaymentMethod = i % 2 ? 'credit card auto' : 'Bank xfer (auto)'))
    ;[20, 60, 120, 180, 230].forEach((i) => rows.push({ ...rows[i], customerID: rows[i].customerID + 'X' }))
  return rows
}
export const RAW_ROWS: Row[] = build()
