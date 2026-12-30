// Vitalis add-on for a Worker that can already read Google Health.
// Each piece stays off until you set its variable, so you only run what you want.
//   VITALIS_PASSWORD      hosted dashboard (secret, 16+ characters)
//   VITALIS_WIDGET_TOKEN  JSON for the iPhone widget (secret, 24+ characters)
//   VITALIS_MESSAGE_URL   morning message (secret)
import page from '../../dashboard/index.html';
import icon from './icon.png';
import { summarise, message, plus } from '../../core/scores.mjs';

const TOOLS = ['daily_summary', 'sleep', 'exercises', 'heart_rate', 'profile'], enc = new TextEncoder(), DAY = 864e5;
const HEAD = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin' };
const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; manifest-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";
const json = (x, status = 200) => new Response(JSON.stringify(x), { status, headers: { ...HEAD, 'content-type': 'application/json' } });
const html = (x, status = 200, more = {}) => new Response(x, { status, headers: { ...HEAD, 'content-security-policy': CSP, 'content-type': 'text/html;charset=utf-8', ...more } });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function same(a, b) { const [x, y] = await Promise.all([a, b].map(s => crypto.subtle.digest('SHA-256', enc.encode(String(s))))); const p = new Uint8Array(x), q = new Uint8Array(y); let d = 0; for (let i = 0; i < p.length; i++) d |= p[i] ^ q[i]; return d === 0; }
async function sign(text, secret) { const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return hex(await crypto.subtle.sign('HMAC', k, enc.encode('vitalis:' + text))); }
const strong = (s, n) => typeof s === 'string' && s.length >= n;

const login = (base, note = '') => `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vitalis</title><style>:root{color-scheme:light dark}body{margin:0;min-height:100dvh;display:grid;place-items:center;font:17px/1.4 -apple-system,system-ui,sans-serif;background:light-dark(#f2f2f7,#000)}form{width:min(340px,calc(100% - 32px));display:grid;gap:14px}h1{margin:0;font-size:34px}input,button{font:inherit;min-height:50px;border-radius:14px;border:1px solid light-dark(#c8c8ce,#48484a);padding:0 16px;background:light-dark(#fff,#1c1c1e);color:inherit}button{background:#0062cc;border:0;color:#fff;font-weight:600}p{margin:0}</style><form method="post" action="${base}/login"><h1>Vitalis</h1><label for="p">Password</label><input id="p" name="password" type="password" autocomplete="current-password" required autofocus><button>Sign in</button><p role="alert">${note}</p></form></html>`;

