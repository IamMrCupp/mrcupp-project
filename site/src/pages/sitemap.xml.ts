import type { APIRoute } from 'astro';
import { entryHref, getPages, getPosts, getTags } from '../lib/content';

// No <lastmod>: the build has no reliable date to put there, and a wrong one is worse than none.
export const GET: APIRoute = async ({ site }) => {
  const paths = [
    '/', '/post/', '/page/', '/tags/',
    ...[...(await getPosts()), ...(await getPages())].map(entryHref),
    ...(await getTags()).map(({ slug }) => `/tags/${slug}/`),
  ];
  const urls = paths.map((path) => `  <url><loc>${new URL(path, site)}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`, { headers: { 'Content-Type': 'application/xml' } });
};
