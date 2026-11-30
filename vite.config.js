import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd());
  const proxy = {
    '/api': { target: env.VITE_HRMS_PROXY_TARGET || 'http://127.0.0.1:5005', changeOrigin: true },
  };
  return {
    base: env.VITE_BASE_PATH || '/',
    plugins: [react()],
    optimizeDeps: { include: ['jspdf', 'jspdf-autotable', 'exceljs'] },
    server: { host: env.VITE_HRMS_DEV_HOST || 'localhost', port: 5175, strictPort: env.VITE_HRMS_LOCAL_PREVIEW !== 'true', proxy },
    preview: { port: 5175, strictPort: true, proxy },
  };
});
