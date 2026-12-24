import { defineConfig } from 'vite';
// The mobile companion has its own Vite root and dependency tree.
export default defineConfig({ optimizeDeps: { entries: ['index.html'] }, clearScreen: false, server: { port: 1420, strictPort: true, watch: { ignored: ['**/src-tauri/**'] } }, build: { target: 'es2022', assetsInlineLimit: 0 } });
