import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import security from './electron/security.cjs';
export default defineConfig({ plugins: [react(), {
  name: 'production-csp', apply: 'build',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: security.productionCsp }, injectTo: 'head' }],
}], base: './', server: { port: 5173, strictPort: true } });
