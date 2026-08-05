import { useQuery } from '@tanstack/react-query'
import { format, parseISO, startOfMonth, subDays } from 'date-fns'
import { es } from 'date-fns/locale'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AlertTriangle, CalendarClock, CircleDollarSign, ClipboardCheck, Gauge, SearchCheck, UsersRound, Wrench } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { tallerApi } from '../api/taller-api'
import { ScheduledStatusBadge } from '../components/ScheduledServiceStatus'
import { Button, Card, EmptyState, Field, LoadingBlock, TextInput } from '../components/ui'
import { formatCurrency, formatDate } from '../lib/utils'
import type { AnalyticsRanking, AnalyticsTrendPoint } from '../types/api'

const chartColors = ['#f97316', '#0ea5e9', '#10b981', '#8b5cf6', '#ec4899']

export function AdminDashboardPage() {
  const navigate = useNavigate()
  const [fromDate, setFromDate] = useState(() => format(subDays(new Date(), 29), 'yyyy-MM-dd'))
  const [toDate, setToDate] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const dashboardQuery = useQuery({
    queryKey: ['analytics-dashboard', { fromDate, toDate }],
    queryFn: () => tallerApi.analytics.dashboard({ fromDate, toDate }),
  })
  const dashboard = dashboardQuery.data
  const originData = dashboard ? [
    { name: 'Servicios nuevos', value: dashboard.newServiceCount, color: '#0ea5e9' },
    { name: 'Programaciones completadas', value: dashboard.scheduledCompletionCount, color: '#f97316' },
  ] : []
  const trendData = dashboard?.trend.map((point) => ({ ...point, label: trendLabel(point) })) ?? []

  function setPreset(preset: 'month' | '30days' | 'year') {
    const today = new Date()
    if (preset === 'month') {
      setFromDate(format(startOfMonth(today), 'yyyy-MM-dd'))
      setToDate(format(today, 'yyyy-MM-dd'))
      return
    }
    if (preset === 'year') {
      setFromDate(format(new Date(today.getFullYear(), 0, 1), 'yyyy-MM-dd'))
      setToDate(format(today, 'yyyy-MM-dd'))
      return
    }
    setFromDate(format(subDays(today, 29), 'yyyy-MM-dd'))
    setToDate(format(today, 'yyyy-MM-dd'))
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 lg:px-10">
      <div className="mb-7 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between"><div><p className="text-sm font-semibold text-orange-700">Administración</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Panel de control</h1><p className="mt-2 text-sm text-slate-500">Una vista clara de ingresos, operaciones y servicios que requieren atención.</p></div><Button variant="secondary" onClick={() => navigate('/consultas-avanzadas')}><SearchCheck className="size-4" /> Consultas avanzadas</Button></div>

      <Card className="mb-6 p-4 sm:p-5"><div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between"><div className="grid gap-3 sm:grid-cols-2"><Field label="Desde"><TextInput type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} /></Field><Field label="Hasta"><TextInput type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} /></Field></div><div className="flex flex-wrap gap-2"><Button variant="ghost" onClick={() => setPreset('month')}>Este mes</Button><Button variant="ghost" onClick={() => setPreset('30days')}>Últimos 30 días</Button><Button variant="ghost" onClick={() => setPreset('year')}>Este año</Button></div></div></Card>

      {dashboardQuery.isLoading ? <LoadingBlock /> : dashboard ? <>
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><MetricCard label="Ingresos del período" value={formatCurrency(dashboard.revenue)} detail={`${dashboard.serviceCount} servicio(s) realizado(s)`} icon={<CircleDollarSign className="size-5" />} tone="emerald" /><MetricCard label="Ticket promedio" value={formatCurrency(dashboard.averageTicket)} detail="Promedio por trabajo registrado" icon={<Gauge className="size-5" />} tone="sky" /><MetricCard label="Servicios completados" value={dashboard.serviceCount} detail={`${dashboard.newServiceCount} nuevos · ${dashboard.scheduledCompletionCount} programados`} icon={<Wrench className="size-5" />} tone="orange" /><MetricCard label="Programaciones pendientes" value={dashboard.pendingScheduledServiceCount} detail={dashboard.overdueScheduledServiceCount ? `${dashboard.overdueScheduledServiceCount} atrasado(s)` : 'Sin atrasos'} icon={<CalendarClock className="size-5" />} tone={dashboard.overdueScheduledServiceCount ? 'red' : 'violet'} /></div>

        <div className="mb-6 grid gap-6 xl:grid-cols-[1.6fr_0.9fr]"><Card className="p-5 sm:p-6"><div className="mb-5"><h2 className="font-bold text-slate-900">Ingresos y servicios en el tiempo</h2><p className="mt-1 text-sm text-slate-500">Evolución de los ingresos registrados en el período seleccionado.</p></div><div className="h-72"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trendData} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}><defs><linearGradient id="revenueGradient" x1="0" x2="0" y1="0" y2="1"><stop offset="5%" stopColor="#f97316" stopOpacity={0.35} /><stop offset="95%" stopColor="#f97316" stopOpacity={0.02} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#e2e8f0" /><XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={28} tick={{ fontSize: 12, fill: '#64748b' }} /><YAxis tickLine={false} axisLine={false} width={48} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(value) => `S/${value}`} /><Tooltip formatter={(value) => formatCurrency(Number(value))} labelStyle={{ color: '#0f172a', fontWeight: 700 }} /><Area type="monotone" dataKey="revenue" name="Ingresos" stroke="#ea580c" strokeWidth={2.5} fill="url(#revenueGradient)" /></AreaChart></ResponsiveContainer></div></Card>
          <Card className="p-5 sm:p-6"><div className="mb-4"><h2 className="font-bold text-slate-900">Origen de los trabajos</h2><p className="mt-1 text-sm text-slate-500">Diferencia entre atención nueva y programación cumplida.</p></div><div className="h-52"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={originData} dataKey="value" nameKey="name" innerRadius={56} outerRadius={78} paddingAngle={3}>{originData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip formatter={(value) => `${value} servicio(s)`} /></PieChart></ResponsiveContainer></div><div className="space-y-2">{originData.map((item) => <div key={item.name} className="flex items-center justify-between text-sm"><span className="flex items-center gap-2 text-slate-600"><span className="size-2.5 rounded-full" style={{ backgroundColor: item.color }} />{item.name}</span><span className="font-bold text-slate-900">{item.value}</span></div>)}</div></Card></div>

        <div className="mb-6 grid gap-6 xl:grid-cols-[1.15fr_1.15fr_0.9fr]"><RankingCard title="Clientes con mayor ingreso" description="Según los servicios realizados." entries={dashboard.topClients} icon={<UsersRound className="size-5" />} /><RankingCard title="Vehículos con mayor ingreso" description="Identifica los vehículos más recurrentes." entries={dashboard.topVehicles} icon={<Wrench className="size-5" />} /><RankingChart title="Rendimiento por responsable" entries={dashboard.topEmployees} /></div>

        <Card className="overflow-hidden"><div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-bold text-slate-900">Programaciones que requieren atención</h2><p className="mt-1 text-sm text-slate-500">Incluye atrasos y próximas visitas, ordenadas por fecha.</p></div><Button variant="secondary" onClick={() => navigate('/servicios-programados')}>Ver programación</Button></div>{dashboard.priorityScheduledServices.length ? <div className="divide-y divide-slate-100">{dashboard.priorityScheduledServices.map((scheduledService) => <article key={scheduledService.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div><div className="flex flex-wrap items-center gap-2"><ScheduledStatusBadge schedule={scheduledService} /><span className="text-sm font-bold text-slate-900">{scheduledService.licensePlate} · {scheduledService.clientName}</span></div><p className="mt-1 text-sm text-slate-600">{scheduledService.description || 'Servicio sin descripción'} · {scheduledService.vehicleModel}</p></div><div className="flex items-center gap-3"><span className="text-sm font-semibold text-slate-700">{formatDate(scheduledService.scheduledDate)}</span><Button onClick={() => navigate(`/nuevo-trabajo?scheduledServiceId=${scheduledService.id}`)}><ClipboardCheck className="size-4" /> Procesar</Button></div></article>)}</div> : <EmptyState icon={<CalendarClock className="size-6" />} title="No hay programaciones pendientes" description="Las próximas visitas aparecerán aquí para facilitar la planificación." />}</Card>
      </> : <EmptyState icon={<AlertTriangle className="size-6" />} title="No se pudo cargar el panel" description="Verifica el rango de fechas e inténtalo nuevamente." />}
    </div>
  )
}

