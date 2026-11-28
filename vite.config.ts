import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  // Load environment variables based on current mode (development/production).
  // COINGECKO_API_KEY is deliberately not VITE_-prefixed: the key stays on the
  // proxy side and is never inlined into the client bundle.
  const env = loadEnv(mode, process.cwd(), '');
  const upstreamKey = env.COINGECKO_API_KEY || env.VITE_API_KEY || '';

  const proxy = {
    '/api': {
      target: 'https://api.coingecko.com/api/v3',
      changeOrigin: true,
      rewrite: (path: string) => path.replace(/^\/api/, ''),
      headers: { 'x-cg-demo-api-key': upstreamKey },
    },
  };

  return {
    plugins: [
      tailwindcss(),
      react(),
    ],
    // Local requests go to the same "/api" shape the Vercel function exposes.
    server: { proxy },
    preview: { proxy },
  }
})