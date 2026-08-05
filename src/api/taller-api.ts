import { http } from './http'
import type {
  AnalyticsDashboard,
  AnalyticsFilterOptions,
  AnalyticsServiceFilters,
  AnalyticsServiceRecord,
  AnalyticsSummary,
  AuthenticatedUser,
  ClientDetail,
  ClientPayload,
  ClientSummary,
  DashboardStats,
  LoginResponse,
  PageResponse,
  ScheduledService,
  ScheduledServicePayload,
  ScheduledServiceStatus,
  ServicePayload,
  ServiceRecord,
  SystemUser,
  UserPayload,
  UserSummary,
  Vehicle,
  VehiclePayload,
} from '../types/api'

type QueryValue = string | number | boolean | undefined | null

function queryString(values: object) {
  const params = new URLSearchParams()
  Object.entries(values as Record<string, QueryValue>).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  })
  const serialized = params.toString()
  return serialized ? `?${serialized}` : ''
}

export const tallerApi = {
  auth: {
    login: async (username: string, password: string) =>
      (await http.post<LoginResponse>('/auth/login', { username, password })).data,
    me: async () => (await http.get<AuthenticatedUser>('/auth/me')).data,
  },
  clients: {
    list: async (search = '', page = 0, size = 20) =>
      (await http.get<PageResponse<ClientSummary>>(`/clients${queryString({ search, page, size })}`)).data,
    get: async (id: string) => (await http.get<ClientDetail>(`/clients/${id}`)).data,
    create: async (payload: ClientPayload) => (await http.post<ClientDetail>('/clients', payload)).data,
    update: async (id: string, payload: ClientPayload) => (await http.put<ClientDetail>(`/clients/${id}`, payload)).data,
  },
  vehicles: {
    create: async (clientId: string, payload: VehiclePayload) =>
      (await http.post<Vehicle>(`/clients/${clientId}/vehicles`, payload)).data,
    update: async (id: string, payload: VehiclePayload) => (await http.put<Vehicle>(`/vehicles/${id}`, payload)).data,
  },
  services: {
    list: async (filters: { search?: string; vehicleId?: string; fromDate?: string; toDate?: string; page?: number; size?: number }) =>
      (await http.get<PageResponse<ServiceRecord>>(`/services${queryString(filters)}`)).data,
    stats: async () => (await http.get<DashboardStats>('/services/stats')).data,
    get: async (id: string) => (await http.get<ServiceRecord>(`/services/${id}`)).data,
    create: async (payload: ServicePayload) => (await http.post<ServiceRecord>('/services', payload)).data,
    update: async (id: string, payload: ServicePayload) => (await http.put<ServiceRecord>(`/services/${id}`, payload)).data,
  },
  scheduledServices: {
    list: async (filters: { search?: string; vehicleId?: string; fromDate?: string; toDate?: string; status?: ScheduledServiceStatus; page?: number; size?: number }) =>
      (await http.get<PageResponse<ScheduledService>>(`/scheduled-services${queryString(filters)}`)).data,
    get: async (id: string) => (await http.get<ScheduledService>(`/scheduled-services/${id}`)).data,
    create: async (payload: ScheduledServicePayload) => (await http.post<ScheduledService>('/scheduled-services', payload)).data,
    update: async (id: string, payload: ScheduledServicePayload) => (await http.put<ScheduledService>(`/scheduled-services/${id}`, payload)).data,
    remove: async (id: string) => http.delete(`/scheduled-services/${id}`),
  },
  analytics: {
    dashboard: async (filters: { fromDate?: string; toDate?: string }) =>
      (await http.get<AnalyticsDashboard>(`/analytics/dashboard${queryString(filters)}`)).data,
    filterOptions: async () => (await http.get<AnalyticsFilterOptions>('/analytics/filter-options')).data,
    services: async (filters: AnalyticsServiceFilters) =>
      (await http.get<PageResponse<AnalyticsServiceRecord>>(`/analytics/services${queryString(filters)}`)).data,
    servicesSummary: async (filters: Omit<AnalyticsServiceFilters, 'page' | 'size' | 'sort'>) =>
      (await http.get<AnalyticsSummary>(`/analytics/services/summary${queryString(filters)}`)).data,
  },
  users: {
    list: async () => (await http.get<SystemUser[]>('/users')).data,
    activeEmployees: async () => (await http.get<UserSummary[]>('/users/active-employees')).data,
    create: async (payload: UserPayload & { password: string }) => (await http.post<SystemUser>('/users', payload)).data,
    update: async (id: string, payload: UserPayload) => (await http.put<SystemUser>(`/users/${id}`, payload)).data,
    setStatus: async (id: string, active: boolean) => (await http.patch<SystemUser>(`/users/${id}/status`, { active })).data,
    resetPassword: async (id: string, password: string) => http.patch(`/users/${id}/password`, { password }),
  },
}
