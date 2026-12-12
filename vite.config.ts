import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [vue()],
  build: {
    // Rapier's compat module embeds its WASM binary. Keep its cache key independent of the UI.
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: 'physics', test: /rapier3d-compat/ }] } },
    },
    chunkSizeWarningLimit: 2100,
  },
})
