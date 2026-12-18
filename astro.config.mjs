// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// SITE_URL is the public address. Change it here (or set the SITE_URL env var in the deploy) when the
// site moves to another domain.
export default defineConfig({
  site: process.env.SITE_URL || 'https://ireneusz.wolochowicz.pl',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [sitemap()],
});
