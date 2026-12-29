import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import type { IncomingMessage, ServerResponse } from 'http';
import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';

const isCloudRuntime = Boolean(
  process.env.K_SERVICE || process.env.CLOUD_RUN_TIMEOUT_SECONDS
);

const LOOPBACK_ADDRESSES = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

function isLoopbackRequest(req: IncomingMessage): boolean {
  const remote = req.socket?.remoteAddress ?? '';
  return LOOPBACK_ADDRESSES.has(remote);
}

function localOnlyAccessGuard(allowExternalAccess: boolean): Plugin {
  const middleware = (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void
  ) => {
    if (!isLoopbackRequest(req)) {
      res.statusCode = 403;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('403 Forbidden: Local access only');
      return;
    }
    next();
  };

  return {
    name: 'local-only-access-guard',
    configureServer(server) {
      if (!allowExternalAccess) {
        server.middlewares.use(middleware);
      }
    },
    configurePreviewServer(server) {
      if (!allowExternalAccess) {
        server.middlewares.use(middleware);
      }
    },
  };
}

function parsePort(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 && parsed <= 65535
    ? parsed
    : fallback;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  const allowExternalAccess =
    isCloudRuntime ||
    (process.env.ALLOW_EXTERNAL_ACCESS ?? env.ALLOW_EXTERNAL_ACCESS) === 'true';

  const port = isCloudRuntime
    ? parsePort(process.env.DEFAULT_APP_PORT, 3000)
    : parsePort(process.env.PORT ?? env.PORT, 3000);

  const host = allowExternalAccess ? '0.0.0.0' : '127.0.0.1';

  const rawAllowedHosts = process.env.ALLOWED_HOSTS ?? env.ALLOWED_HOSTS;
  const customHosts = rawAllowedHosts
    ?.split(',')
    .map((h) => h.trim())
    .filter(Boolean);

  const allowedHosts: true | string[] = isCloudRuntime
    ? true
    : allowExternalAccess
    ? customHosts && customHosts.length > 0
      ? customHosts
      : true
    : ['localhost', '127.0.0.1', '[::1]'];

  return {
    plugins: [
      react(),
      tailwindcss(),
      localOnlyAccessGuard(allowExternalAccess),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host,
      port,
      allowedHosts,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      host,
      port,
      allowedHosts,
    },
  };
});