function MetricCard({ label, value, detail, icon, tone }: { label: string; value: string | number; detail: string; icon: ReactNode; tone: 'emerald' | 'sky' | 'orange' | 'violet' | 'red' }) {
  const tones = { emerald: 'bg-emerald-50 text-emerald-700', sky: 'bg-sky-50 text-sky-700', orange: 'bg-orange-50 text-orange-700', violet: 'bg-violet-50 text-violet-700', red: 'bg-red-50 text-red-700' }
  return <Card className="p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</p><p className="mt-2 text-xs leading-5 text-slate-500">{detail}</p></div><div className={`rounded-xl p-2.5 ${tones[tone]}`}>{icon}</div></div></Card>
}

function RankingCard({ title, description, entries, icon }: { title: string; description: string; entries: AnalyticsRanking[]; icon: ReactNode }) {
  return <Card className="p-5 sm:p-6"><div className="mb-5 flex items-start gap-3"><div className="rounded-lg bg-orange-50 p-2 text-orange-700">{icon}</div><div><h2 className="font-bold text-slate-900">{title}</h2><p className="mt-1 text-sm text-slate-500">{description}</p></div></div>{entries.length ? <ol className="space-y-4">{entries.map((entry, index) => <li key={entry.id} className="flex items-center gap-3"><span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">{index + 1}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-900">{entry.label}</p>{entry.secondaryLabel && <p className="truncate text-xs text-slate-500">{entry.secondaryLabel}</p>}</div><div className="text-right"><p className="text-sm font-bold text-emerald-700">{formatCurrency(entry.revenue)}</p><p className="text-xs text-slate-500">{entry.serviceCount} servicio(s)</p></div></li>)}</ol> : <p className="py-8 text-center text-sm text-slate-500">Sin datos para este período.</p>}</Card>
}

