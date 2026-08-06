import { useQuery } from '@tanstack/react-query'
import { CalendarDays, Download, FileDown, FileImage, FileSpreadsheet, History, Search, Wrench } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { tallerApi } from '../api/taller-api'
import { Badge, Button, Card, EmptyState, Field, LoadingBlock, TextInput } from '../components/ui'
import { downloadHistoryAsJpg } from '../lib/history-image-export'
import { formatCurrency, formatDate } from '../lib/utils'
import type { ServiceRecord } from '../types/api'

function downloadCsv(records: ServiceRecord[]) {
  const rows = [
    ['Placa', 'Cliente', 'DNI', 'Modelo', 'Fecha', 'Próximo servicio', 'Descripción', 'Costo (S/)', 'Mecánico', 'Notas'],
    ...records.map((record) => [record.licensePlate, record.clientName, record.clientDni, record.vehicleModel, formatDate(record.serviceDate), formatDate(record.nextServiceDate), record.description, String(record.totalCost ?? ''), record.responsibleUser.fullName, record.notes ?? '']),
  ]
  const content = '\uFEFF' + rows.map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(',')).join('\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
  link.download = `historial-taller-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(link.href)
}

export function HistoryPage() {
  const [search, setSearch] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [isExportingImage, setIsExportingImage] = useState(false)
  const servicesQuery = useQuery({
    queryKey: ['services', { search, fromDate, toDate }],
    queryFn: () => tallerApi.services.list({ search, fromDate, toDate, page: 0, size: 100 }),
  })
  const statsQuery = useQuery({ queryKey: ['stats'], queryFn: tallerApi.services.stats })
  const records = servicesQuery.data?.content ?? []

  function clearFilters() {
    setSearch('')
    setFromDate('')
    setToDate('')
  }

  async function downloadJpg() {
    setIsExportingImage(true)
    try {
      await downloadHistoryAsJpg(records, { search, fromDate, toDate })
      toast.success('Imagen JPG descargada correctamente.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo generar la imagen JPG.')
    } finally {
      setIsExportingImage(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-7 lg:px-10">
      <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div><p className="text-sm font-semibold text-orange-700">Seguimiento</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Historial de servicios</h1><p className="mt-2 text-sm text-slate-500">Consulta los trabajos registrados y exporta la información cuando la necesites.</p></div>
        <div className="no-print flex flex-wrap gap-2"><Button variant="secondary" onClick={() => window.print()}><FileDown className="size-4" /> Guardar PDF</Button><Button variant="secondary" onClick={downloadJpg} loading={isExportingImage} disabled={!records.length}><FileImage className="size-4" /> Descargar JPG</Button><Button variant="secondary" onClick={() => downloadCsv(records)} disabled={!records.length}><FileSpreadsheet className="size-4" /> Exportar Excel</Button></div>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3"><StatCard label="Clientes" value={statsQuery.data?.clients ?? '—'} icon={<History className="size-5" />} /><StatCard label="Servicios registrados" value={statsQuery.data?.services ?? '—'} icon={<Wrench className="size-5" />} /><StatCard label="Ingresos acumulados" value={statsQuery.data ? formatCurrency(statsQuery.data.revenue) : '—'} icon={<Download className="size-5" />} /></div>

      <Card className="print-card overflow-hidden"><div className="no-print grid gap-4 border-b border-slate-200 p-5 lg:grid-cols-[1.5fr_1fr_1fr_auto]"><Field label="Buscar"><div className="relative"><Search className="pointer-events-none absolute left-3 top-3 size-4 text-slate-400" /><TextInput className="pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Placa, cliente, trabajo..." /></div></Field><Field label="Desde"><TextInput type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} /></Field><Field label="Hasta"><TextInput type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} /></Field><div className="flex items-end"><Button className="w-full" variant="ghost" onClick={clearFilters}>Limpiar filtros</Button></div></div>
        <div className="border-b border-slate-100 px-5 py-3 text-sm text-slate-500 sm:px-6">{servicesQuery.data ? `${servicesQuery.data.totalElements} servicio(s) encontrado(s)` : 'Cargando historial...'}</div>
        {servicesQuery.isLoading ? <LoadingBlock /> : records.length ? <div className="divide-y divide-slate-100">{records.map((record) => <ServiceCard key={record.id} record={record} />)}</div> : <EmptyState icon={<CalendarDays className="size-6" />} title="Aún no hay servicios" description="Los trabajos que registres aparecerán aquí junto con el historial de cada vehículo." />}
      </Card>
    </div>
  )
}

function StatCard({ label, value, icon }: { label: string; value: string | number; icon: ReactNode }) {
  return <Card className="p-5"><div className="flex items-start justify-between"><div><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</p></div><div className="rounded-lg bg-orange-50 p-2.5 text-orange-700">{icon}</div></div></Card>
}

function ServiceCard({ record }: { record: ServiceRecord }) {
  return <article className="print-card p-5 transition hover:bg-slate-50 sm:p-6"><div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Badge tone="orange">{record.licensePlate}</Badge><Badge tone="slate">{record.clientName}</Badge><span className="text-sm text-slate-500">{record.vehicleModel}</span></div><h2 className="mt-3 text-base font-bold text-slate-900">{record.description}</h2><p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500"><Wrench className="size-4" /> Responsable: {record.responsibleUser.fullName}</p>{record.notes && <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-sm leading-6 text-slate-600">{record.notes}</p>}</div><div className="shrink-0 text-left sm:text-right"><p className="font-semibold text-slate-900">{formatDate(record.serviceDate)}</p>{record.totalCost !== null && <p className="mt-1 font-bold text-emerald-700">{formatCurrency(record.totalCost)}</p>}{record.nextServiceDate && <p className="mt-3 text-xs text-amber-700">Próximo: {formatDate(record.nextServiceDate)}</p>}</div></div></article>
}
