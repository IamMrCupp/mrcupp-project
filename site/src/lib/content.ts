import { getCollection } from 'astro:content';

export const tagSlug = (tag: string) => tag.toLowerCase().trim().replace(/\s+/g, '-');

export const getPosts = async () =>
  (await getCollection('post')).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());

export const getPages = async () =>
  (await getCollection('page')).sort((a, b) => a.data.title.localeCompare(b.data.title));

/** Tag slug → its name and everything tagged with it. Pages carry tags too, not only posts. */
export async function getTags() {
  const tags = new Map<string, { name: string; entries: { title: string; href: string }[] }>();
  for (const entry of [...(await getPosts()), ...(await getPages())]) {
    for (const name of entry.data.tags) {
      const slug = tagSlug(name);
      const tag = tags.get(slug) ?? { name, entries: [] };
      tag.entries.push({ title: entry.data.title, href: `/${entry.collection}/${entry.id}/` });
      tags.set(slug, tag);
    }
  }
  return new Map([...tags].sort(([a], [b]) => a.localeCompare(b)));
}
