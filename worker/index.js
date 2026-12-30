/* Cloudflare Worker for the site.
   Every page and file is served straight from ./dist (the Astro build). This script only runs for /api/*
   (see "run_worker_first" in wrangler.jsonc), and handles one thing: the contact form.

   POST /api/contact  (JSON from src/scripts/contact.js, or a plain form post when JavaScript is off)
   → emails the message through Cloudflare Email Service to CONTACT_TO, with Reply-To set to the visitor,
     so you can answer straight from your inbox.

   Settings live in wrangler.jsonc: the "send_email" binding (EMAIL) and the vars CONTACT_TO / CONTACT_FROM. */

const LIMITS = { name: 200, email: 254, subject: 200, message: 10000 };
const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]+$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.replace(/\/$/, '') === '/api/contact') return contact(request, env, url);
    return env.ASSETS.fetch(request);
  },
};

async function contact(request, env, url) {
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
  }

  // Only accept posts from this site's own pages (a browser always sends Origin on a POST).
  const origin = request.headers.get('Origin');
  if (origin && origin !== url.origin) return reply(request, url, 403, 'Forbidden');

  const type = request.headers.get('Content-Type') || '';
  let data;
  try {
    data = type.includes('application/json')
      ? await request.json()
      : Object.fromEntries(await request.formData());
  } catch {
    return reply(request, url, 400, 'Could not read the form.');
  }

  // Spam trap: real people never fill the hidden "bot-field". Pretend it worked.
  if (clean(data['bot-field'])) return reply(request, url, 200, 'ok');

  const name = clean(data.name, LIMITS.name);
  const email = clean(data.email, LIMITS.email);
  const message = String(data.message ?? '').trim().slice(0, LIMITS.message);
  const subject = clean(data.subject, LIMITS.subject) || 'New message from the portfolio site';
  if (!name || !message || !EMAIL_RE.test(email)) {
    return reply(request, url, 400, 'Please fill in your name, a valid email and a message.');
  }

  const page = clean(request.headers.get('Referer'), 500);
  const text = `Name: ${name}\nEmail: ${email}\n${page ? `Sent from: ${page}\n` : ''}\n${message}`;

  try {
    await env.EMAIL.send({
      to: env.CONTACT_TO,
      from: { email: env.CONTACT_FROM, name: 'Portfolio contact form' },
      replyTo: { email, name },
      subject: `${subject} (${name})`,
      text,
      html: `<p><strong>Name:</strong> ${esc(name)}<br><strong>Email:</strong> <a href="mailto:${esc(email)}">${esc(email)}</a>${
        page ? `<br><strong>Sent from:</strong> ${esc(page)}` : ''}</p><p style="white-space:pre-wrap">${esc(message)}</p>`,
    });
  } catch (e) {
    // Shows up in the Worker's logs (Cloudflare dashboard → Workers → portfolio → Logs).
    console.error('Contact form email failed', e?.code, e?.message);
    return reply(request, url, 502, 'Sending failed.');
  }

  return reply(request, url, 200, 'ok');
}

/* JSON for the script; for a plain form post (no JavaScript) go to the thank-you page instead. */
function reply(request, url, status, message) {
  const wantsJson = (request.headers.get('Accept') || '').includes('application/json')
    || (request.headers.get('Content-Type') || '').includes('application/json');
  if (wantsJson) {
    return Response.json({ success: status === 200, message }, { status });
  }
  if (status === 200) return Response.redirect(new URL('/contact/thanks/', url), 303);
  return new Response(`${message} Please go back and try again.`, {
    status, headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

/* One line of text: no line breaks (they could add email headers), trimmed and shortened. */
function clean(value, max = 200) {
  return String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
}

function esc(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
