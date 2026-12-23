import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { getFeeds, type Feed } from '../../lib/feeds';

// One feed for the whole site, and one each for posts, pages, tags and every tag.
export const getStaticPaths = async () =>
  (await getFeeds()).map((feed) => ({
    params: { section: feed.path.slice(1, -1) || undefined },
    props: { feed },
  }));

export const GET: APIRoute<{ feed: Feed }> = ({ props: { feed }, site }) =>
  rss({
    title: feed.title,
    description: feed.description,
    site: new URL(feed.path, site),
    items: feed.items,
    xmlns: { atom: 'http://www.w3.org/2005/Atom' },
    customData: `<language>en</language><atom:link href="${new URL(`${feed.path}index.xml`, site)}" rel="self" type="application/rss+xml"/>`,
  });
