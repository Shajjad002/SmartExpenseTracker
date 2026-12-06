import axios from 'axios'

/** Admin API client. Admin endpoints are implemented server-side in a later backend milestone. */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('admin_access_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export const adminEndpoints = {
  dashboard: '/admin/dashboard/summary',
  users: '/admin/users',
  categories: '/admin/categories',
  plans: '/admin/plans',
  subscriptions: '/admin/subscriptions',
  auditLogs: '/admin/audit-logs',
  health: '/admin/health',
} as const
