import path from 'path';
import { defineConfig } from 'vite';

const rewriteCssAssetUrls = () => ({
  name: 'rewrite-css-asset-urls',
  enforce: 'post' as const,
  generateBundle(
    _opts: unknown,
    bundle: Record<string, { type: string; fileName: string; source?: string | Uint8Array }>
  ) {
    for (const item of Object.values(bundle)) {
      if (item.type === 'asset' && item.fileName.endsWith('.css') && typeof item.source === 'string') {
        item.source = item.source
          .replaceAll("url('/assets/", "url('./")
          .replaceAll('url("/assets/', 'url("./')
          .replaceAll('url(/assets/', 'url(./');
      }
    }
  },
});

export default defineConfig(() => {
  return {
    base: './',
    plugins: [rewriteCssAssetUrls()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('/node_modules/phaser/')) return 'phaser';
          },
        },
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      allowedHosts: true,
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
