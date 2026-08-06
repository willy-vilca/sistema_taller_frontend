import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BellRing, KeyRound, Mail, Pencil, Plus, ShieldCheck, UserCog, UsersRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { tallerApi } from '../api/taller-api'
import { Badge, Button, Card, EmptyState, Field, LoadingBlock, Modal, Select, TextInput } from '../components/ui'
import { formatCurrency, formatDate, getErrorMessage } from '../lib/utils'
import type { Role, SystemUser, UserPayload } from '../types/api'

const emptyUser: UserPayload & { password: string } = {
  username: '', fullName: '', email: '', role: 'EMPLEADO', scheduleNotificationsEnabled: false, password: '',
}

export function UsersPage() {
  const queryClient = useQueryClient()
  const [editingUser, setEditingUser] = useState<SystemUser | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [passwordUser, setPasswordUser] = useState<SystemUser | null>(null)
  const usersQuery = useQuery({ queryKey: ['users'], queryFn: tallerApi.users.list })
  const statsQuery = useQuery({ queryKey: ['stats'], queryFn: tallerApi.services.stats })
  const statusMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => tallerApi.users.setStatus(id, active),
    onSuccess: (_, values) => {
      toast.success(values.active ? 'Usuario activado.' : 'Usuario desactivado.')
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['active-employees'] })
    },
    onError: (error) => toast.error(getErrorMessage(error, 'No se pudo cambiar el estado.')),
  })

  function toggleStatus(user: SystemUser) {
    const action = user.active ? 'desactivar' : 'activar'
    if (window.confirm(`¿Deseas ${action} a ${user.fullName}?`)) {
      statusMutation.mutate({ id: user.id, active: !user.active })
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-7 lg:px-10">
      <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold text-orange-700">Administración</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Usuarios del sistema</h1>
          <p className="mt-2 text-sm text-slate-500">Gestiona el acceso del equipo y los destinatarios de los recordatorios.</p>
        </div>
        <Button onClick={() => { setEditingUser(null); setShowForm(true) }}><Plus className="size-4" /> Nuevo usuario</Button>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Clientes" value={statsQuery.data?.clients ?? '—'} />
        <AdminStat label="Vehículos" value={statsQuery.data?.vehicles ?? '—'} />
        <AdminStat label="Servicios" value={statsQuery.data?.services ?? '—'} />
        <AdminStat label="Ingresos" value={statsQuery.data ? formatCurrency(statsQuery.data.revenue) : '—'} />
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center gap-3 border-b border-slate-200 p-5">
          <div className="rounded-lg bg-orange-100 p-2 text-orange-700"><UserCog className="size-5" /></div>
          <div>
            <h2 className="font-bold text-slate-900">Accesos registrados</h2>
            <p className="text-sm text-slate-500">Desactivar un usuario cierra sus sesiones. Los recordatorios se envían únicamente a administradores con correo registrado.</p>
          </div>
        </div>
        {usersQuery.isLoading ? <LoadingBlock /> : usersQuery.data?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="px-5 py-3 font-semibold">Usuario</th><th className="px-5 py-3 font-semibold">Rol</th><th className="px-5 py-3 font-semibold">Recordatorio diario</th><th className="px-5 py-3 font-semibold">Estado</th><th className="px-5 py-3 font-semibold">Último acceso</th><th className="px-5 py-3" /></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersQuery.data.map((user) => (
                  <tr key={user.id}>
                    <td className="px-5 py-4"><p className="font-semibold text-slate-900">{user.fullName}</p><p className="mt-1 text-xs text-slate-500">@{user.username}</p>{user.email && <p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><Mail className="size-3" />{user.email}</p>}</td>
                    <td className="px-5 py-4"><Badge tone={user.role === 'ADMIN' ? 'orange' : 'blue'}>{user.role === 'ADMIN' ? 'Administrador' : 'Empleado'}</Badge></td>
                    <td className="px-5 py-4">{user.role === 'ADMIN' ? <Badge tone={user.scheduleNotificationsEnabled && Boolean(user.email) ? 'green' : 'slate'}>{user.scheduleNotificationsEnabled && user.email ? 'Activo' : 'No configurado'}</Badge> : <span className="text-slate-400">—</span>}</td>
                    <td className="px-5 py-4"><Badge tone={user.active ? 'green' : 'red'}>{user.active ? 'Activo' : 'Inactivo'}</Badge></td>
                    <td className="px-5 py-4 text-slate-600">{formatDate(user.lastLoginAt)}</td>
                    <td className="px-5 py-4"><div className="flex justify-end gap-1"><button title="Editar" onClick={() => { setEditingUser(user); setShowForm(true) }} className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"><Pencil className="size-4" /></button><button title="Cambiar contraseña" onClick={() => setPasswordUser(user)} className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"><KeyRound className="size-4" /></button><Button variant={user.active ? 'ghost' : 'secondary'} className="min-h-8 px-2.5 text-xs" loading={statusMutation.isPending && statusMutation.variables?.id === user.id} onClick={() => toggleStatus(user)}>{user.active ? 'Desactivar' : 'Activar'}</Button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState icon={<UsersRound className="size-6" />} title="Aún no hay usuarios" description="Crea el primer usuario de acceso para el equipo." />}
      </Card>

      {showForm && <UserFormModal key={editingUser?.id ?? 'new-user'} open user={editingUser} onClose={() => { setShowForm(false); setEditingUser(null) }} />}
      {passwordUser && <PasswordModal key={passwordUser.id} user={passwordUser} onClose={() => setPasswordUser(null)} />}
    </div>
  )
}

function AdminStat({ label, value }: { label: string; value: string | number }) {
  return <Card className="p-5"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</p></Card>
}

function UserFormModal({ open, user, onClose }: { open: boolean; user: SystemUser | null; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState<UserPayload & { password: string }>(() => user ? {
    username: user.username,
    fullName: user.fullName,
    email: user.email ?? '',
    role: user.role,
    scheduleNotificationsEnabled: user.scheduleNotificationsEnabled,
    password: '',
  } : emptyUser)
  const mutation = useMutation({
    mutationFn: () => user
      ? tallerApi.users.update(user.id, userPayload(values))
      : tallerApi.users.create({ ...userPayload(values), password: values.password }),
    onSuccess: () => {
      toast.success(user ? 'Usuario actualizado.' : 'Usuario creado correctamente.')
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['active-employees'] })
      onClose()
    },
    onError: (error) => toast.error(getErrorMessage(error, 'No se pudo guardar el usuario.')),
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!user && values.password.length < 8) {
      toast.error('La contraseña debe tener al menos 8 caracteres.')
      return
    }
    if (values.role === 'ADMIN' && values.scheduleNotificationsEnabled && !values.email?.trim()) {
      toast.error('Ingresa un correo para activar los recordatorios diarios.')
      return
    }
    mutation.mutate()
  }

  function changeRole(role: Role) {
    setValues({ ...values, role, scheduleNotificationsEnabled: role === 'ADMIN' ? values.scheduleNotificationsEnabled : false })
  }

  return <Modal open={open} title={user ? 'Editar usuario' : 'Nuevo usuario'} description={user ? 'Cambia el perfil, el rol o sus recordatorios.' : 'El usuario podrá iniciar sesión con estas credenciales.'} onClose={onClose}><form onSubmit={submit} className="space-y-4"><Field label="Nombre completo"><TextInput required value={values.fullName} onChange={(event) => setValues({ ...values, fullName: event.target.value })} /></Field><Field label="Nombre de usuario" hint="Solo letras, números, punto, guion o guion bajo."><TextInput required minLength={3} value={values.username} onChange={(event) => setValues({ ...values, username: event.target.value })} /></Field><Field label="Rol"><Select value={values.role} onChange={(event) => changeRole(event.target.value as Role)}><option value="EMPLEADO">Empleado</option><option value="ADMIN">Administrador</option></Select></Field><Field label="Correo electrónico" hint={values.role === 'ADMIN' ? 'Necesario para recibir el resumen diario de servicios programados.' : 'Opcional para empleados.'}><TextInput type="email" value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} placeholder="nombre@correo.com" /></Field>{values.role === 'ADMIN' && <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4"><input type="checkbox" checked={values.scheduleNotificationsEnabled} onChange={(event) => setValues({ ...values, scheduleNotificationsEnabled: event.target.checked })} className="mt-1 size-4 accent-orange-600" /><span><span className="flex items-center gap-2 font-semibold text-slate-900"><BellRing className="size-4 text-orange-700" /> Recibir recordatorio diario</span><span className="mt-1 block text-sm text-slate-600">A las 2:00 p. m. recibirás por correo los servicios programados para el día siguiente.</span></span></label>}{!user && <Field label="Contraseña" hint="Mínimo 8 caracteres."><TextInput required minLength={8} type="password" autoComplete="new-password" value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} /></Field>}<div className="flex justify-end gap-3 border-t border-slate-200 pt-5"><Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" loading={mutation.isPending}>Guardar usuario</Button></div></form></Modal>
}

function userPayload(values: UserPayload): UserPayload {
  return {
    username: values.username,
    fullName: values.fullName,
    email: values.email?.trim() || undefined,
    role: values.role,
    scheduleNotificationsEnabled: values.role === 'ADMIN' && values.scheduleNotificationsEnabled,
  }
}

function PasswordModal({ user, onClose }: { user: SystemUser | null; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [password, setPassword] = useState('')
  const mutation = useMutation({
    mutationFn: () => tallerApi.users.resetPassword(user!.id, password),
    onSuccess: () => { toast.success('Contraseña actualizada; las sesiones anteriores fueron cerradas.'); queryClient.invalidateQueries({ queryKey: ['users'] }); onClose() },
    onError: (error) => toast.error(getErrorMessage(error, 'No se pudo cambiar la contraseña.')),
  })
  function submit(event: FormEvent) { event.preventDefault(); if (password.length < 8) { toast.error('La contraseña debe tener al menos 8 caracteres.'); return }; mutation.mutate() }
  return <Modal open={Boolean(user)} title="Restablecer contraseña" description={user ? `Define una nueva contraseña para ${user.fullName}.` : undefined} onClose={onClose}><form onSubmit={submit} className="space-y-5"><Field label="Nueva contraseña" hint="Al guardar se cerrarán las sesiones activas del usuario."><TextInput autoFocus type="password" minLength={8} required autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} /></Field><div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" loading={mutation.isPending}><ShieldCheck className="size-4" /> Actualizar contraseña</Button></div></form></Modal>
}
