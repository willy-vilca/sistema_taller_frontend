import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, CircleDollarSign, Download, Filter, Search, SlidersHorizontal, Wrench } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { tallerApi } from '../api/taller-api'
import { Badge, Button, Card, EmptyState, Field, LoadingBlock, Select, TextInput } from '../components/ui'
import { formatCurrency, formatDate, getErrorMessage } from '../lib/utils'
import type { AnalyticsServiceFilters, AnalyticsServiceOrigin, AnalyticsServiceSort } from '../types/api'

type FilterDraft = {
  search: string
  clientId: string
  vehicleId: string
  responsibleUserId: string
  fromDate: string
  toDate: string
  minCost: string
  maxCost: string
  origin: AnalyticsServiceOrigin | ''
  hasNextService: '' | 'true' | 'false'
  sort: AnalyticsServiceSort
}

const initialFilters: FilterDraft = {
  search: '', clientId: '', vehicleId: '', responsibleUserId: '', fromDate: '', toDate: '', minCost: '', maxCost: '', origin: '', hasNextService: '', sort: 'SERVICE_DATE_DESC',
}

export function AdvancedAnalyticsPage() {
  const [draftFilters, setDraftFilters] = useState<FilterDraft>(initialFilters)
  const [appliedFilters, setAppliedFilters] = useState<FilterDraft>(initialFilters)
  const [page, setPage] = useState(0)
  const filterOptionsQuery = useQuery({ queryKey: ['analytics-filter-options'], queryFn: tallerApi.analytics.filterOptions })
  const requestFilters = useMemo(() => toRequestFilters(appliedFilters), [appliedFilters])
  const servicesQuery = useQuery({
    queryKey: ['analytics-services', requestFilters, page],
    queryFn: () => tallerApi.analytics.services({ ...requestFilters, page, size: 50 }),
  })
  const summaryQuery = useQuery({
    queryKey: ['analytics-services-summary', requestFilters],
    queryFn: () => tallerApi.analytics.servicesSummary(requestFilters),
  })
  const vehicles = filterOptionsQuery.data?.vehicles.filter((vehicle) => !draftFilters.clientId || vehicle.clientId === draftFilters.clientId) ?? []
  const records = servicesQuery.data?.content ?? []
  const summary = summaryQuery.data
  const totalOrigins = (summary?.newServiceCount ?? 0) + (summary?.scheduledCompletionCount ?? 0)

  function applyFilters() {
    setAppliedFilters(draftFilters)
    setPage(0)
  }

  function clearFilters() {
    setDraftFilters(initialFilters)
    setAppliedFilters(initialFilters)
    setPage(0)
  }

  function exportCurrentResults() {
    const rows = [
      ['Fecha', 'Cliente', 'Placa', 'Vehículo', 'Servicio', 'Origen', 'Responsable', 'Costo (S/)', 'Próximo servicio'],
      ...records.map(({ service, origin }) => [formatDate(service.serviceDate), service.clientName, service.licensePlate, service.vehicleModel, service.description, origin === 'SCHEDULED' ? 'Programado' : 'Nuevo', service.responsibleUser.fullName, String(service.totalCost ?? ''), formatDate(service.nextServiceDate)]),
    ]
    const content = '\uFEFF' + rows.map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(',')).join('\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
    link.download = `consulta-avanzada-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(link.href)
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 lg:px-10">
      <div className="mb-7"><p className="text-sm font-semibold text-orange-700">Administración</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Consultas avanzadas</h1><p className="mt-2 max-w-3xl text-sm text-slate-500">Combina filtros para revisar servicios, ingresos, responsables y el cumplimiento de las programaciones.</p></div>

      <Card className="mb-6 overflow-hidden"><div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4 sm:px-6"><div className="rounded-lg bg-orange-50 p-2 text-orange-700"><SlidersHorizontal className="size-5" /></div><div><h2 className="font-bold text-slate-900">Filtros de consulta</h2><p className="text-sm text-slate-500">Todos los filtros son combinables.</p></div></div><div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-4 sm:p-6"><Field label="Buscar"><div className="relative"><Search className="pointer-events-none absolute left-3 top-3 size-4 text-slate-400" /><TextInput className="pl-9" value={draftFilters.search} onChange={(event) => setDraftFilters({ ...draftFilters, search: event.target.value })} placeholder="Cliente, placa, trabajo..." /></div></Field><Field label="Cliente"><Select value={draftFilters.clientId} onChange={(event) => setDraftFilters({ ...draftFilters, clientId: event.target.value, vehicleId: '' })}><option value="">Todos los clientes</option>{filterOptionsQuery.data?.clients.map((client) => <option key={client.id} value={client.id}>{client.fullName} · DNI {client.dni}</option>)}</Select></Field><Field label="Vehículo"><Select value={draftFilters.vehicleId} onChange={(event) => setDraftFilters({ ...draftFilters, vehicleId: event.target.value })}><option value="">Todos los vehículos</option>{vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.licensePlate} · {vehicle.model} ({vehicle.clientName})</option>)}</Select></Field><Field label="Responsable"><Select value={draftFilters.responsibleUserId} onChange={(event) => setDraftFilters({ ...draftFilters, responsibleUserId: event.target.value })}><option value="">Todos los responsables</option>{filterOptionsQuery.data?.employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.fullName}{employee.active ? '' : ' (inactivo)'}</option>)}</Select></Field><Field label="Desde"><TextInput type="date" value={draftFilters.fromDate} onChange={(event) => setDraftFilters({ ...draftFilters, fromDate: event.target.value })} /></Field><Field label="Hasta"><TextInput type="date" value={draftFilters.toDate} onChange={(event) => setDraftFilters({ ...draftFilters, toDate: event.target.value })} /></Field><Field label="Costo mínimo (S/)"><TextInput type="number" min="0" step="0.01" value={draftFilters.minCost} onChange={(event) => setDraftFilters({ ...draftFilters, minCost: event.target.value })} placeholder="0.00" /></Field><Field label="Costo máximo (S/)"><TextInput type="number" min="0" step="0.01" value={draftFilters.maxCost} onChange={(event) => setDraftFilters({ ...draftFilters, maxCost: event.target.value })} placeholder="Sin límite" /></Field><Field label="Origen del servicio"><Select value={draftFilters.origin} onChange={(event) => setDraftFilters({ ...draftFilters, origin: event.target.value as AnalyticsServiceOrigin | '' })}><option value="">Nuevo o programado</option><option value="NEW">Servicio nuevo</option><option value="SCHEDULED">Programación completada</option></Select></Field><Field label="Próximo servicio"><Select value={draftFilters.hasNextService} onChange={(event) => setDraftFilters({ ...draftFilters, hasNextService: event.target.value as FilterDraft['hasNextService'] })}><option value="">Con o sin próxima visita</option><option value="true">Tiene próximo servicio</option><option value="false">Sin próximo servicio</option></Select></Field><Field label="Ordenar por"><Select value={draftFilters.sort} onChange={(event) => setDraftFilters({ ...draftFilters, sort: event.target.value as AnalyticsServiceSort })}><option value="SERVICE_DATE_DESC">Fecha: reciente primero</option><option value="SERVICE_DATE_ASC">Fecha: antigua primero</option><option value="COST_DESC">Costo: mayor primero</option><option value="COST_ASC">Costo: menor primero</option></Select></Field><div className="flex items-end gap-2"><Button className="flex-1" onClick={applyFilters}><Filter className="size-4" /> Aplicar</Button><Button variant="secondary" onClick={clearFilters}>Limpiar</Button></div></div></Card>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><SummaryCard label="Servicios encontrados" value={summary?.serviceCount ?? '—'} icon={<Wrench className="size-5" />} /><SummaryCard label="Ingresos generados" value={summary ? formatCurrency(summary.revenue) : '—'} icon={<CircleDollarSign className="size-5" />} /><SummaryCard label="Ticket promedio" value={summary ? formatCurrency(summary.averageTicket) : '—'} icon={<CircleDollarSign className="size-5" />} /><SummaryCard label="Programaciones completadas" value={summary?.scheduledCompletionCount ?? '—'} icon={<Filter className="size-5" />} /></div>

      <div className="mb-6 grid gap-6 xl:grid-cols-[0.8fr_1.2fr]"><Card className="p-5 sm:p-6"><h2 className="font-bold text-slate-900">Distribución de resultados</h2><p className="mt-1 text-sm text-slate-500">Origen de los servicios que coinciden con tu consulta.</p><div className="mt-6 space-y-5"><OriginBar label="Servicios nuevos" value={summary?.newServiceCount ?? 0} total={totalOrigins} className="bg-sky-500" /><OriginBar label="Programaciones completadas" value={summary?.scheduledCompletionCount ?? 0} total={totalOrigins} className="bg-orange-500" /></div></Card><Card className="p-5 sm:p-6"><h2 className="font-bold text-slate-900">Lectura rápida</h2><p className="mt-1 text-sm text-slate-500">Usa los filtros para responder preguntas concretas del negocio.</p><div className="mt-5 grid gap-3 sm:grid-cols-2"><Insight label="Ingresos por cliente o vehículo" description="Selecciona un cliente o placa y combina un rango de fechas y costo." /><Insight label="Rendimiento de responsables" description="Filtra por empleado para revisar trabajos e ingresos atribuidos." /><Insight label="Cumplimiento de programaciones" description="Compara servicios nuevos con visitas programadas completadas." /><Insight label="Seguimiento de próximas visitas" description="Muestra solo servicios que registraron o no una próxima fecha." /></div></Card></div>

      <Card className="overflow-hidden"><div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-bold text-slate-900">Resultados de servicios</h2><p className="mt-1 text-sm text-slate-500">{servicesQuery.data ? `${servicesQuery.data.totalElements} resultado(s) en total` : 'Cargando resultados...'}</p></div><Button variant="secondary" disabled={!records.length} onClick={exportCurrentResults}><Download className="size-4" /> Exportar página</Button></div>{servicesQuery.isLoading ? <LoadingBlock /> : servicesQuery.isError ? <EmptyState icon={<Filter className="size-6" />} title="No se pudo realizar la consulta" description={getErrorMessage(servicesQuery.error, 'Revisa los filtros e inténtalo nuevamente.')} /> : records.length ? <><div className="hidden overflow-x-auto lg:block"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3 font-semibold">Fecha</th><th className="px-5 py-3 font-semibold">Cliente / vehículo</th><th className="px-5 py-3 font-semibold">Servicio</th><th className="px-5 py-3 font-semibold">Origen</th><th className="px-5 py-3 font-semibold">Responsable</th><th className="px-5 py-3 text-right font-semibold">Costo</th><th className="px-5 py-3 font-semibold">Próximo</th></tr></thead><tbody className="divide-y divide-slate-100">{records.map(({ service, origin }) => <tr key={service.id} className="hover:bg-slate-50"><td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-800">{formatDate(service.serviceDate)}</td><td className="px-5 py-4"><p className="font-semibold text-slate-900">{service.clientName}</p><p className="mt-1 text-xs text-slate-500">{service.licensePlate} · {service.vehicleModel}</p></td><td className="max-w-72 px-5 py-4"><p className="truncate font-medium text-slate-800" title={service.description}>{service.description}</p></td><td className="px-5 py-4"><OriginBadge origin={origin} /></td><td className="px-5 py-4 text-slate-700">{service.responsibleUser.fullName}</td><td className="whitespace-nowrap px-5 py-4 text-right font-bold text-emerald-700">{service.totalCost === null ? '—' : formatCurrency(service.totalCost)}</td><td className="whitespace-nowrap px-5 py-4 text-slate-600">{formatDate(service.nextServiceDate)}</td></tr>)}</tbody></table></div><div className="divide-y divide-slate-100 lg:hidden">{records.map(({ service, origin }) => <article key={service.id} className="p-5"><div className="flex flex-wrap items-center justify-between gap-2"><OriginBadge origin={origin} /><span className="text-sm font-semibold text-slate-700">{formatDate(service.serviceDate)}</span></div><h3 className="mt-3 font-bold text-slate-900">{service.description}</h3><p className="mt-2 text-sm text-slate-600">{service.clientName} · {service.licensePlate} · {service.vehicleModel}</p><div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm"><span>Responsable: <strong>{service.responsibleUser.fullName}</strong></span><span className="font-bold text-emerald-700">{service.totalCost === null ? 'Sin costo' : formatCurrency(service.totalCost)}</span></div>{service.nextServiceDate && <p className="mt-2 text-sm text-amber-700">Próximo: {formatDate(service.nextServiceDate)}</p>}</article>)}</div><Pagination page={page} totalPages={servicesQuery.data?.totalPages ?? 0} onPrevious={() => setPage((current) => Math.max(0, current - 1))} onNext={() => setPage((current) => current + 1)} /></> : <EmptyState icon={<Search className="size-6" />} title="No hay resultados" description="Prueba quitando algunos filtros o usando otro rango de fechas." />}</Card>
    </div>
  )
}

function toRequestFilters(filters: FilterDraft): Omit<AnalyticsServiceFilters, 'page' | 'size'> {
  return {
    search: filters.search.trim() || undefined,
    clientId: filters.clientId || undefined,
    vehicleId: filters.vehicleId || undefined,
    responsibleUserId: filters.responsibleUserId || undefined,
    fromDate: filters.fromDate || undefined,
    toDate: filters.toDate || undefined,
    minCost: filters.minCost ? Number(filters.minCost) : undefined,
    maxCost: filters.maxCost ? Number(filters.maxCost) : undefined,
    origin: filters.origin || undefined,
    hasNextService: filters.hasNextService === '' ? undefined : filters.hasNextService === 'true',
    sort: filters.sort,
  }
}

function SummaryCard({ label, value, icon }: { label: string; value: string | number; icon: ReactNode }) {
  return <Card className="p-5"><div className="flex items-start justify-between"><div><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</p></div><div className="rounded-lg bg-orange-50 p-2.5 text-orange-700">{icon}</div></div></Card>
}

function OriginBar({ label, value, total, className }: { label: string; value: number; total: number; className: string }) {
  const percentage = total ? Math.round((value / total) * 100) : 0
  return <div><div className="mb-2 flex items-center justify-between text-sm"><span className="font-medium text-slate-700">{label}</span><span className="font-bold text-slate-900">{value} · {percentage}%</span></div><div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full transition-all ${className}`} style={{ width: `${percentage}%` }} /></div></div>
}

function Insight({ label, description }: { label: string; description: string }) {
  return <div className="rounded-xl bg-slate-50 p-4"><p className="font-semibold text-slate-900">{label}</p><p className="mt-1 text-sm leading-5 text-slate-600">{description}</p></div>
}

function OriginBadge({ origin }: { origin: AnalyticsServiceOrigin }) {
  return origin === 'SCHEDULED' ? <Badge tone="orange">Programación completada</Badge> : <Badge tone="blue">Servicio nuevo</Badge>
}

function Pagination({ page, totalPages, onPrevious, onNext }: { page: number; totalPages: number; onPrevious: () => void; onNext: () => void }) {
  return totalPages > 1 ? <div className="flex items-center justify-between border-t border-slate-200 px-5 py-4"><p className="text-sm text-slate-500">Página {page + 1} de {totalPages}</p><div className="flex gap-2"><Button variant="secondary" disabled={page === 0} onClick={onPrevious}><ChevronLeft className="size-4" /> Anterior</Button><Button variant="secondary" disabled={page + 1 >= totalPages} onClick={onNext}>Siguiente <ChevronRight className="size-4" /></Button></div></div> : null
}
