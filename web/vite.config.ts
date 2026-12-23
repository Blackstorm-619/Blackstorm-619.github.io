import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // The app imports ../shared (config, types), which lives outside web/.
    fs: { allow: ['..'] },
    // `npm run dev` + `npm run dev` in api/: same-origin /api calls, like nginx does in Docker.
    proxy: { '/api': 'http://127.0.0.1:3000' },
  },
})
