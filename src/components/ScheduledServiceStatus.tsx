import type { ScheduledService } from '../types/api'
import { getSchedulePresentation } from '../lib/schedule-presentation'
import { cn } from '../lib/utils'

export function ScheduledStatusBadge({ schedule, className }: { schedule: Pick<ScheduledService, 'status' | 'scheduledDate'>; className?: string }) {
  const presentation = getSchedulePresentation(schedule)
  return <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold', presentation.badgeClassName, className)}>{presentation.label}</span>
}
