# Portfolio — ireneusz.wolochowicz.pl

The portfolio site of Ireneusz Wołochowicz, built with [Astro](https://astro.build). It is a rebuild of the
WordPress + Elementor site, with the same pages, look and interactions.

Hosting: Netlify (builds from this repo on every push to `main`). Contact form: emailed by the site's Cloudflare Worker (see below).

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

## Contact form

The form posts to `/api/contact` on the site itself. `worker/index.js` (a small Cloudflare Worker that runs
only for `/api/*`; every page is still served as a plain file from `dist/`) checks the message and emails it
through **Cloudflare Email Service** to the address in `wrangler.jsonc` (`CONTACT_TO`, and the same address in
the `send_email` binding). Reply-To is the visitor, so you can answer straight from your inbox. Sending only to
your own verified address is free on every Cloudflare plan.

One-time setup in the Cloudflare dashboard:

1. The sending domain must use Cloudflare DNS. Add `wolochowicz.pl` to Cloudflare (Add a domain) and switch
   its nameservers at the registrar to the two Cloudflare gives you.
2. **Compute → Email Service → Email Sending → Onboard Domain**, pick `wolochowicz.pl` and let it add the DNS
   records. `CONTACT_FROM` in `wrangler.jsonc` (`contact@wolochowicz.pl`) must be on this domain.
3. **Email Service → destination addresses**: add `ireneusz.wolochowicz@proton.me` and click the link in the
   verification email.
4. Publish the site again.

If sending fails, the reason is in **Workers → portfolio → Logs**. To change where messages go, edit both
addresses in `wrangler.jsonc` and verify the new one (step 3). To use an outside service instead (Web3Forms,
Formspree...), set `PUBLIC_FORM_ENDPOINT`, see `.env.example`.

## Deploy

The site runs on Cloudflare Workers: `wrangler.jsonc` holds the settings (pages from `dist/`, built with
`npm run build`; `worker/index.js` for the contact form). `netlify.toml` is left from the old Netlify setup. The public
address is set in `astro.config.mjs` (or the `SITE_URL` environment variable).

## Credits

- Fonts: Funnel Display and Funnel Sans (SIL Open Font License, `public/fonts/OFL-funnel.txt`).
- Carousel glass cursor: ported from Bencho's "Glass bubble" (MIT, bencho.dev/licence).
