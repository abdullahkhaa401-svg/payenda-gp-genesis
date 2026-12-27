import { defineConfig } from 'vite'
const server = { host: '0.0.0.0', port: 5173, strictPort: true }
export default defineConfig({ server, preview: server })
