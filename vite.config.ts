import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // o site mora numa subpasta do GitHub Pages
  plugins: [react()],
  clearScreen: false,
  server: { port: 5317, strictPort: true, watch: { ignored: ['**/src-tauri/**'] } },
  build: { target: ['chrome120', 'safari16'], chunkSizeWarningLimit: 1500 },
});
