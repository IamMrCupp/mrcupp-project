import { site } from '../data/site';
import { entryHref, getPages, getPosts, getTags, newestFirst, type Entry } from './content';
import { openingHtml } from './format.mjs';

interface Item {
  title: string;
  /** Also the item's ID. If it changes, feed readers show the item as new. */
  link: string;
  pubDate?: Date;
  description?: string;
}
export interface Feed {
  /** Where the page lives. The feed is index.xml beside it. */
  path: string;
  title: string;
  description: string;
  items: Item[];
}

const absolute = (path: string) => new URL(path, import.meta.env.SITE).href;

const toItem = (entry: Entry): Item => ({
  title: entry.data.title,
  link: absolute(entryHref(entry)),
  pubDate: entry.data.date,
  // Readers show this away from the site, so links and images need the full address.
  description: openingHtml(entry.rendered?.html ?? '')
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/ (href|src)="\/(?!\/)/g, ` $1="${absolute('/')}`),
});

const section = (path: string, name: string, items: Item[]): Feed => ({
  path, items, title: `${name} on ${site.title}`, description: `Recent content in ${name} on ${site.title}`,
});

export async function getFeeds(): Promise<Feed[]> {
  const [posts, pages, tags] = [await getPosts(), (await getPages()).sort(newestFirst), await getTags()];
  return [
    {
      path: '/', title: site.title, description: `Recent content on ${site.title}`,
      items: [...posts, ...pages].sort(newestFirst).map(toItem),
    },
    section('/post/', 'Posts', posts.map(toItem)),
    section('/page/', 'Pages', pages.map(toItem)),
    section('/tags/', 'Tags', tags
      .map(({ slug, title, entries }) => ({ title, link: absolute(`/tags/${slug}/`), pubDate: entries[0].data.date }))
      .sort((a, b) => (b.pubDate?.valueOf() ?? 0) - (a.pubDate?.valueOf() ?? 0))),
    ...tags.map(({ slug, title, entries }) => section(`/tags/${slug}/`, title, entries.map(toItem))),
  ];
}
