import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Development only: forwards /api and /uploads to the local backend.
    proxy: {
      '/api': 'http://localhost:5000',
      '/uploads': 'http://localhost:5000',
    },
  },
  build: {
    sourcemap: false,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // The admin dashboard is lazy-loaded; keep React in its own long-cached chunk.
        manualChunks: { react: ['react', 'react-dom'] },
      },
    },
  },
});
