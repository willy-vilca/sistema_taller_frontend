import { differenceInCalendarDays, parseISO, startOfDay } from 'date-fns'
import type { ScheduledService } from '../types/api'

export type ScheduleUrgency = 'COMPLETED' | 'OVERDUE' | 'TODAY' | 'SOON' | 'NEAR' | 'FUTURE'

interface SchedulePresentation {
  label: string
  description: string
  badgeClassName: string
  cardClassName: string
  calendarClassName: string
}

const presentations: Record<ScheduleUrgency, SchedulePresentation> = {
  COMPLETED: { label: 'Completado', description: 'El trabajo programado ya fue registrado.', badgeClassName: 'bg-emerald-100 text-emerald-800', cardClassName: 'border-emerald-200 bg-emerald-50/40', calendarClassName: 'bg-emerald-100 text-emerald-800 ring-emerald-200' },
  OVERDUE: { label: 'Atrasado', description: 'La fecha programada ya pasó.', badgeClassName: 'bg-red-100 text-red-800', cardClassName: 'border-red-200 bg-red-50/50', calendarClassName: 'bg-red-100 text-red-800 ring-red-200' },
  TODAY: { label: 'Para hoy', description: 'Debe atenderse hoy.', badgeClassName: 'bg-orange-100 text-orange-800', cardClassName: 'border-orange-300 bg-orange-50', calendarClassName: 'bg-orange-100 text-orange-800 ring-orange-200' },
  SOON: { label: 'Próximo', description: 'Faltan pocos días.', badgeClassName: 'bg-amber-100 text-amber-800', cardClassName: 'border-amber-200 bg-amber-50/50', calendarClassName: 'bg-amber-100 text-amber-800 ring-amber-200' },
  NEAR: { label: 'Cercano', description: 'Debe prepararse durante las próximas dos semanas.', badgeClassName: 'bg-sky-100 text-sky-800', cardClassName: 'border-sky-200 bg-sky-50/50', calendarClassName: 'bg-sky-100 text-sky-800 ring-sky-200' },
  FUTURE: { label: 'Programado', description: 'Aún falta más de dos semanas.', badgeClassName: 'bg-violet-100 text-violet-800', cardClassName: 'border-violet-200 bg-violet-50/40', calendarClassName: 'bg-violet-100 text-violet-800 ring-violet-200' },
}

export function getScheduleUrgency(schedule: Pick<ScheduledService, 'status' | 'scheduledDate'>): ScheduleUrgency {
  if (schedule.status === 'COMPLETED') return 'COMPLETED'

  const daysUntilService = differenceInCalendarDays(parseISO(schedule.scheduledDate), startOfDay(new Date()))
  if (daysUntilService < 0) return 'OVERDUE'
  if (daysUntilService === 0) return 'TODAY'
  if (daysUntilService <= 6) return 'SOON'
  if (daysUntilService <= 14) return 'NEAR'
  return 'FUTURE'
}

export function getSchedulePresentation(schedule: Pick<ScheduledService, 'status' | 'scheduledDate'>) {
  return presentations[getScheduleUrgency(schedule)]
}
