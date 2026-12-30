# Portfolio — ireneusz.wolochowicz.pl

The portfolio site of Ireneusz Wołochowicz, built with [Astro](https://astro.build). It is a rebuild of the
WordPress + Elementor site, with the same pages, look and interactions.

Hosting: Netlify (builds from this repo on every push to `main`). Contact form: Netlify Forms.

## Run it on your computer

```sh
npm install
npm run dev        # http://localhost:4321
npm run build      # makes the finished site in dist/
```

You need Node 22 or newer.

## Where things are

| What | File |
| --- | --- |
| Name, email, social links, contact texts | `src/data/site.json` |
| Projects in the homepage carousel, header menu and "More projects" | `src/content/projects/*.md` |
| Homepage | `src/pages/index.astro` → `src/components/WorkCarousel.astro`, `ProjectCard.astro` |
| Project pages | `src/pages/portfolio/<project>.astro` |
| PKO landing page (`/pko/`) | `src/pages/pko.astro` |
| Floating header | `src/components/FloatingHeader.astro`, `src/styles/floating-header.css`, `src/scripts/floating-header.js` |
| Contact pop-up and form | `src/components/ContactPopup.astro`, `ContactForm.astro`, `src/scripts/contact.js` |
| Footer, "More projects", image gallery | `src/components/SiteFooter.astro`, `MoreProjects.astro`, `Gallery.astro` |
| Fonts, site-wide styles | `public/fonts/`, `src/styles/global.css` |
| Pictures and videos | `public/media/<year>/<month>/` (same paths as on WordPress) |

### Add a project

1. Put its pictures in `public/media/...`.
2. Add `src/content/projects/<address>.md` (copy an existing one): title, blurb, cover, categories, order.
3. Add the page `src/pages/portfolio/<address>.astro` (copy an existing project page and change it).

The card then shows on the homepage and in the header's Projects menu, and can be listed in `<MoreProjects>`.

### Editing visually (Stacki)

Pages are plain Astro files: HTML elements with a class each, and the styles for those classes in the
`<style>` block at the bottom of the same file. Shared parts (header, footer, pop-up, cards) are components
in `src/components/` and take their text from `src/data/site.json` or `src/content/projects/`.

## Analytics (Umami)

The site uses [Umami Cloud](https://cloud.umami.is) (no cookies, no consent banner needed). To switch it on,
paste the website ID from Umami (Settings → Websites → Edit) into `src/data/site.json` →
`analytics.umamiWebsiteId` and publish. Leave it empty to switch analytics off. The script is only added to
the built site, so `npm run dev` visits are not counted.

Events recorded (Umami → Events, details under Properties):

| Event | When | Properties |
| --- | --- | --- |
| Open project | a project card is clicked | `project`, `from` (homepage carousel, header, more projects) |
| Open contact | the contact pop-up opens | `page` |
| Contact form sent / Contact form error | the form is sent, or sending fails | `page` |
| Copy email | a Copy email button is clicked | `from` (header, contact pop-up) |
| LinkedIn / X | a social link is clicked | `from` (header, contact pop-up) |

To track another link or button, give it `data-umami-event="Name"` (and `data-umami-event-<key>="value"` for
details).

## Contact form

The form uses **Netlify Forms** (form name `contact`). Messages appear in the Netlify dashboard under
**Forms**; switch on email notifications there (Forms → Form notifications).

To use another service later, set `PUBLIC_FORM_ENDPOINT` (and `PUBLIC_FORM_ACCESS_KEY` if it needs one) in
Netlify's environment variables; see `.env.example`. The form is then sent as JSON to that address.

## Deploy

`netlify.toml` holds the build settings (`npm run build`, publish folder `dist`, Node 22). The public
address is set in `astro.config.mjs` (or the `SITE_URL` environment variable).

## Credits

- Fonts: Funnel Display and Funnel Sans (SIL Open Font License, `public/fonts/OFL-funnel.txt`).
- Carousel glass cursor: ported from Bencho's "Glass bubble" (MIT, bencho.dev/licence).
