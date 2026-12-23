// Builds the editor on its own, into dist/admin/. It can't be an Astro page: Astro's dev
// server reloads a page whenever a file changes, which can cut the editor off mid-save.
import { defineConfig } from 'vite';

export default defineConfig({
  root: import.meta.dirname,
  base: '/admin/',
  // The site's images, so previews work in `npm run cms`. The real site already has them.
  publicDir: '../public',
  build: {
    outDir: '../dist/admin',
    emptyOutDir: true,
    copyPublicDir: false,
    // Real files, never inlined, like the rest of the site.
    assetsInlineLimit: 0,
    // It's one large app. It only loads at /admin/.
    chunkSizeWarningLimit: 4000,
  },
  server: { port: 4322, strictPort: true },
});
