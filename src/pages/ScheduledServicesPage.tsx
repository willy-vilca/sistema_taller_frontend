import { useQuery } from '@tanstack/react-query'
import { CalendarClock, CheckCircle2, CircleAlert, Clock3, Pencil, Plus, Search, Wrench } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { tallerApi } from '../api/taller-api'
import { EditScheduledServiceModal } from '../components/EditScheduledServiceModal'
import { ServiceDetailsModal } from '../components/ServiceDetailsModal'
import { ScheduledStatusBadge } from '../components/ScheduledServiceStatus'
import { Badge, Button, Card, EmptyState, Field, LoadingBlock, Select, TextInput } from '../components/ui'
import { getSchedulePresentation, getScheduleUrgency } from '../lib/schedule-presentation'
import { formatDate } from '../lib/utils'
import type { ScheduledService, ScheduledServiceStatus } from '../types/api'
import { useAuth } from '../context/useAuth'

export function ScheduledServicesPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [status, setStatus] = useState<ScheduledServiceStatus | ''>('')
  const [detailServiceId, setDetailServiceId] = useState<string | null>(null)
  const [editingScheduledService, setEditingScheduledService] = useState<ScheduledService | null>(null)
  const scheduledServicesQuery = useQuery({
    queryKey: ['scheduled-services', { search, fromDate, toDate, status }],
    queryFn: () => tallerApi.scheduledServices.list({ search, fromDate, toDate, status: status || undefined, page: 0, size: 500 }),
  })
  const scheduledServices = useMemo(() => scheduledServicesQuery.data?.content ?? [], [scheduledServicesQuery.data?.content])
  const counters = useMemo(() => {
    const pending = scheduledServices.filter((scheduledService) => scheduledService.status === 'PENDING')
    return {
      pending: pending.length,
      overdue: pending.filter((scheduledService) => getScheduleUrgency(scheduledService) === 'OVERDUE').length,
      today: pending.filter((scheduledService) => getScheduleUrgency(scheduledService) === 'TODAY').length,
    }
  }, [scheduledServices])

  function clearFilters() {
    setSearch('')
    setFromDate('')
    setToDate('')
    setStatus('')
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-7 lg:px-10">
      <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between"><div><p className="text-sm font-semibold text-orange-700">Planificación</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Servicios programados</h1><p className="mt-2 text-sm text-slate-500">Organiza las próximas visitas y completa cada programación desde un solo lugar.</p></div><Button onClick={() => navigate('/nuevo-servicio-programado')}><Plus className="size-4" /> Nueva programación</Button></div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3"><StatCard label="Pendientes en la vista" value={counters.pending} icon={<Clock3 className="size-5" />} tone="blue" /><StatCard label="Atrasados" value={counters.overdue} icon={<CircleAlert className="size-5" />} tone="red" /><StatCard label="Para hoy" value={counters.today} icon={<CalendarClock className="size-5" />} tone="orange" /></div>

      <Card className="overflow-hidden"><div className="grid gap-4 border-b border-slate-200 p-5 lg:grid-cols-[1.45fr_1fr_1fr_0.8fr_auto]"><Field label="Buscar"><div className="relative"><Search className="pointer-events-none absolute left-3 top-3 size-4 text-slate-400" /><TextInput className="pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cliente, placa, modelo o descripción" /></div></Field><Field label="Desde"><TextInput type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} /></Field><Field label="Hasta"><TextInput type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} /></Field><Field label="Estado"><Select value={status} onChange={(event) => setStatus(event.target.value as ScheduledServiceStatus | '')}><option value="">Todos</option><option value="PENDING">Pendientes</option><option value="COMPLETED">Completados</option></Select></Field><div className="flex items-end"><Button className="w-full" variant="ghost" onClick={clearFilters}>Limpiar</Button></div></div>
        <div className="border-b border-slate-100 px-5 py-3 text-sm text-slate-500 sm:px-6">{scheduledServicesQuery.data ? `${scheduledServicesQuery.data.totalElements} programación(es) encontrada(s)` : 'Cargando programaciones...'}</div>
        {scheduledServicesQuery.isLoading ? <LoadingBlock /> : scheduledServices.length ? <div className="divide-y divide-slate-100">{scheduledServices.map((scheduledService) => <ScheduledServiceCard key={scheduledService.id} scheduledService={scheduledService} onProcess={() => navigate(`/nuevo-trabajo?scheduledServiceId=${scheduledService.id}`)} onViewCompleted={() => setDetailServiceId(scheduledService.completedServiceRecordId)} onEdit={() => setEditingScheduledService(scheduledService)} canManage={user?.role === 'ADMIN'} />)}</div> : <EmptyState icon={<CalendarClock className="size-6" />} title="No hay servicios programados" description="Crea una programación para organizar el próximo trabajo de un vehículo." action={<Button onClick={() => navigate('/nuevo-servicio-programado')}><Plus className="size-4" /> Nueva programación</Button>} />}
      </Card>
      <ServiceDetailsModal serviceId={detailServiceId} onClose={() => setDetailServiceId(null)} />
      <EditScheduledServiceModal scheduledService={editingScheduledService} onClose={() => setEditingScheduledService(null)} />
    </div>
  )
}

function ScheduledServiceCard({ scheduledService, onProcess, onViewCompleted, onEdit, canManage }: { scheduledService: ScheduledService; onProcess: () => void; onViewCompleted: () => void; onEdit: () => void; canManage: boolean }) {
  const presentation = getSchedulePresentation(scheduledService)
  const isCompleted = scheduledService.status === 'COMPLETED'

  return <article className="p-5 transition hover:bg-slate-50 sm:p-6"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Badge tone="orange">{scheduledService.licensePlate}</Badge><Badge tone="slate">{scheduledService.clientName}</Badge><ScheduledStatusBadge schedule={scheduledService} /><span className="text-sm text-slate-500">{scheduledService.vehicleModel}</span></div><h2 className="mt-3 text-base font-bold text-slate-900">{scheduledService.description || 'Servicio sin descripción'}</h2><p className="mt-2 text-sm text-slate-600">Fecha programada: <span className="font-semibold">{formatDate(scheduledService.scheduledDate)}</span></p><p className="mt-1 text-sm text-slate-500">{isCompleted ? `Completado el ${formatDate(scheduledService.completedServiceDate)}` : presentation.description}</p></div><div className={`shrink-0 rounded-xl border p-3 ${presentation.cardClassName}`}><p className="text-xs font-bold uppercase tracking-wide text-slate-600">{isCompleted ? 'Estado final' : 'Prioridad'}</p><p className="mt-1 text-sm font-bold text-slate-900">{presentation.label}</p><div className="mt-3 flex flex-wrap gap-2">{isCompleted ? <Button variant="secondary" onClick={onViewCompleted}><CheckCircle2 className="size-4" /> Ver servicio realizado</Button> : <><Button onClick={onProcess}><Wrench className="size-4" /> Procesar servicio</Button>{canManage && <Button variant="secondary" onClick={onEdit}><Pencil className="size-4" /> Editar</Button>}</>}</div></div></div></article>
}

function StatCard({ label, value, icon, tone }: { label: string; value: string | number; icon: ReactNode; tone: 'blue' | 'red' | 'orange' }) {
  const iconClasses = { blue: 'bg-sky-50 text-sky-700', red: 'bg-red-50 text-red-700', orange: 'bg-orange-50 text-orange-700' }
  return <Card className="p-5"><div className="flex items-start justify-between"><div><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</p></div><div className={`rounded-lg p-2.5 ${iconClasses[tone]}`}>{icon}</div></div></Card>
}
