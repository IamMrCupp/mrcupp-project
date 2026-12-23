import { unified } from '@astrojs/markdown-remark';
import { defineConfig } from 'astro/config';
import remarkDirective from 'remark-directive';
import embeds from './src/lib/embeds.mjs';

export default defineConfig({
  site: 'https://mrcupp.com',
  trailingSlash: 'always',
  markdown: {
    // Astro 7's default processor doesn't run remark plugins, and the embeds are one.
    processor: unified({ remarkPlugins: [remarkDirective, embeds] }),
  },
});
