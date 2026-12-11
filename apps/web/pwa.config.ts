import type { VitePWAOptions } from 'vite-plugin-pwa';

const SERVER_PREFIXES = ['/api/', '/ingest/', '/mcp', '/health'];

export const pwaOptions: Partial<VitePWAOptions> = {
  registerType: 'autoUpdate',
  injectRegister: 'auto',
  includeAssets: ['icons/apple-touch-icon.png'],
  manifest: {
    name: 'Career HQ',
    short_name: 'Career HQ',
    description: 'Today, pipeline and quick log for the job search.',
    display: 'standalone',
    start_url: '/',
    scope: '/',
    theme_color: '#111827',
    background_color: '#f9fafb',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  workbox: {
    // No navigation fallback: navigations must reach the network so Access can sign Jamie in again.
    navigateFallback: null,
    globPatterns: ['**/*.{js,css,svg,png,woff2}'],
    runtimeCaching: [
      {
        urlPattern: ({ request, url }) =>
          request.mode === 'navigate' && !SERVER_PREFIXES.some((p) => url.pathname.startsWith(p)),
        handler: 'NetworkFirst',
        options: {
          cacheName: 'pages',
          networkTimeoutSeconds: 4,
          cacheableResponse: { statuses: [200] },
        },
      },
    ],
  },
};
