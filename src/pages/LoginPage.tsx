import { CarFront, LockKeyhole, UserRound, Wrench } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button, Field, TextInput } from '../components/ui'
import { useAuth } from '../context/useAuth'
import { getErrorMessage } from '../lib/utils'

export function LoginPage() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  if (isAuthenticated) return <Navigate to="/nuevo-trabajo" replace />

  async function submit(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    try {
      await login(username, password)
      navigate('/nuevo-trabajo', { replace: true })
      toast.success('Sesión iniciada correctamente.')
    } catch (error) {
      toast.error(getErrorMessage(error, 'No se pudo iniciar sesión.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="grid min-h-screen bg-slate-50 lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-slate-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-20 -top-24 size-96 rounded-full bg-orange-500/20 blur-3xl" />
        <div className="relative flex items-center gap-3"><div className="flex size-12 items-center justify-center rounded-xl bg-orange-500"><CarFront className="size-7" /></div><div><h1 className="text-lg font-bold">Taller San Marcos</h1><p className="text-sm text-slate-400">Sistema de gestión</p></div></div>
        <div className="relative max-w-md">
          <div className="mb-5 flex size-14 items-center justify-center rounded-2xl bg-orange-500/20 text-orange-300"><Wrench className="size-7" /></div>
          <h2 className="text-4xl font-bold leading-tight">Control claro para un taller que avanza.</h2>
          <p className="mt-5 text-base leading-7 text-slate-300">Registra servicios, conserva el historial de cada vehículo y administra el acceso de tu equipo desde un solo lugar.</p>
        </div>
        <p className="relative text-sm text-slate-500">Acceso exclusivo para personal autorizado.</p>
      </section>

      <section className="flex items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center lg:text-left">
            <div className="mx-auto mb-5 flex size-12 items-center justify-center rounded-xl bg-orange-100 text-orange-700 lg:hidden"><CarFront className="size-6" /></div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Bienvenido</h2>
            <p className="mt-2 text-sm text-slate-500">Ingresa tus credenciales para continuar.</p>
          </div>
          <form onSubmit={submit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <Field label="Usuario">
              <div className="relative"><UserRound className="pointer-events-none absolute left-3 top-3 size-4 text-slate-400" /><TextInput autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} className="pl-9" placeholder="Tu usuario" required /></div>
            </Field>
            <Field label="Contraseña">
              <div className="relative"><LockKeyhole className="pointer-events-none absolute left-3 top-3 size-4 text-slate-400" /><TextInput autoComplete="current-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="pl-9" placeholder="••••••••" required /></div>
            </Field>
            <Button type="submit" loading={loading} className="w-full">Ingresar al sistema</Button>
          </form>
        </div>
      </section>
    </main>
  )
}
