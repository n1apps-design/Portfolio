# Notes for AI assistants

- Astro static site, no UI framework. Keep pages as plain `.astro` files with plain HTML elements and a
  `<style is:global>` block, so the owner can edit them visually in Stacki (a visual Astro builder).
- Project pages in `src/pages/portfolio/` were converted from the WordPress/Elementor site: class names like
  `title-c6e2f7b` / `box-494eca6e` come from the old Elementor element ids. Keep them unless rewriting a page.
- Shared text lives in `src/data/site.json`; project card data in `src/content/projects/*.md`.
- Contact form = Netlify Forms (`data-netlify`, form name `contact`); `PUBLIC_FORM_ENDPOINT` switches to a
  JSON endpoint instead.
- Media are in `public/media/`, referenced by absolute paths (`/media/...`). The site is served from the
  domain root (no base path).
- Respect `prefers-reduced-motion` in any new animation.
