import type { ServiceRecord } from '../types/api'

type HistoryImageFilters = {
  search: string
  fromDate: string
  toDate: string
}

const width = 1600
const horizontalPadding = 76
const contentWidth = width - horizontalPadding * 2
const maxCanvasHeight = 30_000

export async function downloadHistoryAsJpg(records: ServiceRecord[], filters: HistoryImageFilters) {
  if (!records.length) return

  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Tu navegador no pudo generar la imagen.')

  const cards = records.map((record) => measureRecord(context, record))
  const totalHeight = 276 + cards.reduce((total, card) => total + card.height + 18, 0) + 74
  if (totalHeight > maxCanvasHeight) {
    throw new Error('Hay demasiada información para una sola imagen. Ajusta los filtros e intenta nuevamente.')
  }

  canvas.width = width
  canvas.height = totalHeight
  context.fillStyle = '#f8fafc'
  context.fillRect(0, 0, width, totalHeight)

  drawHeader(context, records.length, filters)
  let y = 276
  cards.forEach(({ record, ...layout }) => {
    drawRecord(context, record, layout, y)
    y += layout.height + 18
  })
  context.fillStyle = '#64748b'
  context.font = '500 17px Arial, sans-serif'
  context.fillText('Generado desde Taller San Marcos', horizontalPadding, totalHeight - 36)

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => result ? resolve(result) : reject(new Error('No se pudo crear el archivo JPG.')), 'image/jpeg', 0.95)
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `historial-taller-${new Date().toISOString().slice(0, 10)}.jpg`
  link.click()
  URL.revokeObjectURL(url)
}

function drawHeader(context: CanvasRenderingContext2D, count: number, filters: HistoryImageFilters) {
  context.fillStyle = '#0f172a'
  context.fillRect(0, 0, width, 202)
  roundRect(context, horizontalPadding, 48, 58, 58, 14)
  context.fillStyle = '#f97316'
  context.fill()
  context.fillStyle = '#ffffff'
  context.font = '700 25px Arial, sans-serif'
  context.fillText('TSM', horizontalPadding + 8, 84)
  context.fillStyle = '#fb923c'
  context.font = '700 16px Arial, sans-serif'
  context.fillText('TALLER SAN MARCOS', horizontalPadding + 78, 70)
  context.fillStyle = '#ffffff'
  context.font = '700 35px Arial, sans-serif'
  context.fillText('Historial de servicios', horizontalPadding + 78, 112)
  context.fillStyle = '#cbd5e1'
  context.font = '500 18px Arial, sans-serif'
  context.fillText(`${count} servicio(s) incluido(s) · Generado el ${todayLabel()}`, horizontalPadding + 78, 146)

  context.fillStyle = '#ffffff'
  roundRect(context, horizontalPadding, 222, contentWidth, 36, 10)
  context.fill()
  context.fillStyle = '#475569'
  context.font = '500 16px Arial, sans-serif'
  context.fillText(filterLabel(filters), horizontalPadding + 18, 246)
}

