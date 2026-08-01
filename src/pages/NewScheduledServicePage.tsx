import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CalendarPlus, CarFront, CheckCircle2, Plus, Search, UserPlus, Users } from 'lucide-react'
import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { tallerApi } from '../api/taller-api'
import { Badge, Button, Card, EmptyState, Field, LoadingBlock, TextArea, TextInput } from '../components/ui'
import { getErrorMessage, todayIso } from '../lib/utils'
import type { ClientDetail, ClientPayload, Vehicle } from '../types/api'

type RegistrationMode = 'existing' | 'new' | null

const emptyClient: ClientPayload = { fullName: '', dni: '', phone: '', email: '' }
const emptyVehicle = { licensePlate: '', model: '' }

export function NewScheduledServicePage() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const initialDate = useMemo(() => {
    const date = searchParams.get('date')
    return date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayIso()
  }, [searchParams])

  const [mode, setMode] = useState<RegistrationMode>(null)
  const [search, setSearch] = useState('')
  const [selectedClient, setSelectedClient] = useState<ClientDetail | null>(null)
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null)
  const [selectingClientId, setSelectingClientId] = useState<string | null>(null)
  const [newClient, setNewClient] = useState<ClientPayload>(emptyClient)
  const [newVehicle, setNewVehicle] = useState(emptyVehicle)
  const [addingVehicle, setAddingVehicle] = useState(false)
  const [scheduledService, setScheduledService] = useState({ scheduledDate: initialDate, description: '' })

  const clientsQuery = useQuery({
    queryKey: ['clients', 'search', search],
    queryFn: () => tallerApi.clients.list(search, 0, 12),
    enabled: mode === 'existing' && search.trim().length > 0,
  })
  const createScheduledService = useMutation({
    mutationFn: tallerApi.scheduledServices.create,
    onSuccess: () => {
      toast.success('El servicio programado fue registrado correctamente.')
      queryClient.invalidateQueries({ queryKey: ['scheduled-services'] })
      navigate('/servicios-programados', { replace: true })
    },
    onError: (error) => toast.error(getErrorMessage(error, 'No se pudo programar el servicio.')),
  })

  function resetFlow() {
    setMode(null)
    setSearch('')
    setSelectedClient(null)
    setSelectedVehicle(null)
    setNewClient(emptyClient)
    setNewVehicle(emptyVehicle)
    setAddingVehicle(false)
    setScheduledService({ scheduledDate: initialDate, description: '' })
  }

  async function chooseClient(id: string) {
    setSelectingClientId(id)
    try {
      const client = await tallerApi.clients.get(id)
      setSelectedClient(client)
      setSelectedVehicle(null)
    } catch (error) {
      toast.error(getErrorMessage(error, 'No se pudo cargar el cliente.'))
    } finally {
      setSelectingClientId(null)
    }
  }

  async function createClientAndVehicle(event: FormEvent) {
    event.preventDefault()
    if (!newClient.fullName.trim() || !/^\d{8}$/.test(newClient.dni) || !newVehicle.licensePlate.trim() || !newVehicle.model.trim()) {
      toast.error('Completa nombre, DNI, placa y modelo para continuar.')
      return
    }
    setSelectingClientId('new')
    try {
      const client = await tallerApi.clients.create(newClient)
      const vehicle = await tallerApi.vehicles.create(client.id, newVehicle)
      setSelectedClient({ ...client, vehicles: [vehicle] })
      setSelectedVehicle(vehicle)
      toast.success('Cliente y vehículo registrados.')
      queryClient.invalidateQueries({ queryKey: ['clients'] })
    } catch (error) {
      toast.error(getErrorMessage(error, 'No se pudo registrar el cliente.'))
    } finally {
      setSelectingClientId(null)
    }
  }

  async function addVehicle(event: FormEvent) {
    event.preventDefault()
    if (!selectedClient || !newVehicle.licensePlate.trim() || !newVehicle.model.trim()) {
      toast.error('Ingresa la placa y el modelo del vehículo.')
      return
    }
    setSelectingClientId('vehicle')
    try {
      const vehicle = await tallerApi.vehicles.create(selectedClient.id, newVehicle)
      setSelectedClient((current) => current ? { ...current, vehicles: [...current.vehicles, vehicle] } : current)
      setSelectedVehicle(vehicle)
      setNewVehicle(emptyVehicle)
      setAddingVehicle(false)
      toast.success('Vehículo agregado al cliente.')
      queryClient.invalidateQueries({ queryKey: ['clients'] })
    } catch (error) {
      toast.error(getErrorMessage(error, 'No se pudo agregar el vehículo.'))
    } finally {
      setSelectingClientId(null)
    }
  }

  function submitScheduledService(event: FormEvent) {
    event.preventDefault()
    if (!selectedVehicle) {
      toast.error('Selecciona un vehículo para continuar.')
      return
    }
    createScheduledService.mutate({
      vehicleId: selectedVehicle.id,
      scheduledDate: scheduledService.scheduledDate,
      description: scheduledService.description.trim() || undefined,
    })
  }

  const currentStep = selectedVehicle ? 3 : selectedClient || mode ? 2 : 1

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-7 lg:px-10">
      <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-sm font-semibold text-orange-700">Planificación</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Programar servicio</h1><p className="mt-2 text-sm text-slate-500">Agenda una próxima visita sin necesidad de registrar un trabajo realizado.</p></div>
        {(mode || selectedClient) && <Button variant="secondary" onClick={resetFlow}><ArrowLeft className="size-4" /> Empezar de nuevo</Button>}
      </div>

      <div className="mb-7 grid grid-cols-3 overflow-hidden rounded-xl border border-slate-200 bg-white">
        {['Cliente', 'Vehículo', 'Programación'].map((label, index) => {
          const number = index + 1
          const active = currentStep === number
          const done = currentStep > number
          return <div key={label} className={`flex items-center gap-2 border-r border-slate-200 px-3 py-3 text-sm last:border-r-0 sm:px-5 ${active ? 'bg-orange-50 text-orange-800' : done ? 'text-emerald-700' : 'text-slate-400'}`}><span className={`flex size-6 items-center justify-center rounded-full text-xs font-bold ${active ? 'bg-orange-600 text-white' : done ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'}`}>{done ? <CheckCircle2 className="size-4" /> : number}</span><span className="hidden font-semibold sm:inline">{label}</span></div>
        })}
      </div>

      {!mode && !selectedClient && <div className="grid gap-5 md:grid-cols-2"><ChoiceCard icon={<Users className="size-7" />} title="Cliente ya registrado" description="Busca al cliente por nombre, DNI o placa y selecciona su vehículo." onClick={() => setMode('existing')} /><ChoiceCard icon={<UserPlus className="size-7" />} title="Cliente nuevo" description="Registra sus datos y el primer vehículo antes de programar la visita." onClick={() => setMode('new')} /></div>}

      {mode === 'existing' && !selectedClient && <Card className="overflow-hidden"><div className="border-b border-slate-200 p-5 sm:p-6"><div className="max-w-xl"><Field label="Buscar cliente"><div className="relative"><Search className="pointer-events-none absolute left-3 top-3 size-4 text-slate-400" /><TextInput autoFocus value={search} onChange={(event) => setSearch(event.target.value)} className="pl-9" placeholder="Nombre, DNI o placa" /></div></Field></div></div>{clientsQuery.isLoading ? <LoadingBlock /> : search.trim() ? <div className="divide-y divide-slate-100">{clientsQuery.data?.content.length ? clientsQuery.data.content.map((client) => <button key={client.id} onClick={() => chooseClient(client.id)} disabled={selectingClientId === client.id} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-orange-50 disabled:opacity-60 sm:px-6"><div><p className="font-semibold text-slate-900">{client.fullName}</p><p className="mt-1 text-sm text-slate-500">DNI {client.dni} · {client.phone || 'Sin teléfono'} · {client.vehicleCount} vehículo(s)</p></div><Badge tone="orange">Seleccionar</Badge></button>) : <EmptyState icon={<Search className="size-6" />} title="No encontramos clientes" description="Prueba con otro nombre, DNI o placa; también puedes registrarlo como cliente nuevo." />}</div> : <EmptyState icon={<Search className="size-6" />} title="Busca un cliente" description="Escribe al menos un dato para consultar la información registrada." />}</Card>}

      {mode === 'new' && !selectedClient && <Card className="p-5 sm:p-7"><div className="mb-6 flex gap-3"><div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-orange-700"><UserPlus className="size-5" /></div><div><h2 className="font-bold text-slate-900">Registrar cliente y vehículo</h2><p className="mt-1 text-sm text-slate-500">Los campos marcados son necesarios para crear la programación.</p></div></div><form onSubmit={createClientAndVehicle} className="space-y-7"><div><h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-500">Datos del cliente</h3><div className="grid gap-4 sm:grid-cols-2"><Field label="Nombre completo"><TextInput value={newClient.fullName} onChange={(event) => setNewClient({ ...newClient, fullName: event.target.value })} placeholder="Juan Pérez García" required /></Field><Field label="DNI"><TextInput inputMode="numeric" maxLength={8} value={newClient.dni} onChange={(event) => setNewClient({ ...newClient, dni: event.target.value.replace(/\D/g, '') })} placeholder="12345678" required /></Field><Field label="Teléfono"><TextInput value={newClient.phone} onChange={(event) => setNewClient({ ...newClient, phone: event.target.value })} placeholder="999 888 777" /></Field><Field label="Correo electrónico"><TextInput type="email" value={newClient.email} onChange={(event) => setNewClient({ ...newClient, email: event.target.value })} placeholder="correo@ejemplo.com" /></Field></div></div><div className="border-t border-slate-200 pt-6"><h3 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500"><CarFront className="size-4" /> Primer vehículo</h3><div className="grid gap-4 sm:grid-cols-2"><Field label="Placa"><TextInput value={newVehicle.licensePlate} onChange={(event) => setNewVehicle({ ...newVehicle, licensePlate: event.target.value.toUpperCase() })} placeholder="ABC-123" required /></Field><Field label="Modelo"><TextInput value={newVehicle.model} onChange={(event) => setNewVehicle({ ...newVehicle, model: event.target.value })} placeholder="Toyota Corolla 2020" required /></Field></div></div><div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><Button type="button" variant="secondary" onClick={resetFlow}>Cancelar</Button><Button type="submit" loading={selectingClientId === 'new'}><CheckCircle2 className="size-4" /> Registrar y continuar</Button></div></form></Card>}

      {selectedClient && !selectedVehicle && <Card className="p-5 sm:p-7"><div className="mb-6 flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm text-slate-500">Cliente seleccionado</p><h2 className="mt-1 text-xl font-bold text-slate-900">{selectedClient.fullName}</h2><p className="mt-1 text-sm text-slate-500">DNI {selectedClient.dni} · {selectedClient.phone || 'Sin teléfono'}</p></div><Button variant="secondary" onClick={() => { setSelectedClient(null); setMode('existing') }}><ArrowLeft className="size-4" /> Cambiar cliente</Button></div><h3 className="mb-4 font-bold text-slate-900">Selecciona un vehículo</h3><div className="grid gap-3 md:grid-cols-2">{selectedClient.vehicles.map((vehicle) => <button key={vehicle.id} onClick={() => setSelectedVehicle(vehicle)} className="group flex items-center gap-4 rounded-xl border border-slate-200 p-4 text-left transition hover:border-orange-400 hover:bg-orange-50"><div className="rounded-lg bg-slate-100 p-3 text-slate-600 transition group-hover:bg-orange-100 group-hover:text-orange-700"><CarFront className="size-6" /></div><div><p className="font-bold text-slate-900">{vehicle.model}</p><p className="mt-1"><Badge tone="orange">{vehicle.licensePlate}</Badge></p></div></button>)}</div>{!addingVehicle ? <Button variant="secondary" onClick={() => setAddingVehicle(true)} className="mt-5"><Plus className="size-4" /> Agregar otro vehículo</Button> : <form onSubmit={addVehicle} className="mt-6 rounded-xl border border-orange-200 bg-orange-50 p-4"><p className="mb-4 font-semibold text-orange-900">Datos del nuevo vehículo</p><div className="grid gap-4 sm:grid-cols-2"><Field label="Placa"><TextInput value={newVehicle.licensePlate} onChange={(event) => setNewVehicle({ ...newVehicle, licensePlate: event.target.value.toUpperCase() })} placeholder="ABC-123" /></Field><Field label="Modelo"><TextInput value={newVehicle.model} onChange={(event) => setNewVehicle({ ...newVehicle, model: event.target.value })} placeholder="Marca y modelo" /></Field></div><div className="mt-4 flex gap-3"><Button type="submit" loading={selectingClientId === 'vehicle'}>Guardar vehículo</Button><Button type="button" variant="ghost" onClick={() => setAddingVehicle(false)}>Cancelar</Button></div></form>}</Card>}

      {selectedClient && selectedVehicle && <Card className="p-5 sm:p-7"><div className="mb-7 flex items-center justify-between border-b border-slate-200 pb-5"><div className="flex items-center gap-3"><div className="rounded-lg bg-orange-100 p-3 text-orange-700"><CalendarPlus className="size-6" /></div><div><p className="text-sm text-slate-500">Programación para</p><h2 className="font-bold text-slate-900">{selectedClient.fullName} · <span className="text-orange-700">{selectedVehicle.licensePlate}</span></h2><p className="text-sm text-slate-500">{selectedVehicle.model}</p></div></div><button onClick={() => setSelectedVehicle(null)} className="text-sm font-semibold text-slate-500 hover:text-orange-700">Cambiar</button></div><form onSubmit={submitScheduledService} className="space-y-5"><Field label="Fecha programada"><TextInput type="date" required value={scheduledService.scheduledDate} onChange={(event) => setScheduledService({ ...scheduledService, scheduledDate: event.target.value })} /></Field><Field label="Descripción del servicio (opcional)"><TextArea value={scheduledService.description} onChange={(event) => setScheduledService({ ...scheduledService, description: event.target.value })} placeholder="Ejemplo: mantenimiento preventivo, cambio de aceite y filtros." /></Field><div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end"><Button type="button" variant="secondary" onClick={resetFlow}>Cancelar</Button><Button type="submit" loading={createScheduledService.isPending}><CalendarPlus className="size-4" /> Guardar programación</Button></div></form></Card>}
    </div>
  )
}

function ChoiceCard({ icon, title, description, onClick }: { icon: ReactNode; title: string; description: string; onClick: () => void }) {
  return <button onClick={onClick} className="group rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-orange-400 hover:shadow-md"><div className="mb-5 inline-flex rounded-xl bg-orange-50 p-3 text-orange-700 transition group-hover:bg-orange-600 group-hover:text-white">{icon}</div><h2 className="text-lg font-bold text-slate-900">{title}</h2><p className="mt-2 text-sm leading-6 text-slate-500">{description}</p><span className="mt-5 inline-flex items-center text-sm font-bold text-orange-700">Continuar <span className="ml-1">→</span></span></button>
}
