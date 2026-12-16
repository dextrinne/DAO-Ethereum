import { defineConfig } from 'vite'
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/')) {
            if (/\/(react|react-dom|scheduler)\//.test(id)) return 'react'
            return 'web3'
          }
        },
      },
    },
  },
})
