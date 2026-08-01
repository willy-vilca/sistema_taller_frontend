export type Role = 'ADMIN' | 'EMPLEADO'

export interface AuthenticatedUser {
  id: string
  username: string
  fullName: string
  role: Role
}

export interface LoginResponse {
  accessToken: string
  tokenType: string
  expiresAt: string
  user: AuthenticatedUser
}

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface ClientSummary {
  id: string
  fullName: string
  dni: string
  phone: string | null
  email: string | null
  vehicleCount: number
  serviceCount: number
}

export interface Vehicle {
  id: string
  clientId: string
  licensePlate: string
  model: string
}

export interface ClientDetail {
  id: string
  fullName: string
  dni: string
  phone: string | null
  email: string | null
  vehicles: Vehicle[]
}

export interface UserSummary {
  id: string
  fullName: string
  username: string
}

export interface SystemUser extends UserSummary {
  role: Role
  active: boolean
  lastLoginAt: string | null
  createdAt: string
}

export interface ServiceRecord {
  id: string
  clientId: string
  clientName: string
  clientDni: string
  vehicleId: string
  licensePlate: string
  vehicleModel: string
  description: string
  serviceDate: string
  nextServiceDate: string | null
  totalCost: number | null
  responsibleUser: UserSummary
  notes: string | null
}

export type ScheduledServiceStatus = 'PENDING' | 'COMPLETED'

export interface ScheduledService {
  id: string
  clientId: string
  clientName: string
  clientDni: string
  vehicleId: string
  licensePlate: string
  vehicleModel: string
  description: string | null
  scheduledDate: string
  status: ScheduledServiceStatus
  sourceServiceRecordId: string | null
  completedServiceRecordId: string | null
  completedServiceDate: string | null
  createdAt: string
}

export interface DashboardStats {
  clients: number
  vehicles: number
  services: number
  revenue: number
}

export interface ApiError {
  status: number
  message: string
  fieldErrors?: Record<string, string>
}

export interface ClientPayload {
  fullName: string
  dni: string
  phone?: string
  email?: string
}

export interface VehiclePayload {
  licensePlate: string
  model: string
}

export interface ServicePayload {
  vehicleId: string
  responsibleUserId: string
  description: string
  serviceDate: string
  nextServiceDate?: string
  nextServiceDescription?: string
  scheduledServiceId?: string
  totalCost?: number
  notes?: string
}

export interface ScheduledServicePayload {
  vehicleId: string
  scheduledDate: string
  description?: string
}

export interface UserPayload {
  username: string
  fullName: string
  role: Role
}
