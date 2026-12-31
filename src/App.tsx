import { AppProvider, useApp } from './store'
import { Sidebar, Toasts, Topbar } from './components/layout'
import Dashboard, { UploadModal } from './pages/Dashboard'
import Datasets from './pages/Datasets'
import Profiling from './pages/Profiling'
import Quality from './pages/Quality'
import Statistics from './pages/Statistics'
import Studio from './pages/Studio'
import Export from './pages/Export'
import Settings from './pages/Settings'

function Shell() {
  const { page } = useApp()
  const view = {
    Overview: <Dashboard />, 'My Datasets': <Datasets />, 'Data Profiling': <Profiling />, 'Quality Assessment': <Quality />,
    'Statistical Analysis': <Statistics />, 'Transformation Studio': <Studio />, 'Export History': <Export />, Settings: <Settings />,
  }[page]
  return (
    <div className="min-h-screen pl-60">
      <Sidebar />
      <Topbar />
      <main key={page} className="p-6 min-w-[1000px]">{view}</main>
      <UploadModal />
      <Toasts />
    </div>
  )
}
export default function App() {
  return <AppProvider><Shell /></AppProvider>
}
