/* Contact pop-up (ContactPopup.astro) and contact form (ContactForm.astro). */

/* Umami analytics event (does nothing when Umami isn't loaded, e.g. in npm run dev). */
const track = (name, data) => { try { window.umami?.track(name, data); } catch {} };

const popup = document.getElementById('contact-popup');

/* Links to /contact/ open the pop-up instead of leaving the page. Ctrl/Cmd-click still opens a tab. */
document.addEventListener('click', (e) => {
  if (!popup || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const trigger = e.target.closest?.('a[href$="/contact/"], a[href="/contact"], [data-contact-open]');
  if (!trigger || location.pathname.replace(/\/$/, '') === '/contact') return;
  e.preventDefault();
  popup.showModal();
  track('Open contact', { page: location.pathname });
});

/* Click on the dark backdrop closes it. */
popup?.addEventListener('click', (e) => {
  if (e.target === popup) popup.close();
});

/* "Copy email" copies the address and says "Copied!" for a moment. */
document.addEventListener('click', (e) => {
  const btn = e.target.closest?.('[data-copy-email]');
  if (!btn) return;
  const email = btn.dataset.copyEmail;
  const label = btn.querySelector('span') || btn;
  const original = btn.dataset.label || label.textContent;
  btn.dataset.label = original;
  const done = (ok) => {
    clearTimeout(btn._t);
    label.textContent = ok ? 'Copied!' : email;
    btn._t = setTimeout(() => { label.textContent = original; }, 1500);
  };
  navigator.clipboard?.writeText(email).then(() => done(true), () => done(false)) ?? done(false);
});

/* Send the form without leaving the page.
   Default (no endpoint set): Netlify Forms, posted to "/" as a normal form submission.
   With PUBLIC_FORM_ENDPOINT set: sent as JSON to that service (Web3Forms, Formspree...). */
document.querySelectorAll('[data-contact-form]').forEach((form) => {
  const ok = form.querySelector('.cf__msg--success');
  const err = form.querySelector('.cf__msg--error');
  const submit = form.querySelector('[type="submit"]');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    ok.hidden = true;
    err.hidden = true;
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    if (fd.get('bot-field')) return;
    const { endpoint, accessKey } = form.dataset;
    submit.disabled = true;
    try {
      let res;
      if (endpoint) {
        const data = Object.fromEntries(fd);
        delete data['form-name'];
        delete data['bot-field'];
        res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ ...(accessKey ? { access_key: accessKey } : {}), from_name: data.name, replyto: data.email, ...data }),
        });
        const json = await res.json().catch(() => ({}));
        if (json.success === false) throw new Error(json.message);
      } else {
        res = await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(fd).toString(),
        });
      }
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      ok.hidden = false;
      track('Contact form sent', { page: location.pathname });
    } catch (error) {
      err.hidden = false;
      track('Contact form error', { page: location.pathname });
    } finally {
      submit.disabled = false;
    }
  });
});
