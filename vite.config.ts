import { defineConfig } from 'vite'

const server = { host: '0.0.0.0', port: 5173, strictPort: true }

export default defineConfig({
  base: './',
  server,
  preview: server,
  build: {
    // Cache the engine separately so UI updates do not invalidate Three.js.
    rolldownOptions: {
      input: ['index.html', 'play.html'],
      output: {
        codeSplitting: {
          groups: [
            { name: 'three-core', test: /three\.core\.js$/, priority: 2 },
            { name: 'three-webgl', test: /three\.module\.js$/, priority: 1 }
          ]
        }
      }
    }
  }
})
