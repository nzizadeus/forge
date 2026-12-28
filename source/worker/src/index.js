/* FORGE reminders. Holds encrypted messages and sends each one at its time through Web Push.
   It never sees the text: the phone encrypts every message with its own key before upload.
   The signing key is created here on first use and never leaves this service. */
import { DurableObject } from 'cloudflare:workers';

const enc = new TextEncoder();
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const HOSTS = /^(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)$/;
const MAX = { devices: 5, jobs: 60, body: 200_000, ahead: 16 * 864e5, keep: 20 * 864e5, idle: 60 * 864e5 };
const same = (a, b) => { a = enc.encode(String(a)); b = enc.encode(String(b)); if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; };

export class Reminders extends DurableObject {
  async key() {
    let k = await this.ctx.storage.get('vapid');
    if (!k) { const p = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']); k = { jwk: await crypto.subtle.exportKey('jwk', p.privateKey), pub: b64(await crypto.subtle.exportKey('raw', p.publicKey)) }; await this.ctx.storage.put('vapid', k); }
    return k;
  }
  async publicKey() { return (await this.key()).pub; }
  async devices() { return this.ctx.storage.list({ prefix: 'd:' }); }
  async own(id, secret) { const d = await this.ctx.storage.get('d:' + id); return d && same(d.secret, secret) ? d : null; }

  async sync(q) {
    let d = await this.ctx.storage.get('d:' + q.id);
    if (d && !same(d.secret, q.secret)) return { error: 'Not this device', status: 403 };
    if (!d) { const all = await this.devices(); for (const [k, v] of all) if (Date.now() - v.seen > MAX.idle || v.gone) { await this.ctx.storage.delete(k); all.delete(k); } if (all.size >= MAX.devices) return { error: 'Too many devices', status: 409 }; d = { secret: q.secret, sent: {}, log: [] }; }
    const now = Date.now(); if (d.endpoint !== q.endpoint) d.gone = 0; d.endpoint = q.endpoint; d.seen = now;
    for (const k in d.sent) if (now - d.sent[k] > MAX.keep) delete d.sent[k];
    /* A message already sent is never queued again, even if the phone uploads it twice */
    d.jobs = q.jobs.filter(j => !d.sent[j.id] && j.at > now - 6e4 && j.at < now + MAX.ahead).sort((a, b) => a.at - b.at);
    await this.ctx.storage.put('d:' + q.id, d); await this.arm(); return { ok: true, queued: d.jobs.length, gone: !!d.gone, log: d.log };
  }
  async test(q) { const d = await this.own(q.id, q.secret); if (!d) return { error: 'Connect first', status: 403 }; d.jobs = [...(d.jobs || []).filter(j => !j.test), { id: 'test-' + Date.now(), at: Date.now() + q.delay * 1000, ttl: 300, body: q.body, test: 1 }].sort((a, b) => a.at - b.at); await this.ctx.storage.put('d:' + q.id, d); await this.arm(); return { ok: true }; }
  async state(q) { const d = await this.own(q.id, q.secret); return d ? { ok: true, queued: (d.jobs || []).length, gone: !!d.gone, log: d.log } : { error: 'Unknown device', status: 404 }; }
  async stop(q) { if (await this.own(q.id, q.secret)) await this.ctx.storage.delete('d:' + q.id); await this.arm(); return { ok: true }; }

  async arm() { let t = Infinity; for (const [, d] of await this.devices()) if (!d.gone && d.jobs && d.jobs[0]) t = Math.min(t, d.jobs[0].at); if (t === Infinity) await this.ctx.storage.deleteAlarm(); else await this.ctx.storage.setAlarm(Math.max(t, Date.now() + 50)); }

  async alarm() {
    const now = Date.now();
    for (const [k, d0] of await this.devices()) {
      const due = (d0.jobs || []).filter(j => j.at <= now + 500); if (!due.length || d0.gone) continue;
      /* Written down before sending, so a crash can never send the same reminder twice */
      d0.jobs = d0.jobs.filter(j => j.at > now + 500); due.forEach(j => { d0.sent[j.id] = now; }); await this.ctx.storage.put(k, d0);
      for (const j of due) {
        let st = 'late'; if (now <= j.at + j.ttl * 1000) st = await this.send(d0.endpoint, j).catch(() => 0);
        const d = await this.ctx.storage.get(k); if (!d) break;
        if (st === 404 || st === 410) d.gone = 1;
        else if ((st === 0 || st === 429 || st >= 500) && (j.tries || 0) < 3) { delete d.sent[j.id]; d.jobs = [...d.jobs, { ...j, tries: (j.tries || 0) + 1, at: now + 3e4 * 2 ** (j.tries || 0), ttl: Math.max(1, j.ttl - 60) }].sort((a, b) => a.at - b.at); }
        d.log = [{ at: now, st, test: j.test }, ...d.log].slice(0, 12); await this.ctx.storage.put(k, d);
      }
    }
    await this.arm();
  }
  async send(endpoint, j) {
    const k = await this.key(), u = new URL(this.env.PUSH_TEST_URL || endpoint), h = b64(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))), c = b64(enc.encode(JSON.stringify({ aud: u.origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: this.env.CONTACT })));
    const key = await crypto.subtle.importKey('jwk', k.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']), sig = b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(h + '.' + c)));
    const r = await fetch(u, { method: 'POST', headers: { Authorization: `vapid t=${h}.${c}.${sig}, k=${k.pub}`, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(j.ttl), Urgency: 'high' }, body: un64(j.body) }); return r.status;
  }
}

