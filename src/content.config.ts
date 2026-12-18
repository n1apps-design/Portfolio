import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/* One file per project in src/content/projects/. The file name is the page address:
   raqtan-employee-handbook.md -> /portfolio/raqtan-employee-handbook/
   The page itself (layout, pictures, text) is src/pages/portfolio/<same name>.astro.
   This file only holds what the homepage carousel, the header menu and "More projects" show. */
const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    shortTitle: z.string().optional(),
    blurb: z.string(),
    cover: z.string(),
    coverAlt: z.string().default(''),
    categories: z.array(z.enum(['UX/UI', 'Web', 'Print', 'Mobile'])),
    order: z.number(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects };
