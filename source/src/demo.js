/* Invented sample history, kept in its own separate storage. Never mixed with real data. */
const DEMO = today => {
  const D = freshState(); D.profile = { name:'Sample', target:85, height:'180 cm', units:'cm' }; D.u = 1; D.settings.welcomed = true; D.settings.cloud = false;
  D.week = { 1:'push', 2:'pull', 3:'recovery', 4:'legs', 5:'upper', 6:'home', 0:null }; D.places[0].db = [10, 12.5, 15, 17.5, 20, 22.5, 25, 27.5, 30];
  const from = addDays(today, -34); D.programs = [{ id:'demo80', name:'Sample 80', start:from, days:80, show:true, status:'on', checks:[1, 20, 40, 60, 80], targets:[['Body weight', '85 kg']] }];
  const W0 = { 'incline-db':15, bench:52.5, 'db-shoulder':15, lateral:10, 'oh-tri':30, pushdown:30, pulldown:50, row:50, 'rev-fly':5, 'incline-curl':10, hammer:12.5, 'rev-curl':20, 'leg-press':100, 'db-rdl':20, 'split-squat':10, 'leg-curl':35, calf:20, 'cable-crunch':35, 'db-row':22.5 };
  D.places[0].step.cable = 2.5; D.places[0].sure = { cable:1, barbell:1 };
  for (let d = from, n = 0; d < today; d = addDays(d, 1), n++) {
    if (n % 2 === 0) D.weights.push({ id:'dw' + n, u:1, date:d, kg:+(92 - n * .085 + [.2, -.3, .1, -.1, .3][n % 5]).toFixed(1) });
    const id = planFor(D, d); if (!id || id === 'recovery' || n === 11 || n === 26) continue; const rt = D.routines.find(r => r.id === id);
    const t0 = +noon(d) - 6 * 36e5, s = buildSession(D, rt, d, t0, { place:rt.folder }); s.id = 'demo' + n; s.u = 1; s.goal = targetFor(D, rt, { today:d, place:rt.folder }); s.t1 = t0 + (id === 'home' ? 41 : 74 + n % 7) * 6e4;
    s.ex.forEach((e, i) => { if (e.cardio) { if (!e.opt) { e.cardio.ok = 1; if (e.ex === 'treadmill') { e.cardio.incline = 8; e.cardio.speed = 5.5; } if (e.ex === 'bike') e.cardio.res = 6; } return; }
      const g = suggest(D, { ...rt.items[i], load:e.load }, { today:d, place:rt.folder }) || {}; e.sets.forEach((q, k) => { q.ok = 1; if (q.w == null && usesKg(styleOf(D, e))) q.w = W0[e.ex]; if (g.w != null && g.change) q.w = g.w; q.r = g.reps ? g.reps[k] : q.r; if (k && (n + i) % 4 === 0) q.r = Math.max(1, q.r - 1); }); e.effort = (n + i) % 9 ? 'good' : 'max'; if (s.goal && s.goal.ex === e.ex && n % 3) { const G = s.goal, w = work(e); if (G.kind === 'weight') { w[0].w = G.w; w[0].r = Math.max(w[0].r, G.reps[0]); } else if (G.kind === 'reps') { w[G.set].r = G.best; if (G.w != null) w[G.set].w = G.w; } } }); if (s.goal) s.goal.hit = goalMet(D, s, s.goal) ? 1 : 0;
    D.sessions.push(s);
  }
  D.tests = [{ id:'dt1', ex:'pullup', date:from, r:5 }, { id:'dt2', ex:'pullup', date:addDays(from, 28), r:7 }]; D.measures = [{ id:'dm1', date:from, part:'Waist', v:101, unit:'cm' }, { id:'dm3', date:addDays(from, 30), part:'Chest', v:104, unit:'cm' }, { id:'dm4', date:addDays(from, 30), part:'Upper arm', v:38, unit:'cm' }, { id:'dm2', date:addDays(from, 30), part:'Waist', v:98.5, unit:'cm' }];
  D.milestones = [['pullup', 'pullup', 'reps', 5, 10], ['dip', 'dip', 'reps', 5, 15], ['bench', 'bench', 'weight', 52.5, 80], ['incline', 'incline-db', 'weight', 15, 25], ['shoulder', 'db-shoulder', 'weight', 15, 17.5], ['muscleup', 'muscleup', 'reps', 0, 1]].map(m => ({ id:'ms-' + m[0], u:1, ex:m[1], type:m[2], from:m[3], to:m[4], ...(m[2] === 'weight' ? { reps:5 } : {}) })); D.milestones.push({ id:'ms-body', u:1, type:'body', from:92.2, to:85 });
  return D;
};
