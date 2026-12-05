import { defineConfig } from 'astro/config';
import { fileURLToPath } from 'node:url';

// The browser stage uses the native companion's protocol implementation. Resolve its
// audited crypto packages from this site's own locked dependencies on a standalone build.
const connectCryptoImports = Object.fromEntries([
  '@noble/ciphers/chacha.js', '@noble/curves/ed25519.js', '@noble/hashes/hkdf.js', '@noble/hashes/sha2.js',
].map(name => [name, fileURLToPath(import.meta.resolve(name))]));

export default defineConfig({
  output: 'static',
  build: { inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
  outDir: './dist',
  server: { host: '127.0.0.1', port: 4173 },
  vite: {
    resolve: { alias: connectCryptoImports },
    define: { __VENKYCODE_BROWSER_CONNECT__: JSON.stringify(process.env.VENKYCODE_BROWSER_CONNECT === '1') },
    server: { strictPort: true },
    preview: { strictPort: true },
    build: { target: 'es2022', assetsInlineLimit: 0 },
  },
});
