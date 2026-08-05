import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { AlertTriangle, CalendarClock, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { tallerApi } from '../api/taller-api'
import { getErrorMessage } from '../lib/utils'
import type { ScheduledService, ScheduledServicePayload } from '../types/api'
import { Button, Field, LoadingBlock, Modal, Select, TextArea, TextInput } from './ui'

type EditForm = ScheduledServicePayload & { clientId: string }

export function EditScheduledServiceModal({ scheduledService, onClose }: { scheduledService: ScheduledService | null; onClose: () => void }) {
  if (!scheduledService) return null
  return <EditScheduledServiceForm key={scheduledService.id} scheduledService={scheduledService} onClose={onClose} />
}

function EditScheduledServiceForm({ scheduledService, onClose }: { scheduledService: ScheduledService; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<EditForm>(() => ({
    clientId: scheduledService.clientId,
    vehicleId: scheduledService.vehicleId,
    scheduledDate: scheduledService.scheduledDate,
    description: scheduledService.description ?? '',
  }))
  const [confirmingDeletion, setConfirmingDeletion] = useState(false)
  const optionsQuery = useQuery({
    queryKey: ['analytics-filter-options'],
    queryFn: tallerApi.analytics.filterOptions,
  })

  const availableVehicles = optionsQuery.data?.vehicles.filter((vehicle) => vehicle.clientId === form.clientId) ?? []
  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ScheduledServicePayload }) => tallerApi.scheduledServices.update(id, payload),
    onSuccess: () => {
      toast.success('La programación fue actualizada.')
      invalidateScheduleQueries(queryClient)
      onClose()
    },
    onError: (error) => toast.error(getErrorMessage(error, 'No se pudo actualizar la programación.')),
  })
  const deleteMutation = useMutation({
    mutationFn: tallerApi.scheduledServices.remove,
    onSuccess: () => {
      toast.success('La programación pendiente fue eliminada.')
      invalidateScheduleQueries(queryClient)
      onClose()
    },
    onError: (error) => toast.error(getErrorMessage(error, 'No se pudo eliminar la programación.')),
  })

  const isPending = scheduledService.status === 'PENDING'
  const isChangingVehicle = form.vehicleId !== scheduledService.vehicleId

  function submit(event: FormEvent) {
    event.preventDefault()
    updateMutation.mutate({ id: scheduledService.id, payload: { vehicleId: form.vehicleId, scheduledDate: form.scheduledDate, description: form.description?.trim() || undefined } })
  }

  return <Modal open onClose={onClose} title="Editar servicio programado" description="Puedes corregir el cliente, vehículo, fecha o detalle de una programación pendiente." className="sm:max-w-2xl">
    {!isPending ? <p className="rounded-xl bg-slate-100 p-4 text-sm text-slate-600">Esta programación ya fue completada y no puede modificarse ni eliminarse.</p> : confirmingDeletion ? <div className="space-y-5"><div className="rounded-xl border border-red-200 bg-red-50 p-4"><p className="flex items-center gap-2 font-bold text-red-900"><AlertTriangle className="size-5" /> ¿Eliminar esta programación?</p><p className="mt-2 text-sm text-red-800">Se eliminará la visita pendiente de {scheduledService.licensePlate}. Esta acción no elimina ningún servicio ya realizado.</p></div><div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><Button type="button" variant="secondary" onClick={() => setConfirmingDeletion(false)}>Cancelar</Button><Button type="button" variant="danger" loading={deleteMutation.isPending} onClick={() => deleteMutation.mutate(scheduledService.id)}><Trash2 className="size-4" /> Sí, eliminar</Button></div></div> : optionsQuery.isLoading ? <LoadingBlock /> : <form onSubmit={submit} className="space-y-5"><div className="grid gap-4 sm:grid-cols-2"><Field label="Cliente"><Select value={form.clientId} onChange={(event) => { const clientId = event.target.value; const firstVehicle = optionsQuery.data?.vehicles.find((vehicle) => vehicle.clientId === clientId); setForm({ ...form, clientId, vehicleId: firstVehicle?.id ?? '' }) }}><option value="">Selecciona un cliente</option>{optionsQuery.data?.clients.map((client) => <option key={client.id} value={client.id}>{client.fullName} · DNI {client.dni}</option>)}</Select></Field><Field label="Vehículo"><Select value={form.vehicleId} onChange={(event) => setForm({ ...form, vehicleId: event.target.value })} disabled={!form.clientId}><option value="">Selecciona un vehículo</option>{availableVehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.licensePlate} · {vehicle.model}</option>)}</Select></Field><Field label="Fecha programada"><TextInput type="date" required value={form.scheduledDate} onChange={(event) => setForm({ ...form, scheduledDate: event.target.value })} /></Field><Field label="Descripción (opcional)"><TextArea className="min-h-20" value={form.description ?? ''} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Trabajo previsto para la visita." /></Field></div>{scheduledService.sourceServiceRecordId && isChangingVehicle && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800"><CalendarClock className="mr-1 inline size-4" /> Al cambiar de vehículo, esta programación dejará de estar vinculada al servicio que la originó.</p>}<div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between"><Button type="button" variant="danger" onClick={() => setConfirmingDeletion(true)}><Trash2 className="size-4" /> Eliminar</Button><div className="flex flex-col-reverse gap-3 sm:flex-row"><Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" loading={updateMutation.isPending} disabled={!form.vehicleId}><CalendarClock className="size-4" /> Guardar cambios</Button></div></div></form>}
  </Modal>
}

function invalidateScheduleQueries(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: ['scheduled-services'] })
  void queryClient.invalidateQueries({ queryKey: ['scheduled-service'] })
  void queryClient.invalidateQueries({ queryKey: ['calendar-scheduled-services'] })
  void queryClient.invalidateQueries({ queryKey: ['analytics-dashboard'] })
}
