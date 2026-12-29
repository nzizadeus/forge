/* Saving. Every change is written on the phone at once (two places), then copied online.
   Real data and sample data live in separate databases. */
const Store = (() => {
  let name = 'forge', idb = null, D = null, timer = 0, lsOK = true;
  const LS = () => name + '-state';
  const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const open = () => new Promise(ok => { let r; try { r = indexedDB.open(name, 1); } catch (e) { return ok(null); }
    r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('photos', { keyPath:'id' }); };
    r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); });
  const tx = (s, m) => idb.transaction(s, m).objectStore(s);
  const kvGet = async k => { try { return idb ? await req(tx('kv', 'readonly').get(k)) : undefined; } catch (e) { return undefined; } };
  const kvPut = async (k, v) => { try { if (idb) await req(tx('kv', 'readwrite').put(v, k)); return !!idb; } catch (e) { return false; } };
  const load = async (which, seed) => {
    name = which; if (idb) idb.close(); idb = await open();
    let a = await kvGet('state'), b = null; try { b = localStorage.getItem(LS()); lsOK = true; } catch (e) { lsOK = false; }
    const parse = x => { try { return x ? JSON.parse(x) : null; } catch (e) { return null; } };
    a = parse(a); b = parse(b); let raw = a && b ? ((b.u || 0) > (a.u || 0) ? b : a) : a || b; const isNew = !raw;
    if (raw && (raw.schema || 1) < SCHEMA) { await kvPut('before-update-' + (raw.schema || 1), JSON.stringify(raw)); await kvPut('snap-before-7', JSON.stringify(raw)); const k = parse(await kvGet('snaps')) || []; if (!k.includes('before-7')) { k.unshift('before-7'); await kvPut('snaps', JSON.stringify(k)); } }
    D = raw ? migrate(raw) : seed();
    if (raw) { const day = iso(new Date()), keys = parse(await kvGet('snaps')) || []; if (!keys.includes(day)) { await kvPut('snap-' + day, JSON.stringify(D)); keys.push(day); while (keys.filter(k => k !== 'before-7').length > 7) { const k = keys.splice(keys.findIndex(q => q !== 'before-7'), 1)[0]; try { tx('kv', 'readwrite').delete('snap-' + k); } catch (e) {} } await kvPut('snaps', JSON.stringify(keys)); } }
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}
    return { D, isNew, ok:!!idb || lsOK };
  };
  let chain = Promise.resolve();
  const save = (touch = true) => { if (touch) D.u = Date.now(); const s = JSON.stringify(D); let ok = false; try { localStorage.setItem(LS(), s); ok = true; } catch (e) { try { localStorage.removeItem(LS()); } catch (_) {} }
    chain = chain.then(() => kvPut('state', s)).then(r => { api.saved = r || ok; }); if (api.onsave) api.onsave(); return chain; };
  const replace = d => { D = d; return save(false); };
  /* photos stay on the phone, in their own store */
  const photos = async () => { try { return idb ? await req(tx('photos', 'readonly').getAll()) : []; } catch (e) { return []; } };
  const addPhoto = async p => { if (!idb) throw new Error('no storage'); await req(tx('photos', 'readwrite').put(p)); };
  const delPhoto = async id => { if (idb) await req(tx('photos', 'readwrite').delete(id)); };
  const snaps = async () => { try { return JSON.parse(await kvGet('snaps')) || []; } catch (e) { return []; } };
  const snap = async k => { try { return migrate(JSON.parse(await kvGet('snap-' + k))); } catch (e) { return null; } };
  const snapNow = async () => { const day = iso(new Date()); await kvPut('snap-' + day, JSON.stringify(D)); const k = await snaps(); if (!k.includes(day)) { k.push(day); await kvPut('snaps', JSON.stringify(k)); } };
  const wipe = async () => { D = null; try { localStorage.removeItem(LS()); } catch (e) {} if (idb) { try { await req(tx('kv', 'readwrite').clear()); await req(tx('photos', 'readwrite').clear()); } catch (e) {} } };
  const api = { load, save, replace, photos, addPhoto, delPhoto, snaps, snap, snapNow, wipe, get name() { return name; }, get D() { return D; }, saved:true, onsave:null };
  return api;
})();

/* Online copy. The whole state is compressed and locked on this phone, then kept by his own free service.
   The recovery code is the key: it names the copy, proves the right to it and unlocks it. It is never sent. */
