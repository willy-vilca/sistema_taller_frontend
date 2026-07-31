import axios from 'axios'

const TOKEN_KEY = 'taller_access_token'
const configuredApiUrl = import.meta.env.VITE_API_URL?.trim()

if (!configuredApiUrl && import.meta.env.PROD) {
  throw new Error('VITE_API_URL must be configured for a production build.')
}

export const http = axios.create({
  baseURL: (configuredApiUrl ?? 'http://localhost:8080/api/v1').replace(/\/+$/, ''),
  headers: { 'Content-Type': 'application/json' },
})

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      window.dispatchEvent(new Event('taller:unauthorized'))
    }
    return Promise.reject(error)
  },
)

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}
