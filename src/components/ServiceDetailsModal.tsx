import { useQuery } from '@tanstack/react-query'
import { CalendarDays, CarFront, ClipboardList, UserRound, Wrench } from 'lucide-react'
import type { ReactNode } from 'react'
import { tallerApi } from '../api/taller-api'
import { formatCurrency, formatDate } from '../lib/utils'
import { LoadingBlock, Modal } from './ui'

export function ServiceDetailsModal({ serviceId, onClose }: { serviceId: string | null; onClose: () => void }) {
  const serviceQuery = useQuery({
    queryKey: ['service', serviceId],
    queryFn: () => tallerApi.services.get(serviceId as string),
    enabled: Boolean(serviceId),
  })
  const service = serviceQuery.data

  return (
    <Modal open={Boolean(serviceId)} onClose={onClose} title="Detalle del servicio realizado" description="Información registrada en el historial del vehículo." className="sm:max-w-2xl">
      {serviceQuery.isLoading ? <LoadingBlock /> : service ? (
        <div className="space-y-5">
          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900"><CarFront className="size-4 text-orange-600" /> {service.licensePlate} · {service.vehicleModel}</span>
              <span>{service.clientName}</span>
            </div>
            <h3 className="mt-3 text-lg font-bold text-slate-900">{service.description}</h3>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <DetailItem icon={<CalendarDays className="size-4" />} label="Fecha del servicio" value={formatDate(service.serviceDate)} />
            <DetailItem icon={<UserRound className="size-4" />} label="Mecánico responsable" value={service.responsibleUser.fullName} />
            <DetailItem icon={<Wrench className="size-4" />} label="Costo" value={service.totalCost === null ? 'No registrado' : formatCurrency(service.totalCost)} />
            <DetailItem icon={<ClipboardList className="size-4" />} label="Próximo servicio" value={formatDate(service.nextServiceDate)} />
          </div>
          {service.notes && <div><p className="text-sm font-semibold text-slate-700">Notas o recomendaciones</p><p className="mt-2 rounded-xl bg-slate-100 px-4 py-3 text-sm leading-6 text-slate-600">{service.notes}</p></div>}
        </div>
      ) : <p className="py-8 text-center text-sm text-slate-500">No se pudo cargar la información del servicio.</p>}
    </Modal>
  )
}

function DetailItem({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <div className="rounded-xl border border-slate-200 p-3"><p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{icon} {label}</p><p className="mt-1.5 text-sm font-semibold text-slate-900">{value}</p></div>
}