const Cloud = (() => {
  const te = new TextEncoder(), LS = 'forge-copy', AB = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const b64 = u => { let s = ''; u = new Uint8Array(u); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const read = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } }, write = o => { st = o; keys = null; try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) {} };
  let st = read(), keys = null, live = false, busy = null, again = false, t = 0, wait = 0;
  const c = { state:st.k ? 'off' : 'none', err:'', onchange:() => {}, onnewer:null, get at() { return st.at || null; }, get kept() { return !!st.kept; } };
  const set = (s, e = '') => { const ch = c.state !== s || c.err !== e; c.state = s; c.err = e; if (ch) c.onchange(); };
  const fail = (m, status) => Object.assign(new Error(m), { status });
  const derive = async k => { const m = await crypto.subtle.importKey('raw', k, 'HKDF', false, ['deriveBits', 'deriveKey']), p = i => ({ name:'HKDF', hash:'SHA-256', salt:te.encode('forge copy 1'), info:te.encode(i) }); return { id:b64(await crypto.subtle.deriveBits(p('id'), m, 192)), secret:b64(await crypto.subtle.deriveBits(p('secret'), m, 256)), key:await crypto.subtle.deriveKey(p('key'), m, { name:'AES-GCM', length:256 }, false, ['encrypt', 'decrypt']) }; };
  const own = async () => keys || (keys = await derive(un64(st.k)));
  const call = async (url, path, body) => { let r; const b = JSON.stringify(body), ab = new AbortController(), to = setTimeout(() => ab.abort(), 30000); try { r = await fetch(url + path, { method:'POST', headers:{ 'content-type':'application/json' }, body:b, signal:ab.signal, keepalive:b.length < 6e4 }); } catch (e) { throw fail('Waiting for a connection', 0); } finally { clearTimeout(to); } const j = await r.json().catch(() => ({})); if (!r.ok) throw fail(j.error === 'Not found' ? 'The service needs its update first' : j.error || 'The service refused the request', r.status); return j; };
  const pipe = async (u, s) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer());
  const lock = async (o, key) => { let u = te.encode(JSON.stringify(o)), z = 0; if (typeof CompressionStream === 'function') { u = await pipe(u, new CompressionStream('gzip')); z = 1; } const iv = crypto.getRandomValues(new Uint8Array(12)), x = new Uint8Array(await crypto.subtle.encrypt({ name:'AES-GCM', iv, additionalData:new Uint8Array([z]) }, key, u)), out = new Uint8Array(13 + x.length); out[0] = z; out.set(iv, 1); out.set(x, 13); return b64(out); };
  const unlock = async (s, key) => { const u = un64(s); let x; try { x = new Uint8Array(await crypto.subtle.decrypt({ name:'AES-GCM', iv:u.slice(1, 13), additionalData:u.slice(0, 1) }, key, u.slice(13))); } catch (e) { throw fail('The online copy could not be opened with this code'); } if (u[0]) x = await pipe(x, new DecompressionStream('gzip')); return JSON.parse(new TextDecoder().decode(x)); };
  /* 16 random bytes and one check byte, written in letters and numbers that cannot be confused */
  const sum = async k => new Uint8Array(await crypto.subtle.digest('SHA-256', k))[0];
  const spell = async k => { const a = [...k, await sum(k)]; let n = 0n, o = ''; a.forEach(v => { n = n << 8n | BigInt(v); }); n <<= 4n; for (let i = 0; i < 28; i++) { o = AB[Number(n & 31n)] + o; n >>= 5n; } return o.match(/.{4}/g).join('-'); };
  const parse = async txt => { const w = String(txt).trim().replace(/\s+/g, ''), i = w.lastIndexOf('/'); let url = i > 0 ? w.slice(0, i).replace(/\/+$/, '') : '', s = w.slice(i + 1).toUpperCase().replace(/-/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'); if (s.length !== 28 || [...s].some(x => !AB.includes(x))) throw fail('That is not a full recovery code'); let n = 0n; for (const x of s) n = n << 5n | BigInt(AB.indexOf(x)); n >>= 4n; const a = new Uint8Array(17); for (let j = 16; j >= 0; j--) { a[j] = Number(n & 255n); n >>= 8n; } const k = a.slice(0, 16); if (await sum(k) !== a[16]) throw fail('One character in the code is wrong'); if (url && !/^https?:\/\//.test(url)) url = 'https://' + url; return { url, k }; };
  c.code = async () => st.k ? `${st.url.replace(/^https:\/\//, '')}/${await spell(un64(st.k))}` : '';
  c.keep = () => { write({ ...st, kept:1 }); c.onchange(); };
  c.ready = () => !!st.k; c.url = () => st.url || '';
  /* First time: makes the key here and saves the first copy */
  c.setup = async (url, code, D) => { url = url.trim().replace(/\/+$/, ''); if (!/^https?:\/\//.test(url)) url = 'https://' + url; const k = crypto.getRandomValues(new Uint8Array(16)), o = await derive(k), tag = b64(crypto.getRandomValues(new Uint8Array(18))), u = D.u, r = await call(url, '/copy/save', { id:o.id, secret:o.secret, make:1, code, tag, data:await lock(D, o.key) }); write({ url, k:b64(k), tag, u, at:r.at }); live = true; set('on'); return true; };
  /* Another phone: the recovery code brings everything back */
  c.join = async (txt, url0) => { const { url, k } = await parse(txt), at = url || url0; if (!at) throw fail('Paste the whole code, with the address in front'); const o = await derive(k), r = await call(at, '/copy/read', { id:o.id, secret:o.secret }), d = await unlock(r.data, o.key); write({ url:at, k:b64(k), tag:r.tag, u:null, at:r.at, kept:1 }); live = true; set('on'); return d; };
  const pull = async day => { const o = await own(), r = await call(st.url, '/copy/read', { id:o.id, secret:o.secret, day }); return { r, d:await unlock(r.data, o.key) }; };
  /* On opening: returns the online version only when another phone changed it */
  c.start = async D => { if (!st.k) { live = false; set('none'); return null; } live = true; set('wait'); try { const o = await own(), i = await call(st.url, '/copy/info', { id:o.id, secret:o.secret }); if (i.tag === st.tag && D.settings.welcomed) { set('on'); return null; } const { r, d } = await pull(); write({ ...st, tag:r.tag, u:null, at:r.at }); set('on'); return d; } catch (e) { set('fail', e.message); throw e; } };
  c.push = D => { if (!live) return; clearTimeout(t); t = setTimeout(() => c.now(D), 4000); };
  c.now = D => { if (!live || !D.settings.welcomed) return Promise.resolve(false); if (busy) { again = true; return busy; } clearTimeout(t); return busy = (async () => { let ok = false; await null; /* so that busy is set before it can be cleared */
    try { for (let i = 0; i < 4; i++) { if (st.tag && D.u === st.u) { ok = true; break; } set('wait'); const o = await own(), u = D.u, tag = b64(crypto.getRandomValues(new Uint8Array(18)));
        try { const r = await call(st.url, '/copy/save', { id:o.id, secret:o.secret, base:st.tag, tag, data:await lock(D, o.key) }); if (!live) break; write({ ...st, tag, u, at:r.at }); D = Store.D; }
        catch (e) { if (e.status !== 409 || !live) throw e; /* another phone saved first: join the two, then save */ const { r, d } = await pull(); write({ ...st, tag:r.tag, u:null, at:r.at }); D = await c.onnewer(d); } }
      wait = 0; if (live) set(ok || D.u === st.u ? 'on' : 'wait'); ok = D.u === st.u; }
    catch (e) { if (live) { set('fail', e.message); wait = Math.min(6e5, Math.max(3e4, wait * 2)); clearTimeout(t); t = setTimeout(() => c.now(Store.D), wait); } }
    busy = null; if (again && live) { again = false; c.push(Store.D); } return ok; })(); };
  c.days = async () => { const o = await own(); return (await call(st.url, '/copy/info', { id:o.id, secret:o.secret })).days.map(d => d.day); };
  c.day = async d => (await pull(d)).d;
  c.erase = async () => { if (!st.k) return; const o = await own(); try { await call(st.url, '/copy/erase', { id:o.id, secret:o.secret }); } catch (e) { if (e.status !== 404) throw e; } live = false; st = {}; keys = null; try { localStorage.removeItem(LS); } catch (e) {} set('none'); };
  c.stop = () => { clearTimeout(t); live = false; set(st.k ? 'off' : 'none'); };
  addEventListener('online', () => { if (live && c.state === 'fail') c.now(Store.D); });
  return c;
})();
