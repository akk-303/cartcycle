import { lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { DataProvider } from './data/DataProvider'

const DashboardPage = lazy(() =>
  import('./features/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)
const ListsPage = lazy(() =>
  import('./features/ListsPage').then((m) => ({ default: m.ListsPage })),
)
const TemplatesPage = lazy(() =>
  import('./features/TemplatesPage').then((m) => ({ default: m.TemplatesPage })),
)
const CyclesPage = lazy(() =>
  import('./features/CyclesPage').then((m) => ({ default: m.CyclesPage })),
)
const PantryPage = lazy(() =>
  import('./features/PantryPage').then((m) => ({ default: m.PantryPage })),
)
const HistoryPage = lazy(() =>
  import('./features/HistoryPage').then((m) => ({ default: m.HistoryPage })),
)
const SettingsPage = lazy(() =>
  import('./features/SettingsPage').then((m) => ({ default: m.SettingsPage })),
)

const BASENAME = import.meta.env.BASE_URL.replace(/\/$/, '')

export default function App() {
  return (
    <DataProvider>
      <BrowserRouter basename={BASENAME}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<DashboardPage />} />
            <Route path="lists" element={<ListsPage />} />
            <Route path="templates" element={<TemplatesPage />} />
            <Route path="cycles" element={<CyclesPage />} />
            <Route path="pantry" element={<PantryPage />} />
            <Route path="history" element={<HistoryPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </DataProvider>
  )
}