function drawRecord(context: CanvasRenderingContext2D, record: ServiceRecord, layout: MeasuredRecord, y: number) {
  context.fillStyle = '#ffffff'
  roundRect(context, horizontalPadding, y, contentWidth, layout.height, 16)
  context.fill()
  context.strokeStyle = '#e2e8f0'
  context.lineWidth = 1
  roundRect(context, horizontalPadding, y, contentWidth, layout.height, 16)
  context.stroke()

  let currentY = y + 32
  drawChip(context, record.licensePlate, horizontalPadding + 26, currentY - 20, '#ffedd5', '#9a3412')
  const plateWidth = chipWidth(context, record.licensePlate)
  drawChip(context, record.clientName, horizontalPadding + 40 + plateWidth, currentY - 20, '#f1f5f9', '#334155')
  context.fillStyle = '#64748b'
  context.font = '500 16px Arial, sans-serif'
  context.fillText(record.vehicleModel, horizontalPadding + 54 + plateWidth + chipWidth(context, record.clientName), currentY - 2)

  context.fillStyle = '#0f172a'
  context.font = '700 23px Arial, sans-serif'
  currentY += 32
  layout.descriptionLines.forEach((line) => {
    context.fillText(line, horizontalPadding + 26, currentY)
    currentY += 29
  })
  context.fillStyle = '#475569'
  context.font = '500 17px Arial, sans-serif'
  currentY += 10
  context.fillText(`Responsable: ${record.responsibleUser.fullName}`, horizontalPadding + 26, currentY)

  const rightX = width - horizontalPadding - 28
  context.textAlign = 'right'
  context.fillStyle = '#0f172a'
  context.font = '700 18px Arial, sans-serif'
  context.fillText(formatDate(record.serviceDate), rightX, y + 50)
  if (record.totalCost !== null) {
    context.fillStyle = '#047857'
    context.font = '700 21px Arial, sans-serif'
    context.fillText(formatCurrency(record.totalCost), rightX, y + 82)
  }
  if (record.nextServiceDate) {
    context.fillStyle = '#b45309'
    context.font = '500 15px Arial, sans-serif'
    context.fillText(`Próximo: ${formatDate(record.nextServiceDate)}`, rightX, y + 112)
  }
  context.textAlign = 'left'

  if (layout.noteLines.length) {
    currentY += 20
    context.fillStyle = '#f1f5f9'
    roundRect(context, horizontalPadding + 26, currentY - 19, contentWidth - 52, layout.noteLines.length * 23 + 24, 10)
    context.fill()
    context.fillStyle = '#475569'
    context.font = '500 16px Arial, sans-serif'
    layout.noteLines.forEach((line, index) => context.fillText(line, horizontalPadding + 40, currentY + index * 23))
  }
}

type MeasuredRecord = {
  descriptionLines: string[]
  noteLines: string[]
  height: number
}

function measureRecord(context: CanvasRenderingContext2D, record: ServiceRecord): MeasuredRecord & { record: ServiceRecord } {
  context.font = '700 23px Arial, sans-serif'
  const descriptionLines = wrapText(context, record.description, contentWidth - 420)
  context.font = '500 16px Arial, sans-serif'
  const noteLines = record.notes ? wrapText(context, record.notes, contentWidth - 84) : []
  const height = Math.max(150, 106 + descriptionLines.length * 29 + (noteLines.length ? noteLines.length * 23 + 50 : 0))
  return { record, descriptionLines, noteLines, height }
}

function wrapText(context: CanvasRenderingContext2D, value: string, maxWidth: number) {
  const words = value.trim().split(/\s+/)
  const lines: string[] = []
  let line = ''
  words.forEach((word) => {
    const candidate = line ? `${line} ${word}` : word
    if (line && context.measureText(candidate).width > maxWidth) {
      lines.push(line)
      line = word
    } else {
      line = candidate
    }
  })
  if (line) lines.push(line)
  return lines
}

function drawChip(context: CanvasRenderingContext2D, label: string, x: number, y: number, background: string, color: string) {
  const chipWidthValue = chipWidth(context, label)
  context.fillStyle = background
  roundRect(context, x, y, chipWidthValue, 30, 15)
  context.fill()
  context.fillStyle = color
  context.font = '700 15px Arial, sans-serif'
  context.fillText(label, x + 12, y + 20)
}

function chipWidth(context: CanvasRenderingContext2D, label: string) {
  context.font = '700 15px Arial, sans-serif'
  return context.measureText(label).width + 24
}

function roundRect(context: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number) {
  const resolvedRadius = Math.min(radius, w / 2, h / 2)
  context.beginPath()
  context.moveTo(x + resolvedRadius, y)
  context.arcTo(x + w, y, x + w, y + h, resolvedRadius)
  context.arcTo(x + w, y + h, x, y + h, resolvedRadius)
  context.arcTo(x, y + h, x, y, resolvedRadius)
  context.arcTo(x, y, x + w, y, resolvedRadius)
  context.closePath()
}

function filterLabel(filters: HistoryImageFilters) {
  const parts = [
    filters.search.trim() ? `Búsqueda: ${filters.search.trim()}` : '',
    filters.fromDate ? `Desde: ${formatDate(filters.fromDate)}` : '',
    filters.toDate ? `Hasta: ${formatDate(filters.toDate)}` : '',
  ].filter(Boolean)
  return parts.length ? parts.join('  ·  ') : 'Sin filtros aplicados'
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
    .format(new Date(`${value}T12:00:00`))
    .replace('.', '')
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN', minimumFractionDigits: 2 }).format(value)
}

function todayLabel() {
  return new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date())
}
