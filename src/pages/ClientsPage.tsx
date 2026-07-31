import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CarFront, Edit3, Mail, Phone, Plus, Search, Users } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { toast } from 'sonner'
import { tallerApi } from '../api/taller-api'
import { Badge, Button, Card, EmptyState, Field, LoadingBlock, Modal, TextInput } from '../components/ui'
import { getErrorMessage } from '../lib/utils'
import type { ClientDetail, ClientPayload, Vehicle, VehiclePayload } from '../types/api'

const emptyClient: ClientPayload = { fullName: '', dni: '', phone: '', email: '' }
const emptyVehicle: VehiclePayload = { licensePlate: '', model: '' }

export function ClientsPage() {
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showNewClient, setShowNewClient] = useState(false)
  const [clientToEdit, setClientToEdit] = useState<ClientDetail | null>(null)
  const clientsQuery = useQuery({ queryKey: ['clients', 'directory', search], queryFn: () => tallerApi.clients.list(search, 0, 100) })

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-7 lg:px-10"><div className="mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between"><div><p className="text-sm font-semibold text-orange-700">Directorio</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Clientes</h1><p className="mt-2 text-sm text-slate-500">Consulta y actualiza la información de tus clientes y sus vehículos.</p></div><Button onClick={() => setShowNewClient(true)}><Plus className="size-4" /> Nuevo cliente</Button></div>
      <Card className="overflow-hidden"><div className="border-b border-slate-200 p-5"><div className="max-w-xl"><Field label="Buscar cliente"><div className="relative"><Search className="pointer-events-none absolute left-3 top-3 size-4 text-slate-400" /><TextInput className="pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nombre, DNI o placa" /></div></Field></div></div>
        {clientsQuery.isLoading ? <LoadingBlock /> : clientsQuery.data?.content.length ? <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3 font-semibold">Cliente</th><th className="px-5 py-3 font-semibold">DNI</th><th className="px-5 py-3 font-semibold">Contacto</th><th className="px-5 py-3 font-semibold">Vehículos</th><th className="px-5 py-3 font-semibold">Servicios</th><th className="px-5 py-3" /></tr></thead><tbody className="divide-y divide-slate-100">{clientsQuery.data.content.map((client) => <tr key={client.id} className="transition hover:bg-orange-50"><td className="px-5 py-4"><p className="font-semibold text-slate-900">{client.fullName}</p><p className="mt-1 text-xs text-slate-500">{client.email || 'Sin correo registrado'}</p></td><td className="px-5 py-4 text-slate-600">{client.dni}</td><td className="px-5 py-4 text-slate-600">{client.phone || '—'}</td><td className="px-5 py-4"><Badge tone="orange">{client.vehicleCount}</Badge></td><td className="px-5 py-4"><Badge tone={client.serviceCount ? 'green' : 'slate'}>{client.serviceCount}</Badge></td><td className="px-5 py-4 text-right"><Button variant="ghost" className="min-h-8 px-2.5" onClick={() => setSelectedId(client.id)}>Ver ficha</Button></td></tr>)}</tbody></table></div> : <EmptyState icon={<Users className="size-6" />} title="No hay clientes para mostrar" description="Registra un nuevo cliente o modifica los filtros de búsqueda." action={<Button onClick={() => setShowNewClient(true)}><Plus className="size-4" /> Registrar cliente</Button>} />}
      </Card>
      {(showNewClient || clientToEdit) && <ClientFormModal key={clientToEdit?.id ?? 'new-client'} open client={clientToEdit} onClose={() => { setShowNewClient(false); setClientToEdit(null) }} />}
      {selectedId && <ClientDetailModal key={selectedId} id={selectedId} onClose={() => setSelectedId(null)} onEdit={(client) => { setSelectedId(null); setClientToEdit(client) }} />}
    </div>
  )
}

function ClientFormModal({ open, client, onClose }: { open: boolean; client: ClientDetail | null; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState<ClientPayload>(() => client ? { fullName: client.fullName, dni: client.dni, phone: client.phone ?? '', email: client.email ?? '' } : emptyClient)
  const mutation = useMutation({
    mutationFn: () => client ? tallerApi.clients.update(client.id, values) : tallerApi.clients.create(values),
    onSuccess: () => { toast.success(client ? 'Datos del cliente actualizados.' : 'Cliente registrado correctamente.'); queryClient.invalidateQueries({ queryKey: ['clients'] }); onClose() },
    onError: (error) => toast.error(getErrorMessage(error, 'No se pudieron guardar los datos.')),
  })
  function submit(event: FormEvent) { event.preventDefault(); mutation.mutate() }
  return <Modal open={open} title={client ? 'Editar cliente' : 'Nuevo cliente'} description={client ? 'Actualiza los datos de contacto del cliente.' : 'Podrás agregar sus vehículos después de guardar la ficha.'} onClose={onClose}><form onSubmit={submit} className="space-y-4"><Field label="Nombre completo"><TextInput required value={values.fullName} onChange={(event) => setValues({ ...values, fullName: event.target.value })} /></Field><div className="grid gap-4 sm:grid-cols-2"><Field label="DNI"><TextInput required inputMode="numeric" maxLength={8} value={values.dni} onChange={(event) => setValues({ ...values, dni: event.target.value.replace(/\D/g, '') })} /></Field><Field label="Teléfono"><TextInput value={values.phone} onChange={(event) => setValues({ ...values, phone: event.target.value })} /></Field></div><Field label="Correo electrónico"><TextInput type="email" value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} /></Field><div className="flex justify-end gap-3 border-t border-slate-200 pt-5"><Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" loading={mutation.isPending}>Guardar cliente</Button></div></form></Modal>
}

