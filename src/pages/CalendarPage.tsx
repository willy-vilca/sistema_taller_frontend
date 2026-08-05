import { useQuery } from '@tanstack/react-query'
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, startOfMonth, startOfWeek, subMonths } from 'date-fns'
import { es } from 'date-fns/locale'
import { CalendarDays, ChevronLeft, ChevronRight, CirclePlus, ClipboardCheck, Pencil, Wrench } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { tallerApi } from '../api/taller-api'
import { EditScheduledServiceModal } from '../components/EditScheduledServiceModal'
import { ServiceDetailsModal } from '../components/ServiceDetailsModal'
import { ScheduledStatusBadge } from '../components/ScheduledServiceStatus'
import { Badge, Button, Card, EmptyState, LoadingBlock, Modal } from '../components/ui'
import { getSchedulePresentation } from '../lib/schedule-presentation'
import { cn, formatDate } from '../lib/utils'
import type { ScheduledService, ServiceRecord } from '../types/api'
import { useAuth } from '../context/useAuth'

type CalendarEvent =
  | { type: 'SERVICE'; service: ServiceRecord }
  | { type: 'SCHEDULED'; scheduledService: ScheduledService }

const weekDays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

export function CalendarPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [currentMonth, setCurrentMonth] = useState(() => startOfMonth(new Date()))
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [detailServiceId, setDetailServiceId] = useState<string | null>(null)
  const [editingScheduledService, setEditingScheduledService] = useState<ScheduledService | null>(null)
  const monthRange = useMemo(() => {
    const monthStart = startOfMonth(currentMonth)
    const monthEnd = endOfMonth(currentMonth)
    const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 })
    const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })
    return {
      days: eachDayOfInterval({ start: gridStart, end: gridEnd }),
      fromDate: format(gridStart, 'yyyy-MM-dd'),
      toDate: format(gridEnd, 'yyyy-MM-dd'),
    }
  }, [currentMonth])
  const servicesQuery = useQuery({
    queryKey: ['calendar-services', monthRange.fromDate, monthRange.toDate],
    queryFn: () => tallerApi.services.list({ fromDate: monthRange.fromDate, toDate: monthRange.toDate, page: 0, size: 500 }),
  })
  const scheduledServicesQuery = useQuery({
    queryKey: ['calendar-scheduled-services', monthRange.fromDate, monthRange.toDate],
    queryFn: () => tallerApi.scheduledServices.list({ fromDate: monthRange.fromDate, toDate: monthRange.toDate, status: 'PENDING', page: 0, size: 500 }),
  })
  const eventsByDate = useMemo(() => {
    const events = new Map<string, CalendarEvent[]>()
    const addEvent = (date: string, event: CalendarEvent) => events.set(date, [...(events.get(date) ?? []), event])
    servicesQuery.data?.content.forEach((service) => addEvent(service.serviceDate, { type: 'SERVICE', service }))
    scheduledServicesQuery.data?.content.forEach((scheduledService) => addEvent(scheduledService.scheduledDate, { type: 'SCHEDULED', scheduledService }))
    return events
  }, [scheduledServicesQuery.data?.content, servicesQuery.data?.content])
  const selectedEvents = selectedDate ? eventsByDate.get(selectedDate) ?? [] : []
  const isLoading = servicesQuery.isLoading || scheduledServicesQuery.isLoading

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 lg:px-10">
      <div className="mb-7 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between"><div><p className="text-sm font-semibold text-orange-700">Planificación</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Calendario de servicios</h1><p className="mt-2 text-sm text-slate-500">Visualiza los trabajos realizados y las próximas visitas programadas por día.</p></div><Button onClick={() => navigate('/nuevo-servicio-programado')}><CirclePlus className="size-4" /> Nueva programación</Button></div>

      <Card className="mb-5 p-4 sm:p-5"><div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold"><Legend className="bg-emerald-100 text-emerald-800" label="Servicio realizado" /><Legend className="bg-red-100 text-red-800" label="Programado atrasado" /><Legend className="bg-orange-100 text-orange-800" label="Para hoy" /><Legend className="bg-amber-100 text-amber-800" label="Próximo" /><Legend className="bg-sky-100 text-sky-800" label="Cercano" /><Legend className="bg-violet-100 text-violet-800" label="Programado" /></div></Card>

      <Card className="overflow-hidden"><div className="flex flex-col gap-4 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"><div className="flex items-center gap-2"><Button variant="secondary" onClick={() => setCurrentMonth((month) => subMonths(month, 1))} aria-label="Mes anterior"><ChevronLeft className="size-4" /></Button><Button variant="secondary" onClick={() => setCurrentMonth(startOfMonth(new Date()))}>Hoy</Button><Button variant="secondary" onClick={() => setCurrentMonth((month) => addMonths(month, 1))} aria-label="Mes siguiente"><ChevronRight className="size-4" /></Button></div><h2 className="text-lg font-bold capitalize text-slate-900">{format(currentMonth, 'MMMM yyyy', { locale: es })}</h2><p className="text-sm text-slate-500">Haz clic en un día para ver todos los detalles.</p></div>
        {isLoading ? <LoadingBlock /> : <div className="overflow-x-auto"><div className="min-w-[720px]"><div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">{weekDays.map((day) => <div key={day} className="px-3 py-3 text-center text-xs font-bold uppercase tracking-wide text-slate-500">{day}</div>)}</div><div className="grid grid-cols-7">{monthRange.days.map((day) => <CalendarDay key={day.toISOString()} day={day} currentMonth={currentMonth} events={eventsByDate.get(format(day, 'yyyy-MM-dd')) ?? []} onSelectDay={() => setSelectedDate(format(day, 'yyyy-MM-dd'))} onOpenService={setDetailServiceId} onProcessScheduled={(scheduledService) => navigate(`/nuevo-trabajo?scheduledServiceId=${scheduledService.id}`)} />)}</div></div></div>}
      </Card>

      {!isLoading && !eventsByDate.size && <Card className="mt-5"><EmptyState icon={<CalendarDays className="size-6" />} title="No hay eventos este mes" description="Prueba otro mes o crea una programación para organizar la próxima visita." /></Card>}

      <DayDetailsModal date={selectedDate} events={selectedEvents} onClose={() => setSelectedDate(null)} onAddScheduled={() => selectedDate && navigate(`/nuevo-servicio-programado?date=${selectedDate}`)} onOpenService={setDetailServiceId} onProcessScheduled={(scheduledService) => navigate(`/nuevo-trabajo?scheduledServiceId=${scheduledService.id}`)} onEditScheduled={setEditingScheduledService} canManage={user?.role === 'ADMIN'} />
      <ServiceDetailsModal serviceId={detailServiceId} onClose={() => setDetailServiceId(null)} />
      <EditScheduledServiceModal scheduledService={editingScheduledService} onClose={() => setEditingScheduledService(null)} />
    </div>
  )
}

