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

/* Online copy. Here it uses the private storage of this Claude page.
   The production app swaps this one object for Supabase; nothing else changes. */
const Cloud = (() => {
  let col = null, seen = {}, busy = false, again = false, t = 0;
  const c = { state:'off', at:null, err:'', onchange:() => {} };
  const set = (s, e = '') => { c.state = s; c.err = e; c.onchange(); };
  const limit = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
  const split = D => { const { sessions, ...rest } = D, o = { state:JSON.stringify(rest) }; for (const s of sessions) o['s_' + s.id] = JSON.stringify(s); return o; };
  c.start = async () => { /* returns the saved copy, or null when there is none, or throws */
    const cl = window.claude; if (!cl || !cl.use) { set('none'); return null; }
    set('wait'); const [db, user] = await Promise.all([cl.use('db'), cl.use('user')]); const id = user && await user.id(); if (!db || !id) { set('none'); return null; }
    const k = db.collection('data/users/' + id); let q = null;
    for (let i = 0; i < 3 && !q; i++) { try { const r = await limit(k.limit(1000).get(), 12000); if (!r.metadata.fromCache || r.docs.length) q = r; else await new Promise(r => setTimeout(r, 1500)); } catch (e) { if (i === 2) { set('fail', 'Could not be reached'); throw e; } } }
    if (!q) { set('fail', 'Could not be reached'); throw new Error('cache'); }
    col = k; seen = {}; let st = null; const ss = []; for (const d of q.docs) { const v = d.data(); if (!v || typeof v.j !== 'string') continue; seen[d.id] = v.j; try { const o = JSON.parse(v.j); if (d.id === 'state') st = o; else ss.push(o); } catch (e) {} }
    set('on'); return st || ss.length ? { ...(st || freshState()), sessions:ss } : null;
  };
  c.push = D => { clearTimeout(t); t = setTimeout(() => c.now(D), 1500); };
  c.now = async D => { if (!col) return false; if (busy) { again = D; return true; } busy = true;
    try { const o = split(D); for (const k in o) if (seen[k] !== o[k]) { set('wait'); await limit(col.doc(k).set({ j:o[k] }), 20000); seen[k] = o[k]; }
      for (const k in seen) if (k !== 'state' && !(k in o)) { await limit(col.doc(k).delete(), 20000); delete seen[k]; } c.at = Date.now(); set('on'); }
    catch (e) { set('fail', e && e.code === 'quota_exceeded' ? 'The online copy is full' : 'Waiting for a connection'); clearTimeout(t); t = setTimeout(() => c.now(Store.D), 30000); }
    busy = false; if (again) { const n = again; again = false; return c.now(n); } return c.state === 'on'; };
  c.erase = async () => { if (!col) return; for (const k of Object.keys(seen)) { await col.doc(k).delete(); delete seen[k]; } };
  c.stop = () => { clearTimeout(t); col = null; set('off'); };
  return c;
})();
