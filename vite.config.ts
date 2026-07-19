import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const dirname = path.dirname(fileURLToPath(import.meta.url));

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(dirname, 'src'),
      '@shared': path.resolve(dirname, 'shared'),
    },
  },
  server: {
    port: 5173,
  },
  build: {
    rollupOptions: {
      output: {
        // Découpage des grosses dépendances pour alléger le bundle initial.
        manualChunks: {
          antd: ['antd', '@ant-design/icons'],
          xyflow: ['@xyflow/react'],
        },
      },
    },
  },
});
