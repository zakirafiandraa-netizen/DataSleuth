import { useState } from 'react'
import { Button, Card, Input, PageHeader, Select, Toggle } from '../components/ui'
import { useApp } from '../store'

export default function Settings() {
  const { notify } = useApp()
  const [n, setN] = useState({ quality: true, jobs: true, digest: false })
  const [sample, setSample] = useState('10,000 rows')
  const rowsT: [keyof typeof n, string, string][] = [['quality', 'Quality alerts', 'Notify when a dataset drops below your threshold'], ['jobs', 'Job completion', 'Notify when preprocessing jobs finish'], ['digest', 'Weekly digest', 'Summary of dataset activity by email']]
  return (
    <div className="max-w-3xl">
      <PageHeader title="Settings" desc="Manage your profile and workspace defaults." actions={<Button variant="primary" onClick={() => notify('Settings saved')}>Save changes</Button>} />
      <div className="space-y-5">
        <Card title="Profile"><div className="grid grid-cols-2 gap-4"><Input label="Full name" defaultValue="Maya Chen" /><Input label="Email" defaultValue="maya@northwind.io" /></div></Card>
        <Card title="Profiling defaults"><div className="grid grid-cols-2 gap-4"><Select label="Sample size for profiling" value={sample} onChange={setSample} options={['1,000 rows', '10,000 rows', '100,000 rows', 'Full dataset']} /><Input label="Quality alert threshold" defaultValue="85" /></div></Card>
        <Card title="Notifications"><div className="divide-y divide-line">{rowsT.map(([k, t, d]) => <div key={k} className="flex items-center justify-between py-3 first:pt-0 last:pb-0"><div><div className="text-[13px] font-medium">{t}</div><div className="text-xs text-muted">{d}</div></div><Toggle on={n[k]} onChange={(v) => setN({ ...n, [k]: v })} /></div>)}</div></Card>
      </div>
    </div>
  )
}
