import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          leaflet: ['leaflet'],
          firebase: ['firebase/app', 'firebase/auth', 'firebase/database'],
          icons: ['lucide-react']
        }
      }
    }
  }
});
