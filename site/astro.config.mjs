import { unified } from '@astrojs/markdown-remark';
import { defineConfig } from 'astro/config';
import remarkDirective from 'remark-directive';
import embeds from './src/lib/embeds.mjs';

export default defineConfig({
  site: 'https://mrcupp.com',
  trailingSlash: 'always',
  // Empty on the old site, but it was in the sitemap.
  redirects: { '/categories/': '/tags/' },
  // Real files, never inlined: a strict content security policy can then allow them.
  build: { inlineStylesheets: 'never' },
  vite: { build: { assetsInlineLimit: 0 } },
  markdown: {
    // Code colors come from the --astro-code-* values in theme.css.
    shikiConfig: { theme: 'css-variables' },
    // Astro 7's default processor doesn't run remark plugins, and the embeds are one.
    processor: unified({ remarkPlugins: [remarkDirective, embeds] }),
  },
});