export default {
  async fetch(req, env) {
    const o = req.headers.get('Origin'), allowed = env.APP_ORIGIN.split(',').map(s => s.trim()), H = { 'Access-Control-Allow-Origin': allowed.includes(o) ? o : allowed[0], 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Max-Age': '86400', Vary: 'Origin', 'Cache-Control': 'no-store' };
    const say = (b, s = 200) => Response.json(b, { status: s, headers: H }), url = new URL(req.url); if (req.method === 'OPTIONS') return new Response(null, { headers: H });
    if (req.method === 'GET' && url.pathname === '/') return say({ forge: 'reminders', ready: !!env.FORGE_CODE });
    if (o && !allowed.includes(o)) return say({ error: 'Wrong app address' }, 403); if (!env.FORGE_CODE || env.FORGE_CODE.length < 8) return say({ error: 'Set FORGE_CODE to at least 8 characters' }, 503); if (req.method !== 'POST') return say({ error: 'Not found' }, 404);
    if (+(req.headers.get('content-length') || 0) > MAX.body) return say({ error: 'Too large' }, 413); let q; try { q = JSON.parse((await req.text()).slice(0, MAX.body)); } catch { return say({ error: 'Bad request' }, 400); }
    if (!same(q.code || '', env.FORGE_CODE)) return say({ error: 'Wrong setup code' }, 401); const S = env.REMINDERS.get(env.REMINDERS.idFromName('main')), out = r => say(r, r.status || 200);
    if (url.pathname === '/key') return say({ key: await S.publicKey() });
    if (!/^[\w-]{16,64}$/.test(q.id || '') || !/^[\w-]{24,128}$/.test(q.secret || '')) return say({ error: 'Bad device' }, 400);
    if (url.pathname === '/sync') { let u; try { u = new URL(q.endpoint); } catch { return say({ error: 'Bad address' }, 400); } if (u.protocol !== 'https:' || !HOSTS.test(u.hostname)) return say({ error: 'Unknown push service' }, 400);
      if (!Array.isArray(q.jobs) || q.jobs.length > MAX.jobs || !q.jobs.every(j => /^[\w-]{8,64}$/.test(j.id) && Number.isFinite(j.at) && j.ttl > 0 && j.ttl <= 86400 && typeof j.body === 'string' && /^[\w-]{40,6000}$/.test(j.body))) return say({ error: 'Bad messages' }, 400); return out(await S.sync({ id: q.id, secret: q.secret, endpoint: q.endpoint, jobs: q.jobs.map(({ id, at, ttl, body }) => ({ id, at, ttl, body })) })); }
    if (url.pathname === '/test') { if (!/^[\w-]{40,6000}$/.test(q.body || '')) return say({ error: 'Bad message' }, 400); return out(await S.test({ ...q, delay: Math.max(0, Math.min(120, +q.delay || 0)) })); }
    if (url.pathname === '/state') return out(await S.state(q)); if (url.pathname === '/stop') return out(await S.stop(q)); return say({ error: 'Not found' }, 404);
  },
};
