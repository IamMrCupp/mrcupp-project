import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import groups from './data/project-groups.json';

const shared = {
  title: z.string().min(1),
  subtitle: z.string().optional(),
  image: z.string().optional(),
  tags: z.array(z.string()).default([]),
};

const project = {
  /** A group from data/project-groups.json. */
  group: z.enum(groups.map(({ id }) => id)),
  /** Position within the group. */
  order: z.number(),
  /** Shown on the Projects page and, if featured, the homepage. */
  summary: z.string().min(1),
  /** A short label like "Public beta". Only what the project's own page says. */
  status: z.string().max(24).optional(),
  /** Puts it on the homepage, in this position. */
  featured: z.number().optional(),
  /** Puts it in the Projects menu. */
  menu: z.boolean().optional(),
};

// Strict: a misspelled front matter key fails the build instead of being ignored.
export const collections = {
  page: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/page' }),
    schema: z.strictObject({ ...shared, date: z.coerce.date().optional(), project: z.strictObject(project).optional() }),
  }),
  // Projects with a repo but no page here.
  elsewhere: defineCollection({
    loader: file('src/data/projects-elsewhere.json'),
    schema: z.strictObject({ ...project, id: z.string(), name: z.string(), url: z.url() }),
  }),
  post: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/post' }),
    schema: z.strictObject({ ...shared, date: z.coerce.date() }),
  }),
};
