import { getCollection, type CollectionEntry } from 'astro:content';
import { plainText, tagSlug, tagTitle, truncate } from './format.mjs';

export type Entry = CollectionEntry<'page'> | CollectionEntry<'post'>;

export const entryHref = (entry: Entry) => `/${entry.collection}/${entry.id}/`;

export const entrySummary = (entry: Entry, length = 140) =>
  entry.data.subtitle ?? truncate(plainText(entry.rendered?.html ?? ''), length);

export const newestFirst = (a: Entry, b: Entry) =>
  (b.data.date?.valueOf() ?? 0) - (a.data.date?.valueOf() ?? 0) || a.data.title.localeCompare(b.data.title);

export const getPosts = async () => (await getCollection('post')).sort(newestFirst);

export const getPages = async () =>
  (await getCollection('page')).sort((a, b) => a.data.title.localeCompare(b.data.title));

export interface Tag {
  slug: string;
  title: string;
  entries: Entry[];
}

/** Every tag, most used first. Pages carry tags too, not only posts. */
export async function getTags(): Promise<Tag[]> {
  const tags = new Map<string, Tag>();
  const entries: Entry[] = [...(await getPosts()), ...(await getPages())];
  for (const entry of entries.sort(newestFirst)) {
    for (const name of entry.data.tags) {
      const slug = tagSlug(name);
      const tag = tags.get(slug) ?? { slug, title: tagTitle(name), entries: [] };
      tag.entries.push(entry);
      tags.set(slug, tag);
    }
  }
  return [...tags.values()].sort((a, b) => b.entries.length - a.entries.length || a.slug.localeCompare(b.slug));
}
