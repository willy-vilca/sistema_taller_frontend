import { useQuery } from '@tanstack/react-query'
import { CalendarDays, CarFront, ClipboardList, History, UserRound, Wrench } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { tallerApi } from '../api/taller-api'
import { formatCurrency, formatDate } from '../lib/utils'
import type { Vehicle } from '../types/api'
import { Badge, Button, EmptyState, LoadingBlock, Modal } from './ui'

export function VehicleServiceHistoryCard({ vehicle, onSelect }: { vehicle: Vehicle; onSelect: () => void }) {
  const [historyOpen, setHistoryOpen] = useState(false)
  const historyQuery = useQuery({
    queryKey: ['vehicle-service-history', vehicle.id],
    queryFn: () => tallerApi.services.list({ vehicleId: vehicle.id, page: 0, size: 5 }),
  })
  const services = historyQuery.data?.content ?? []
  const latestService = services[0]

  return (
    <>
      <article className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-orange-300 hover:shadow-sm">
        <button type="button" onClick={onSelect} className="group flex w-full items-start gap-4 text-left">
          <div className="rounded-lg bg-slate-100 p-3 text-slate-600 transition group-hover:bg-orange-100 group-hover:text-orange-700"><CarFront className="size-6" /></div>
          <div className="min-w-0 flex-1"><p className="font-bold text-slate-900">{vehicle.model}</p><p className="mt-1"><Badge tone="orange">{vehicle.licensePlate}</Badge></p>
            <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Último servicio</p>
              {historyQuery.isLoading ? <p className="mt-1 text-xs text-slate-400">Consultando historial…</p> : latestService ? <><p className="mt-1 line-clamp-2 font-semibold text-slate-800">{latestService.description}</p><p className="mt-1 text-xs text-slate-500">{formatDate(latestService.serviceDate)}</p></> : <p className="mt-1 text-xs text-slate-500">Aún no tiene servicios registrados.</p>}
            </div>
          </div>
        </button>
        <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
          <Button className="flex-1" onClick={onSelect}>Seleccionar</Button>
          <Button type="button" variant="secondary" onClick={() => setHistoryOpen(true)}><History className="size-4" /> Últimos 5</Button>
        </div>
      </article>
      <VehicleServiceHistoryModal vehicle={vehicle} open={historyOpen} onClose={() => setHistoryOpen(false)} />
    </>
  )
}

function VehicleServiceHistoryModal({ vehicle, open, onClose }: { vehicle: Vehicle; open: boolean; onClose: () => void }) {
  const historyQuery = useQuery({
    queryKey: ['vehicle-service-history', vehicle.id],
    queryFn: () => tallerApi.services.list({ vehicleId: vehicle.id, page: 0, size: 5 }),
    enabled: open,
  })
  const services = historyQuery.data?.content ?? []

  return <Modal open={open} onClose={onClose} title={`Historial reciente · ${vehicle.licensePlate}`} description={`${vehicle.model}. Se muestran los últimos cinco servicios realizados.`} className="sm:max-w-3xl">
    {historyQuery.isLoading ? <LoadingBlock /> : services.length ? <div className="space-y-3">{services.map((service) => <article key={service.id} className="rounded-xl border border-slate-200 p-4"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Badge tone="orange">{formatDate(service.serviceDate)}</Badge>{service.nextServiceDate && <Badge tone="blue">Próximo: {formatDate(service.nextServiceDate)}</Badge>}</div><h3 className="mt-3 font-bold text-slate-900">{service.description}</h3></div><span className="shrink-0 text-base font-bold text-emerald-700">{service.totalCost === null ? 'Sin costo' : formatCurrency(service.totalCost)}</span></div><div className="mt-4 grid gap-3 text-sm sm:grid-cols-2"><HistoryDetail icon={<UserRound className="size-4" />} label="Responsable" value={service.responsibleUser.fullName} /><HistoryDetail icon={<CalendarDays className="size-4" />} label="Próximo servicio" value={formatDate(service.nextServiceDate)} /></div>{service.notes && <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600"><p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500"><ClipboardList className="size-3.5" /> Notas</p><p className="mt-1">{service.notes}</p></div>}</article>)}</div> : <EmptyState icon={<Wrench className="size-6" />} title="Sin historial de servicios" description="Este vehículo todavía no registra trabajos realizados." />}
  </Modal>
}

function HistoryDetail({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <div className="rounded-lg bg-slate-50 px-3 py-2"><p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">{icon} {label}</p><p className="mt-1 font-semibold text-slate-800">{value}</p></div>
}
