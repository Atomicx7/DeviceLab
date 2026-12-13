import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const permissionsPolicy = 'camera=(self), microphone=(self), geolocation=(), accelerometer=(self), gyroscope=(self), magnetometer=(self), ambient-light-sensor=(self)'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    allowedHosts: true,
    headers: { 'Permissions-Policy': permissionsPolicy },
  },
  preview: {
    host: '0.0.0.0',
    allowedHosts: true,
    headers: { 'Permissions-Policy': permissionsPolicy },
  },
})