function CalendarDay({ day, currentMonth, events, onSelectDay, onOpenService, onProcessScheduled }: { day: Date; currentMonth: Date; events: CalendarEvent[]; onSelectDay: () => void; onOpenService: (id: string) => void; onProcessScheduled: (scheduledService: ScheduledService) => void }) {
  const visibleEvents = events.slice(0, 3)
  const isCurrentMonth = isSameMonth(day, currentMonth)
  const isToday = isSameDay(day, new Date())

  return <div className={cn('min-h-36 border-b border-r border-slate-200 p-2 last:border-r-0', !isCurrentMonth && 'bg-slate-50/70 text-slate-400')}><button type="button" onClick={onSelectDay} className={cn('flex size-7 items-center justify-center rounded-full text-sm font-semibold transition hover:bg-orange-100 hover:text-orange-800', isToday && 'bg-orange-600 text-white hover:bg-orange-700 hover:text-white')}>{format(day, 'd')}</button><div className="mt-2 space-y-1.5">{visibleEvents.map((event) => event.type === 'SERVICE' ? <button type="button" key={`service-${event.service.id}`} onClick={() => onOpenService(event.service.id)} className="block w-full truncate rounded-md bg-emerald-100 px-2 py-1 text-left text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200 transition hover:bg-emerald-200" title={`Realizado: ${event.service.description}`}>✓ {event.service.licensePlate} · {event.service.description}</button> : <ScheduledEventPill key={`scheduled-${event.scheduledService.id}`} scheduledService={event.scheduledService} onClick={() => onProcessScheduled(event.scheduledService)} />)}{events.length > visibleEvents.length && <button type="button" onClick={onSelectDay} className="w-full rounded-md px-2 py-1 text-left text-[11px] font-bold text-slate-600 hover:bg-slate-100">+ {events.length - visibleEvents.length} más</button>}</div></div>
}

