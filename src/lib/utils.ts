import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(value?: string | null) {
  return value ? format(parseISO(value), 'dd MMM yyyy', { locale: es }) : '—'
}

export function formatCurrency(value?: number | null) {
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN',
    minimumFractionDigits: 2,
  }).format(value ?? 0)
}

export function getErrorMessage(error: unknown, fallback = 'Ocurrió un error inesperado.') {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { message?: string } } }).response
    return response?.data?.message ?? fallback
  }
  return fallback
}

export function todayIso() {
  return new Date().toISOString().slice(0, 10)
}
