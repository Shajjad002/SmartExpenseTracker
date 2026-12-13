import axios from 'axios'

/** Shared API client for account authentication and planned admin endpoints. */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:3001/api/v1',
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