function ClientDetailModal({ id, onClose, onEdit }: { id: string | null; onClose: () => void; onEdit: (client: ClientDetail) => void }) {
  const queryClient = useQueryClient()
  const [vehicleValues, setVehicleValues] = useState<VehiclePayload>(emptyVehicle)
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null)
  const [showVehicleForm, setShowVehicleForm] = useState(false)
  const detailsQuery = useQuery({ queryKey: ['client', id], queryFn: () => tallerApi.clients.get(id!), enabled: Boolean(id) })
  const vehicleMutation = useMutation({
    mutationFn: () => editingVehicle ? tallerApi.vehicles.update(editingVehicle.id, vehicleValues) : tallerApi.vehicles.create(id!, vehicleValues),
    onSuccess: () => { toast.success(editingVehicle ? 'Vehículo actualizado.' : 'Vehículo agregado.'); queryClient.invalidateQueries({ queryKey: ['client', id] }); queryClient.invalidateQueries({ queryKey: ['clients'] }); setShowVehicleForm(false); setEditingVehicle(null) },
    onError: (error) => toast.error(getErrorMessage(error, 'No se pudo guardar el vehículo.')),
  })
  function submitVehicle(event: FormEvent) { event.preventDefault(); vehicleMutation.mutate() }
  function startAddingVehicle() { setEditingVehicle(null); setVehicleValues(emptyVehicle); setShowVehicleForm(true) }
  function startEditingVehicle(vehicle: Vehicle) { setEditingVehicle(vehicle); setVehicleValues({ licensePlate: vehicle.licensePlate, model: vehicle.model }); setShowVehicleForm(true) }
  const client = detailsQuery.data
  return <Modal open={Boolean(id)} title={client?.fullName ?? 'Ficha de cliente'} description={client ? `DNI ${client.dni}` : undefined} onClose={onClose} className="sm:max-w-2xl">{detailsQuery.isLoading ? <LoadingBlock /> : client ? <div className="space-y-6"><div className="grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2"><Info label="Teléfono" icon={<Phone className="size-4" />} value={client.phone || 'No registrado'} /><Info label="Correo" icon={<Mail className="size-4" />} value={client.email || 'No registrado'} /></div><div className="flex items-center justify-between"><div><h3 className="font-bold text-slate-900">Vehículos</h3><p className="mt-1 text-sm text-slate-500">Selecciona uno para actualizar sus datos.</p></div><Button variant="secondary" className="min-h-9 px-3" onClick={startAddingVehicle}><Plus className="size-4" /> Agregar</Button></div><div className="grid gap-3 sm:grid-cols-2">{client.vehicles.length ? client.vehicles.map((vehicle) => <button key={vehicle.id} onClick={() => startEditingVehicle(vehicle)} className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-left hover:border-orange-400 hover:bg-orange-50"><div className="rounded-lg bg-slate-100 p-2.5 text-slate-600"><CarFront className="size-5" /></div><div><p className="font-semibold text-slate-900">{vehicle.model}</p><p className="mt-1"><Badge tone="orange">{vehicle.licensePlate}</Badge></p></div></button>) : <p className="col-span-2 rounded-xl border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500">Todavía no hay vehículos registrados.</p>}</div>{showVehicleForm && <form onSubmit={submitVehicle} className="rounded-xl border border-orange-200 bg-orange-50 p-4"><div className="mb-4 flex items-center gap-2 font-semibold text-orange-900"><CarFront className="size-4" /> {editingVehicle ? 'Editar vehículo' : 'Agregar vehículo'}</div><div className="grid gap-4 sm:grid-cols-2"><Field label="Placa"><TextInput required value={vehicleValues.licensePlate} onChange={(event) => setVehicleValues({ ...vehicleValues, licensePlate: event.target.value.toUpperCase() })} /></Field><Field label="Modelo"><TextInput required value={vehicleValues.model} onChange={(event) => setVehicleValues({ ...vehicleValues, model: event.target.value })} /></Field></div><div className="mt-4 flex gap-3"><Button type="submit" loading={vehicleMutation.isPending}>Guardar vehículo</Button><Button type="button" variant="ghost" onClick={() => { setShowVehicleForm(false); setEditingVehicle(null) }}>Cancelar</Button></div></form>}<div className="flex justify-between border-t border-slate-200 pt-5"><Button variant="secondary" onClick={() => onEdit(client)}><Edit3 className="size-4" /> Editar cliente</Button><Button variant="ghost" onClick={onClose}>Cerrar</Button></div></div> : null}</Modal>
}

function Info({ label, icon, value }: { label: string; icon: ReactNode; value: string }) { return <div><p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{icon}{label}</p><p className="mt-1 text-sm font-medium text-slate-800">{value}</p></div> }