function ScheduledEventPill({ scheduledService, onClick }: { scheduledService: ScheduledService; onClick: () => void }) {
  const presentation = getSchedulePresentation(scheduledService)
  return <button type="button" onClick={onClick} className={cn('block w-full truncate rounded-md px-2 py-1 text-left text-[11px] font-semibold ring-1 transition hover:brightness-95', presentation.calendarClassName)} title={`Programado: ${scheduledService.description || 'Sin descripción'}`}>◷ {scheduledService.licensePlate} · {scheduledService.description || 'Servicio programado'}</button>
}

function DayDetailsModal({ date, events, onClose, onAddScheduled, onOpenService, onProcessScheduled, onEditScheduled, canManage }: { date: string | null; events: CalendarEvent[]; onClose: () => void; onAddScheduled: () => void; onOpenService: (id: string) => void; onProcessScheduled: (scheduledService: ScheduledService) => void; onEditScheduled: (scheduledService: ScheduledService) => void; canManage: boolean }) {
  return <Modal open={Boolean(date)} onClose={onClose} title={date ? `Servicios del ${formatDate(date)}` : 'Servicios del día'} description="Revisa los detalles, procesa o administra las programaciones pendientes." className="sm:max-w-3xl"><div className="mb-5 flex justify-end"><Button onClick={onAddScheduled}><CirclePlus className="size-4" /> Programar en este día</Button></div>{events.length ? <div className="space-y-3">{events.map((event) => event.type === 'SERVICE' ? <article key={`service-detail-${event.service.id}`} className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><div className="flex flex-wrap items-center gap-2"><Badge tone="green">Servicio realizado</Badge><Badge tone="orange">{event.service.licensePlate}</Badge><span className="text-sm text-slate-600">{event.service.clientName}</span></div><h3 className="mt-2 font-bold text-slate-900">{event.service.description}</h3><p className="mt-1 text-sm text-slate-600">Responsable: {event.service.responsibleUser.fullName}</p>{event.service.notes && <p className="mt-2 text-sm text-slate-600">{event.service.notes}</p>}</div><Button variant="secondary" onClick={() => onOpenService(event.service.id)}><ClipboardCheck className="size-4" /> Ver detalle</Button></div></article> : <ScheduledDayDetail key={`scheduled-detail-${event.scheduledService.id}`} scheduledService={event.scheduledService} onProcess={() => onProcessScheduled(event.scheduledService)} onEdit={() => onEditScheduled(event.scheduledService)} canManage={canManage} />)}</div> : <EmptyState icon={<CalendarDays className="size-6" />} title="No hay eventos para este día" description="Puedes crear una programación con esta fecha ya seleccionada." />}</Modal>
}

function ScheduledDayDetail({ scheduledService, onProcess, onEdit, canManage }: { scheduledService: ScheduledService; onProcess: () => void; onEdit: () => void; canManage: boolean }) {
  const presentation = getSchedulePresentation(scheduledService)
  return <article className={cn('rounded-xl border p-4', presentation.cardClassName)}><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><div className="flex flex-wrap items-center gap-2"><ScheduledStatusBadge schedule={scheduledService} /><Badge tone="orange">{scheduledService.licensePlate}</Badge><span className="text-sm text-slate-600">{scheduledService.clientName} · {scheduledService.vehicleModel}</span></div><h3 className="mt-2 font-bold text-slate-900">{scheduledService.description || 'Servicio sin descripción'}</h3><p className="mt-1 text-sm text-slate-600">{presentation.description}</p></div><div className="flex flex-wrap gap-2"><Button onClick={onProcess}><Wrench className="size-4" /> Procesar</Button>{canManage && <Button variant="secondary" onClick={onEdit}><Pencil className="size-4" /> Editar</Button>}</div></div></article>
}

function Legend({ label, className }: { label: string; className: string }) {
  return <span className={cn('rounded-full px-2.5 py-1', className)}>{label}</span>
}
