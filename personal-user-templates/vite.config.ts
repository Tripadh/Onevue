import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * Personal User template workspace.
 *
 * Deliberately mirrors `frontend-main`'s toolchain (Vite 8 + React 19 +
 * Tailwind v4) so that templates built here can be lifted into the main app
 * without rework.
 *
 * No API proxy: this workspace has no backend by design.
 */
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5174,
  },
  preview: {
    host: '0.0.0.0',
    port: 4174,
  },
})
