import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

type Res = { setHeader(k: string, v: string): void; end(body: string): void };
type Server = { middlewares: { use(path: string, fn: (req: unknown, res: Res) => void): void } };

/** dev/preview không có header Vercel: /api/geo trả rỗng (200) để console không báo 404. */
const localGeo = (): Plugin => {
  const handle = (server: Server) => {
    server.middlewares.use('/api/geo', (_req, res) => {
      res.setHeader('content-type', 'application/json');
      res.setHeader('cache-control', 'no-store');
      res.end('{"country":"","source":"none"}');
    });
  };
  return { name: 'local-geo', configureServer: handle, configurePreviewServer: handle };
};

export default defineConfig({
  plugins: [react(), localGeo()],
  build: {
    target: ['es2020', 'safari14'],
    assetsInlineLimit: 0,
    // Tách React khỏi mã game để trình duyệt cache riêng.
    rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom', 'react-dom/client'] } } },
  },
});
