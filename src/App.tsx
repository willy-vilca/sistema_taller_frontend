import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AppShell } from './components/AppShell'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './context/useAuth'
import { ClientsPage } from './pages/ClientsPage'
import { AdminDashboardPage } from './pages/AdminDashboardPage'
import { AdvancedAnalyticsPage } from './pages/AdvancedAnalyticsPage'
import { CalendarPage } from './pages/CalendarPage'
import { HistoryPage } from './pages/HistoryPage'
import { LoginPage } from './pages/LoginPage'
import { NewServicePage } from './pages/NewServicePage'
import { NewScheduledServicePage } from './pages/NewScheduledServicePage'
import { ScheduledServicesPage } from './pages/ScheduledServicesPage'
import { UsersPage } from './pages/UsersPage'

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
})

function ProtectedLayout() {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <AppShell /> : <Navigate to="/login" replace />
}

function AdminRoute({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  return user?.role === 'ADMIN' ? children : <Navigate to="/nuevo-trabajo" replace />
}

function HomeRedirect() {
  const { user } = useAuth()
  return <Navigate to={user?.role === 'ADMIN' ? '/dashboard' : '/nuevo-trabajo'} replace />
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedLayout />}>
            <Route index element={<HomeRedirect />} />
            <Route path="/dashboard" element={<AdminRoute><AdminDashboardPage /></AdminRoute>} />
            <Route path="/consultas-avanzadas" element={<AdminRoute><AdvancedAnalyticsPage /></AdminRoute>} />
            <Route path="/nuevo-trabajo" element={<NewServicePage />} />
            <Route path="/nuevo-servicio-programado" element={<NewScheduledServicePage />} />
            <Route path="/historial" element={<HistoryPage />} />
            <Route path="/servicios-programados" element={<ScheduledServicesPage />} />
            <Route path="/calendario" element={<CalendarPage />} />
            <Route path="/clientes" element={<ClientsPage />} />
            <Route path="/administracion" element={<AdminRoute><UsersPage /></AdminRoute>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster richColors position="top-right" />
      </AuthProvider>
    </QueryClientProvider>
  )
}