export function createVitalis({ source, base = '/vitalis' }) {
  const today = env => new Intl.DateTimeFormat('en-CA', { timeZone: env.VITALIS_TIME_ZONE || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

  async function summary(env) {
    const s = await source(env), T = today(env);
    const [a, b, sleep, profile] = await Promise.all([s.daily_summary({ start_date: plus(T, -30), end_date: T }), s.daily_summary({ start_date: plus(T, -61), end_date: plus(T, -31) }), s.sleep({ start_date: plus(T, -60), end_date: T }), s.profile({})]);
    return summarise({ days: [...(b.days || []), ...(a.days || [])], sessions: sleep.sessions || [], age: profile.profile?.age }, { today: T, goal: Number(env.VITALIS_GOAL_MINUTES) || 480, wake: /^\d\d:\d\d$/.test(env.VITALIS_WAKE || '') ? env.VITALIS_WAKE : '07:00' });
  }

  async function signedIn(request, env) {
    const m = (request.headers.get('cookie') || '').match(/(?:^|;\s*)vitalis=(\d+)\.([0-9a-f]{64})/);
    return !!m && +m[1] > Date.now() && same(m[2], await sign(m[1], env.VITALIS_PASSWORD));
  }

  // Returns a Response for its own paths, or null so your Worker can carry on.
  async function handle(request, env) {
    const url = new URL(request.url), path = url.pathname.replace(/\/$/, '');
    if (path !== base && !path.startsWith(base + '/')) return null;
    const at = path.slice(base.length), dash = strong(env.VITALIS_PASSWORD, 16);
    if (at === '/api/today' && request.method === 'GET') {
      if (!strong(env.VITALIS_WIDGET_TOKEN, 24)) return json({ error: 'Widget is off. Set VITALIS_WIDGET_TOKEN (24+ characters).' }, 404);
      if (!await same(request.headers.get('authorization') || '', 'Bearer ' + env.VITALIS_WIDGET_TOKEN)) return json({ error: 'Wrong token' }, 401);
      try { return json(await summary(env)); } catch { return json({ error: 'Could not read your health data' }, 502); }
    }
    if (!dash) return json({ error: 'Dashboard is off. Set VITALIS_PASSWORD (16+ characters).' }, 404);
    if (at === '/icon.png') return new Response(icon, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } });
    if (at === '/app.webmanifest') return new Response(JSON.stringify({ name: 'Vitalis', short_name: 'Vitalis', start_url: base, scope: base, display: 'standalone', icons: [{ src: base + '/icon.png', sizes: '512x512', type: 'image/png' }] }), { headers: { 'content-type': 'application/manifest+json' } });
    if (request.method === 'POST' && request.headers.get('origin') !== url.origin) return json({ error: 'Wrong origin' }, 403);
    if (at === '/login' && request.method === 'POST') {
      const f = await request.formData().catch(() => null);
      if (!f || !await same(f.get('password') || '', env.VITALIS_PASSWORD)) { await new Promise(r => setTimeout(r, 1000)); return html(login(base, "That password isn't right."), 401); }
      const exp = String(Date.now() + 30 * DAY), local = url.protocol === 'http:' ? '' : ' Secure;';
      return new Response(null, { status: 303, headers: { ...HEAD, location: base, 'set-cookie': `vitalis=${exp}.${await sign(exp, env.VITALIS_PASSWORD)}; Path=${base}; Max-Age=2592000; HttpOnly;${local} SameSite=Lax` } });
    }
    const ok = await signedIn(request, env);
    if (at === '' && request.method === 'GET') return ok ? html(page.replace('<head>', `<head><script>window.VITALIS_API=${JSON.stringify(base + '/api/tool/')}</script><link rel="manifest" href="${base}/app.webmanifest" crossorigin="use-credentials"><link rel="apple-touch-icon" href="${base}/icon.png"><meta name="apple-mobile-web-app-capable" content="yes">`)) : html(login(base));
    const tool = at.match(/^\/api\/tool\/(\w+)$/)?.[1];
    if (tool && request.method === 'POST') {
      if (!ok) return json({ code: 'needs_login' }, 401);
      if (!TOOLS.includes(tool)) return json({ error: 'No such tool' }, 404);
      const raw = await request.json().catch(() => ({})), input = {};
      for (const k of ['start_date', 'end_date', 'start', 'end']) if (/^\d{4}-\d\d-\d\d$/.test(raw?.[k])) input[k] = raw[k];
      if (Number.isInteger(raw?.window_minutes) && raw.window_minutes > 0 && raw.window_minutes <= 1440) input.window_minutes = raw.window_minutes;
      try { return json(await (await source(env))[tool](input)); } catch { return json({ error: 'Could not read your health data' }, 502); }
    }
    return json({ error: 'Not found' }, 404);
  }

  // Call from your scheduled() handler.
  async function morning(env) {
    if (!env.VITALIS_MESSAGE_URL) return false;
    const text = message(await summary(env)), key = { slack: 'text', telegram: 'text', discord: 'content' }[env.VITALIS_MESSAGE_FORMAT];
    const r = await fetch(env.VITALIS_MESSAGE_URL, { method: 'POST', headers: { 'content-type': key ? 'application/json' : 'text/plain;charset=utf-8' }, body: key ? JSON.stringify({ [key]: text }) : text });
    if (!r.ok) throw new Error('Morning message failed: ' + r.status);
    return true;
  }
  return { fetch: handle, summary, morning };
}