function RankingChart({ title, entries }: { title: string; entries: AnalyticsRanking[] }) {
  const chartData = entries.map((entry) => ({ ...entry, shortLabel: entry.label.split(' ').slice(0, 2).join(' ') }))
  return <Card className="p-5 sm:p-6"><div className="mb-4"><h2 className="font-bold text-slate-900">{title}</h2><p className="mt-1 text-sm text-slate-500">Ingresos atribuidos a cada responsable.</p></div>{entries.length ? <div className="h-56"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} layout="vertical" margin={{ left: 0, right: 8 }}><CartesianGrid horizontal={false} stroke="#e2e8f0" /><XAxis type="number" hide /><YAxis type="category" dataKey="shortLabel" width={84} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#475569' }} /><Tooltip formatter={(value) => formatCurrency(Number(value))} /><Bar dataKey="revenue" name="Ingresos" radius={[0, 5, 5, 0]}>{chartData.map((entry, index) => <Cell key={entry.id} fill={chartColors[index % chartColors.length]} />)}</Bar></BarChart></ResponsiveContainer></div> : <p className="py-8 text-center text-sm text-slate-500">Sin datos para este período.</p>}</Card>
}

function trendLabel(point: AnalyticsTrendPoint) {
  const date = point.period.length === 7 ? `${point.period}-01` : point.period
  return format(parseISO(date), point.period.length === 7 ? 'MMM yy' : 'dd MMM', { locale: es })
}
