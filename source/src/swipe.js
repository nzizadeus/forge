/* Swipe from the left edge to go back, as on any iPhone app. The page follows the finger, the previous one waits
   underneath, and letting go does exactly what the page's own back button does. */
const Swipe = (() => {
  const EDGE = 28; let g = null, under = null, busy = false;
  const button = () => app.querySelector('.full, .spl, .sheet') ? null : app.querySelector('.dk [aria-label="Back"]') || (S.v === 'active' && app.querySelector('.bar [data-a="go:today"]')) || null;
  const front = () => [...app.children].filter(e => e !== under && e.matches('.sc,.fade,.dk'));
  /* The page this will land on, or null when the button first has to ask something */
  const target = a => a === 'back' ? hist[hist.length - 1] || ['today'] : a.startsWith('go:') ? [a.slice(3)] : a === 'edback' && (JSON.stringify(S.ed) === S.ed0 || !S.ed.items.length) ? hist[hist.length - 1] || ['today'] : null;
  const peek = ([v, ex, sid], top) => { const o = [S.v, S.ex, S.sid]; let h = ''; try { S.v = v; if (ex) S.ex = ex; if (sid) S.sid = sid; h = V[v](); } catch (e) { h = ''; } [S.v, S.ex, S.sid] = o; if (!h) return; under = document.createElement('div'); under.className = 'under'; under.setAttribute('aria-hidden', 'true'); under.inert = true; under.innerHTML = h + '<i></i>'; app.append(under); const s = under.querySelector('.sc'); if (s) s.scrollTop = top ? 0 : scr[s.dataset.k] || 0; clouds(); };
  const place = (x, ms = 0) => { const W = app.clientWidth, k = Math.max(0, Math.min(1, x / W)), t = ms ? `transform ${ms}ms cubic-bezier(.2,.8,.25,1)` : 'none'; front().forEach(e => { e.style.transition = t; e.style.transform = `translate3d(${x}px,0,0)`; }); if (under) { under.style.transition = t; under.style.transform = `translate3d(${(k - 1) * 28}%,0,0)`; const i = under.lastElementChild; i.style.transition = ms ? `opacity ${ms}ms linear` : 'none'; i.style.opacity = 1 - k; } };
  const clear = () => { app.classList.remove('swp'); front().forEach(e => { e.style.transition = e.style.transform = ''; }); if (under) under.remove(); under = null; g = null; busy = false; };
  const end = go => { const G = g; if (!G) return; if (!G.on) { g = null; return; } busy = true; const W = app.clientWidth, ms = rm.matches ? 0 : 260; place(go && under ? W : 0, ms); g = null;
    setTimeout(() => { const u = under; if (!go || !G.b.isConnected) return clear(); if (!u) { clear(); return A[G.a.split(':')[0]](...G.a.split(':').slice(1)); }
      A[G.a.split(':')[0]](...G.a.split(':').slice(1)); busy = false; under = null; /* the drawn page stays on top until the new one has drawn its pictures */ u.classList.add('top'); app.append(u); clouds(); setTimeout(() => u.remove(), 90); }, ms + 10); };
  app.addEventListener('touchstart', e => { if (g && e.touches.length > 1) return end(false); if (busy || e.touches.length !== 1) return; const t = e.touches[0]; if (t.clientX - app.getBoundingClientRect().left > EDGE) return; const b = button(); if (!b) return; g = { b, a:b.dataset.a, x:t.clientX, y:t.clientY, on:false, lx:t.clientX, lt:e.timeStamp, v:0 }; }, { passive:true });
  app.addEventListener('touchmove', e => { if (!g) return; const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > dx) { g = null; return; } if (dx < 6 || dx < Math.abs(dy)) return; g.on = true; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); const p = target(g.a); app.classList.add('swp'); if (p) peek(p, g.a.startsWith('go:')); }
    if (e.cancelable) e.preventDefault(); if (!g.b.isConnected) { clear(); return; } const dt = e.timeStamp - g.lt; if (dt > 0) g.v = .6 * (t.clientX - g.lx) / dt + .4 * g.v; g.lx = t.clientX; g.lt = e.timeStamp; place(Math.max(0, under ? dx : dx * .35)); }, { passive:false });
  app.addEventListener('touchend', e => { if (!g) return; const dx = g.lx - g.x, held = e.timeStamp - g.lt > 90; end(dx > app.clientWidth * .38 ? held || g.v > -.25 : dx > 24 && !held && g.v > .35); });
  app.addEventListener('touchcancel', () => end(false));
  return { get on() { return !!(g && g.on) || busy; } };
})();
