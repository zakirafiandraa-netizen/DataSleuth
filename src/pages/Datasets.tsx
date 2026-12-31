import { useState } from 'react'
import { FileSpreadsheet, Upload, Trash2 } from 'lucide-react'
import { Badge, Button, Card, Input, PageHeader, Table, statusTone } from '../components/ui'
import { useApp } from '../store'
import { Stepper } from '../components/layout'
import { PageSkeleton, useLoading } from './shared'

export default function Datasets() {
  const { go, setUpload, notify, datasets } = useApp()
  const [q, setQ] = useState('')
  const loading = useLoading(350)
  return (
    <div>
      <PageHeader title="My Datasets" desc="All datasets in your workspace." actions={<Button variant="primary" icon={<Upload size={14} />} onClick={() => setUpload(true)}>Upload Dataset</Button>} />
      <Stepper />
      {loading ? <PageSkeleton /> : (
        <Card pad={false} className="anim-in" title="Datasets" action={<div className="w-56"><Input placeholder="Filter by name…" value={q} onChange={(e) => setQ(e.target.value)} /></div>}>
          <Table head={['Name', 'Rows', 'Columns', 'Missing', 'Size', 'Quality', 'Updated', '']}>
            {datasets.filter((d) => d.name.toLowerCase().includes(q.toLowerCase())).map((d) => (
              <tr key={d.name} className="hover:bg-slate-50">
                <td className="px-4 py-2.5"><button onClick={() => go('Data Profiling')} className="flex items-center gap-2 font-medium hover:text-primary cursor-pointer"><FileSpreadsheet size={14} className="text-muted" />{d.name}{d.active && <Badge tone="blue">Active</Badge>}</button></td>
                <td className="px-4 py-2.5 font-mono text-xs">{d.rows.toLocaleString()}</td>
                <td className="px-4 py-2.5 font-mono text-xs">{d.cols}</td>
                <td className="px-4 py-2.5 font-mono text-xs">{d.missing.toLocaleString()}</td>
                <td className="px-4 py-2.5 text-muted">{d.size}</td>
                <td className="px-4 py-2.5"><Badge dot tone={statusTone(d.status) as 'green'}>{d.status}</Badge></td>
                <td className="px-4 py-2.5 text-muted">{d.updated}</td>
                <td className="px-4 py-2.5 text-right"><Button size="sm" variant="ghost" onClick={() => notify('Delete disabled in demo', undefined, 'info')} aria-label="Delete"><Trash2 size={13} /></Button></td>
              </tr>
            ))}
          </Table>
        </Card>
      )}
    </div>
  )
}
