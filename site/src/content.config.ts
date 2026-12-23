import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const shared = {
  title: z.string().min(1),
  subtitle: z.string().optional(),
  image: z.string().optional(),
  tags: z.array(z.string()).default([]),
};

// Strict: a misspelled front matter key fails the build instead of being ignored.
export const collections = {
  page: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/page' }),
    schema: z.strictObject({ ...shared, date: z.coerce.date().optional() }),
  }),
  post: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/post' }),
    schema: z.strictObject({ ...shared, date: z.coerce.date() }),
  }),
};
