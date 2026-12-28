/* Offline use and updates */
if ('serviceWorker' in navigator) {
  const n = navigator.serviceWorker, had = !!n.controller; let done = false;
  n.register('sw.js', { updateViaCache:'none' }).then(r => { r.update(); document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update(); }); }).catch(() => {});
  /* A new version takes over at once, unless you are in the middle of something */
  n.addEventListener('controllerchange', () => { const F = window.FORGE; if (had && !done && F && F.ready && !F.D.active && !F.S.sheet && !F.S.ed && !F.S.run) { done = true; try { sessionStorage.setItem('forge-upd', '1'); } catch (e) {} F.Store.save(false).then(() => location.reload()); } });
}
