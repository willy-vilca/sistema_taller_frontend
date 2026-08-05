import { CalendarDays, CalendarPlus, CarFront, ClipboardPlus, History, LayoutDashboard, LogOut, Menu, SearchCheck, Settings, Users, Wrench } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { cn } from '../lib/utils'

const baseNavigation = [
  { to: '/nuevo-trabajo', label: 'Nuevo trabajo', icon: ClipboardPlus },
  { to: '/historial', label: 'Historial', icon: History },
  { to: '/servicios-programados', label: 'Programados', icon: CalendarPlus },
  { to: '/calendario', label: 'Calendario', icon: CalendarDays },
  { to: '/clientes', label: 'Clientes', icon: Users },
]

const adminNavigation = [
  { to: '/dashboard', label: 'Panel de control', icon: LayoutDashboard },
  { to: '/consultas-avanzadas', label: 'Consultas avanzadas', icon: SearchCheck },
]

export function AppShell() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const navigation = user?.role === 'ADMIN'
    ? [adminNavigation[0], ...baseNavigation, adminNavigation[1], { to: '/administracion', label: 'Administración', icon: Settings }]
    : baseNavigation

  return (
    <div className="min-h-screen bg-slate-50">
      {open && <button aria-label="Cerrar menú" onClick={() => setOpen(false)} className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden" />}
      <aside className={cn('fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-slate-900 px-4 py-5 text-slate-200 transition-transform lg:translate-x-0', open ? 'translate-x-0' : '-translate-x-full')}>
        <div className="flex items-center gap-3 border-b border-slate-700 pb-5">
          <div className="flex size-11 items-center justify-center rounded-xl bg-orange-500 text-white shadow-lg shadow-orange-950/30"><CarFront className="size-6" /></div>
          <div>
            <p className="font-bold tracking-tight text-white">Taller San Marcos</p>
            <p className="text-xs text-slate-400">Gestión de taller</p>
          </div>
        </div>

        <nav className="mt-6 space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={({ isActive }) => cn('flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition', isActive ? 'bg-orange-500 text-white shadow-sm' : 'text-slate-300 hover:bg-slate-800 hover:text-white')}
              >
                <Icon className="size-5" />
                {item.label}
              </NavLink>
            )
          })}
        </nav>

        <div className="mt-auto rounded-xl border border-slate-700 bg-slate-800/70 p-3">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-full bg-orange-100 text-sm font-bold text-orange-800">{user?.fullName.charAt(0).toUpperCase()}</div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user?.fullName}</p>
              <p className="text-xs text-slate-400">{user?.role === 'ADMIN' ? 'Administrador' : 'Empleado'}</p>
            </div>
            <button onClick={logout} aria-label="Cerrar sesión" title="Cerrar sesión" className="rounded-lg p-2 text-slate-400 hover:bg-slate-700 hover:text-white"><LogOut className="size-4" /></button>
          </div>
        </div>
      </aside>

      <main className="min-h-screen lg:pl-72">
        <header className="sticky top-0 z-20 flex h-16 items-center border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-slate-700 hover:bg-slate-100" aria-label="Abrir menú"><Menu className="size-5" /></button>
          <div className="ml-3 flex items-center gap-2 font-bold text-slate-900"><Wrench className="size-5 text-orange-600" /> Taller San Marcos</div>
        </header>
        <Outlet />
      </main>
    </div>
  )
}
