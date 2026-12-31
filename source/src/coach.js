/* Coaching rules: weekly rings, today's target, streaks, milestones, the Sunday report, short lines
   and the notification plan. Pure functions on logged data. No network, no AI service. */
const PRACTICE = id => { const x = EX[id]; return !!x && (x.kind === 'cali' || ['knee-raise', 'leg-raise', 'hollow'].includes(id)); };
const mondayOf = d => addDays(d, -((noon(d).getDay() + 6) % 7));
const coachOf = D => D.coach;
/* A strength session: real working sets, not the light home practice */
const homeR = (D, s) => { const r = D.routines.find(q => q.id === s.rid); return r ? r.folder === 'home' : s.place === 'home'; };
/* While the week has gym days, home sessions are light extras. Once the plan is home only, they are the training and count in full. */
const heavy = (D, id) => { const r = D.routines.find(x => x.id === id); return !!r && !r.items.every(i => i.opt || exOf(D, i.ex).mode === 'cardio'); };
const homeMain = (D, d) => { const w = Object.values(weekAt(D, d)).filter(id => heavy(D, id)); return w.length > 0 && w.every(id => D.routines.find(x => x.id === id).folder === 'home'); };
const setsIn = s => sum(s.ex.filter(e => !e.cardio && !e.skipped).map(e => work(e).length));
const strength = (D, s) => !s.solo && (!homeR(D, s) || homeMain(D, s.date)) && sum(s.ex.filter(e => !e.cardio && !e.skipped).map(e => work(e).length)) >= 3;
const practiceIn = s => s.ex.some(e => !e.skipped && !e.cardio && PRACTICE(e.ex) && work(e).length);
const inBreak = (D, d) => D.breaks.some(b => d >= b.from && d <= b.to);
/* Primary days are the planned strength days; Saturday practice and recovery never count against you */
const primary = (D, id, d) => { if (!heavy(D, id)) return false; return D.routines.find(x => x.id === id).folder !== 'home' || (!!d && homeMain(D, d)); };
const between = (list, a, b) => list.filter(s => s.date >= a && s.date <= b);
/* One day counts once, whether logged or reported */
const trainDays = (D, a, b) => { const m = {}; between(D.sessions, a, b).filter(s => strength(D, s)).forEach(s => { const k = s.date + '|' + (s.rid || s.name); m[k] = { id:s.id, date:s.date, name:s.name, how:s.short ? 'short' : s.partial ? 'part' : 'full' }; }); between(D.reported, a, b).filter(r => primary(D, r.rid, r.date)).forEach(r => { const k = r.date + '|' + r.rid; if (!m[k]) m[k] = { date:r.date, name:r.name, how:'reported' }; }); return Object.values(m).sort((x, y) => x.date < y.date ? -1 : 1); };
const ringsFor = (D, mon) => {
  const end = addDays(mon, 6), T = D.coach.rings, S = between(D.sessions, mon, end), tr = trainDays(D, mon, end);
  const mv = sum(S.flatMap(s => s.ex).filter(e => e.cardio && e.cardio.ok && e.ex !== 'mobility').map(e => +e.cardio.min || 0));
  const days = new Set(S.filter(practiceIn).map(s => s.date)); D.baselines.filter(b => b.date >= mon && b.date <= end && PRACTICE(b.ex) && D.reported.some(r => r.date === b.date)).forEach(b => days.add(b.date));
  const goal = weekGoal(D, mon);
  return [{ id:'train', name:'Train', v:tr.length, t:T.train, u:'sessions', goal, days:tr }, { id:'move', name:'Move', v:Math.round(mv), t:T.move, u:'min' }, { id:'practice', name:'Practice', v:days.size, t:T.practice, u:'sessions' }].map(r => ({ ...r, p:r.t ? Math.min(1, r.v / r.t) : 0, full:r.t > 0 && r.v >= r.t }));
};

/* ---------- weeks and streaks ---------- */
const firstDay = D => [...D.sessions.map(s => s.date), ...D.reported.map(r => r.date)].sort()[0] || null;
/* Planned breaks lower the week's goal; a whole week off is left out rather than counted as missed */
const weekGoal = (D, mon) => { let off = 0; for (let i = 0; i < 7; i++) { const d = addDays(mon, i); if (inBreak(D, d) && primary(D, planFor(D, d), d)) off++; } return Math.max(0, D.coach.rings.train - off); };
const weekState = (D, mon, today) => { const n = trainDays(D, mon, addDays(mon, 6)).length, goal = weekGoal(D, mon), over = addDays(mon, 6) < today, f = firstDay(D); return { mon, n, goal, state: !goal ? 'break' : n >= goal ? 'done' : !over ? 'open' : f && f > mon && f <= addDays(mon, 6) ? 'start' : 'short' }; };
const streaks = (D, today) => {
  const f = firstDay(D); if (!f) return { now:0, best:0, weeks:[] }; const weeks = []; for (let m = mondayOf(f); m <= today; m = addDays(m, 7)) weeks.push(weekState(D, m, today));
  let run = 0, best = 0; for (const w of weeks) { if (w.state === 'done') best = Math.max(best, ++run); else if (w.state === 'short') run = 0; } return { now:run, best, weeks };
};
const rolling = (D, today, days = 30) => { const f = firstDay(D); if (!f) return { plan:0, hit:0, pct:null }; const a = f > addDays(today, 1 - days) ? f : addDays(today, 1 - days); let plan = 0; const got = trainDays(D, a, today), on = new Set(got.map(g => g.date)); for (let d = a; d <= today; d = addDays(d, 1)) if (primary(D, planFor(D, d), d) && !inBreak(D, d) && (d < today || on.has(d))) plan++; const hit = Math.min(plan, got.length); return { plan, hit, pct:plan ? Math.round(hit / plan * 100) : null }; };
/* Days in a row on plan. Training and planned rest each add a day. A moved, skipped or break day holds the count without adding. A planned day that passes without training ends it. */
const trainedOn = D => new Set([...D.sessions.filter(s => !s.solo && s.ex.length).map(s => s.date), ...D.reported.map(r => r.date)]);
const streak = (D, today) => {
  const on = trainedOn(D), f = firstDay(D), out = { now:0, best:0, workouts:0, since:null, today:on.has(today), week:[] }, plan = d => primary(D, planFor(D, d), d) && !inBreak(D, d);
  const held = d => inBreak(D, d) || (Object.prototype.hasOwnProperty.call(D.moves, d) && !D.moves[d] && primary(D, weekAt(D, d)[noon(d).getDay()], d));
  if (f) for (let d = f; d <= today; d = addDays(d, 1)) { if (on.has(d)) { if (!out.now) out.since = d; out.now++; out.workouts++; } else if (plan(d)) { if (d < today) { out.now = out.workouts = 0; out.since = null; } } else if (out.now && !held(d)) out.now++; out.best = Math.max(out.best, out.now); }
  const mon = mondayOf(today); for (let i = 0; i < 7; i++) { const d = addDays(mon, i); out.week.push({ d, now:d === today, st:on.has(d) ? 'done' : !plan(d) ? 'rest' : d < today ? (f && d > f ? 'miss' : 'rest') : 'next' }); }
  return out;
};
/* Challenges: every workout lays a brick, and a full wall becomes a trophy.
   With a length in days the wall is as big as the plan, and a home session can fill a missed gym day. Without one, every workout counts. */
const wallSize = (D, p) => { if (!p.days) return Math.max(10, p.n || 50); let n = 0; for (let i = 0; i < p.days; i++) { const d = addDays(p.start, i); if (primary(D, planFor(D, d), d)) n++; } return Math.max(8, n || Math.round(p.days * 4 / 7)); };
const wall = (D, p, today) => {
  const end = p.done ? p.done.date : p.stop && p.status !== 'on' ? p.stop : today, n = p.n || wallSize(D, p), T = trainDays(D, p.start, end), has = new Set(T.map(t => t.id)), X = between(D.sessions, p.start, end).filter(s => !s.solo && !has.has(s.id) && setsIn(s) >= 3).map(s => ({ id:s.id, date:s.date, name:s.name, how:'extra' }));
  /* day by day: a missed gym day opens a gap, and the next extra session closes it */
  const made = new Set(Object.values(D.answers || {}).map(a => a.to).filter(Boolean)); /* a make-up day closes a gap, it is not a new planned day */
  let gap = 0; const fill = []; if (p.days) for (let d = p.start; d <= end; d = addDays(d, 1)) { const tr = T.some(t => t.date === d), pl = daysBetween(p.start, d) < p.days && !made.has(d) && primary(D, planFor(D, d), d) && !inBreak(D, d); if (pl && !tr && d < end) gap++; else if (tr && !pl && gap) gap--; for (const x of X) if (x.date === d && gap > 0) { gap--; fill.push(x); } }
  const list = [...T, ...(p.days ? fill : X)].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0).slice(0, n), day = daysBetween(p.start, today) + 1;
  return { n, list, laid:list.length, left:n - list.length, full:list.length >= n, day, soon:day < 1, late:!!p.days && day > p.days, behind:Math.min(gap, n - list.length) };
};
/* Between challenges Forge keeps building: an open wall of 50 that needs no setup */
const openWall = (D, today) => { const L = D.programs.filter(p => p.start && (p.done || p.stop)).map(p => (p.done || { date:p.stop }).date).sort(), f = firstDay(D); return { id:'open', name:'Next 50', start:L.length ? addDays(L[L.length - 1], 1) : f || today, days:null, n:50, status:'on', open:1 }; };
const activeWall = (D, today) => D.programs.find(p => p.status === 'on') || openWall(D, today);
/* Marks a finished wall and starts whatever is queued. Returns the finished challenge */
const wallCheck = (D, today) => {
  D.programs.forEach(p => { if (!p.n) { p.n = wallSize(D, p); p.u = Date.now(); } });
  let p = activeWall(D, today); const w = wall(D, p, today); if (!w.full) return null; const last = w.list[w.n - 1].date;
  if (p.open) { p = { ...p, id:'open-' + last, open:undefined }; D.programs.push(p); } p.status = 'done'; p.done = { date:last, days:daysBetween(p.start, last) + 1 }; p.metal = D.programs.filter(q => q.done).length - 1; p.u = Date.now();
  const q = D.programs.find(x => x.status === 'next'); if (q) { q.status = 'on'; q.start = addDays(last, 1); q.n = q.days ? wallSize(D, q) : q.n; q.u = Date.now(); } return p;
};
/* Planned strength days that passed without training or a move */
const missed = (D, from, today) => { const on = new Set(trainDays(D, from, today).map(t => t.date)), o = []; for (let d = from; d < today; d = addDays(d, 1)) if (primary(D, planFor(D, d), d) && !on.has(d) && !inBreak(D, d)) o.push(d); return o; };

/* The latest missed day of the past week that has not been answered for */
const unanswered = (D, today) => { const f = firstDay(D); if (!f) return null; const a = addDays(today, -6); return missed(D, f > a ? f : a, today).filter(d => !(D.answers || {})[d]).pop() || null; };
/* First day it can be made up: today or later this week, never on top of another planned workout */
const makeupDay = (D, today) => { const on = trainedOn(D); for (let i = 0; i < 7; i++) { const d = addDays(today, i), id = planFor(D, d); if (!inBreak(D, d) && !on.has(d) && !Object.values(D.answers || {}).some(a => a.to === d) && !(id && heavy(D, id) && !(D.routines.find(r => r.id === id).folder === 'home'))) return d; } return null; };
/* One all-out set per workout: a small, safe exercise that has been done before, a different one each time */
const allOut = (D, rt) => { if (!rt || rt.lad || D.coach.tone !== 'direct') return null; const L = rt.items.filter(i => { const x = exOf(D, i.ex); return !i.opt && x.mode !== 'cardio' && x.mode !== 'hold' && x.kind === 'iso' && historyOf(D, i.ex).length; }); return L.length ? L[D.sessions.filter(s => s.rid === rt.id).length % L.length].ex : null; };

/* ---------- one target per workout ---------- */
/* Built only from complete logged sets. Without them the target is simply to log a starting point. */
const targetFor = (D, rt, o = {}) => {
  if (rt.lad) return null; /* the ladder is its own target */
  const place = o.place || 'gym', today = o.today, C = [];
  rt.items.forEach((i, n) => {
    const x = exOf(D, i.ex); if (x.mode === 'cardio' || i.opt) return; const pr = prefOf(D, i.ex), it0 = { ...i, machine:pr.machine || '' }, style = styleOf(D, it0), H = historyOf(D, i.ex, { style, machine:it0.machine, skip:o.skip });
    if (!H.length || work(H[0].e).length < i.sets) return; const g = suggest(D, it0, { place, today, skip:o.skip }); if (!g) return;
    const W = work(H[0].e).slice(0, i.sets), r = W.map(s => s.r), w = usesKg(style) ? Math.max(...W.map(s => +s.w || 0)) : null, base = { ex:i.ex, style, prevW:w, prev:r, n:i.sets, order:n };
    const key = ['pullup', 'dip'].includes(i.ex) ? 0 : x.kind === 'compound' ? 1 : 2;
    if (g.dir === 'up' && w != null && g.w !== w) C.push({ ...base, kind:'weight', w:g.w, reps:g.reps, rank:key - 2 });
    else if (g.change && g.dir !== 'down' && sum(g.reps) > sum(r)) { const k = g.reps.findIndex((v, j) => v > (r[j] || 0)); C.push({ ...base, kind:'reps', w, reps:g.reps, set:k, best:g.reps[k], was:r[k], rank:key }); }
    else if (g.dir === 'hold' && H[1] && sum(r) < sum(reps(H[1].e).slice(0, i.sets)) && D.profile.target) C.push({ ...base, kind:'match', w, reps:reps(H[1].e).slice(0, i.sets), rank:key + 3 });
  });
  C.sort((a, b) => a.rank - b.rank || a.order - b.order);
  /* Do not repeat last week's choice when another good one exists */
  const last = D.sessions.filter(s => s.rid === rt.id && s.goal && s.id !== o.skip).pop(), pick = C.find(c => !(last && last.goal.ex === c.ex && C.length > 1 && c.rank > -1)) || C[0]; if (pick) { delete pick.rank; delete pick.order; return pick; }
  const c = rt.items.find(i => exOf(D, i.ex).mode === 'cardio' && !i.opt && i.ex !== 'mobility'), known = rt.items.some(i => historyOf(D, i.ex).length);
  if (c && known) return { ex:c.ex, kind:'cardio', min:c.lo }; return known ? null : { kind:'start' };
};
const goalText = (D, g) => { if (!g) return null; if (g.kind === 'start') return { a:'Log every set', b:'It becomes the mark to beat' }; const x = exOf(D, g.ex), n = x.name, u = g.style === 'hold' ? ' s' : '', kg = g.w != null && usesKg(g.style) ? num(g.w) + ' kg × ' : '';
  if (g.kind === 'cardio') return { a:n, b:`${g.min} minutes` }; if (g.kind === 'weight') return { a:n, b:`${num(g.w)} kg × ${g.reps[0]}`, c:`Last ${num(g.prevW)} kg × ${g.prev.join(', ')}` };
  if (g.kind === 'match') return { a:n, b:`Match ${kg}${g.reps.join(', ')}${u}`, c:'Holding strength while losing weight counts' };
  return { a:n, b:`${kg}${g.best}${u}${g.n > 1 ? ` on set ${g.set + 1}` : ''}`, c:`That set was ${g.was}${u} last time` }; };
const goalMet = (D, s, g) => { if (!g || g.kind === 'start') return false; const e = s.ex.find(q => q.ex === g.ex && !q.skipped); if (!e) return false; if (g.kind === 'cardio') return !!(e.cardio && e.cardio.ok && e.cardio.min >= g.min); if (e.effort === 'form' || styleOf(D, e) !== g.style) return false; const W = work(e);
  if (g.kind === 'weight') return W.some(q => (g.style === 'assist' ? +q.w <= g.w : +q.w >= g.w) && q.r >= g.reps[0]); const ok = q => g.w == null || (g.style === 'assist' ? +q.w <= g.w : +q.w >= g.w); if (g.kind === 'reps') return !!W[g.set] && ok(W[g.set]) && W[g.set].r >= g.best; return W.length >= g.n && W.slice(0, g.n).every(ok) && sum(W.slice(0, g.n).map(q => q.r)) >= sum(g.reps); };

/* ---------- short on time ---------- */
const shortVersion = (D, rt, goal) => {
  if (rt.lad) return { ...rt, lad:{ ...rt.lad, n:Math.min(3, rt.lad.n) } };
  const L = rt.items.filter(i => exOf(D, i.ex).mode !== 'cardio' && !i.opt), pick = []; const add = i => { if (i && pick.length < 3 && !pick.includes(i)) pick.push(i); };
  if (goal && goal.ex) add(L.find(i => i.ex === goal.ex)); const grp = i => exOf(D, i.ex).grp, big = i => ['compound', 'cali'].includes(exOf(D, i.ex).kind);
  L.filter(big).forEach(i => { if (!pick.some(p => grp(p) === grp(i))) add(i); }); L.filter(big).forEach(add); L.forEach(add);
  const items = rt.items.filter(i => pick.includes(i)).map(i => { const c = { ...i, sets:2, rest:Math.min(90, i.rest) }; delete c.ss; return c; }), c = rt.items.find(i => exOf(D, i.ex).mode === 'cardio' && i.ex !== 'mobility'); if (c) items.push({ ...c, lo:10, hi:10, opt:1 });
  return { id:rt.id, name:rt.name, folder:rt.folder, items };
};

/* ---------- milestones ---------- */
/* type: reps (in one go) | weight (kg for a number of reps) | time (seconds) | body (kg) */
const msNow = (D, m) => {
  const clean = h => h.e.effort !== 'form';
  if (m.type === 'body') { const W = D.weights.filter(w => !w.prov).sort((a, b) => a.date < b.date ? -1 : 1); return W.length ? { v:W[W.length - 1].kg, date:W[W.length - 1].date } : null; }
  let best = null; const put = (v, date) => { if (v != null && (!best || v > best.v)) best = { v, date }; };
  if (m.type === 'reps' || m.type === 'time') { D.tests.filter(t => t.ex === m.ex).forEach(t => put(t.r, t.date)); historyOf(D, m.ex, { lad:1, style:m.type === 'time' ? 'hold' : 'body' }).filter(clean).reverse().forEach(h => work(h.e).forEach(s => put(s.r, h.date))); }
  else historyOf(D, m.ex, { lad:1, style:'load' }).filter(clean).reverse().forEach(h => work(h.e).filter(s => s.r >= (m.reps || 1)).forEach(s => put(+s.w, h.date)));
  return best;
};
const msHit = (m, n) => !!n && (m.to < m.from ? n.v <= m.to : n.v >= m.to);
const msPct = (m, n) => { const v = n ? n.v : m.from; if (m.to === m.from) return msHit(m, n) ? 1 : 0; return Math.max(0, Math.min(1, (v - m.from) / (m.to - m.from))); };
const msNext = (D, m) => { const st = m.type === 'body' ? null : m.type === 'weight' ? m.to + (exOf(D, m.ex).conv === 'hand' ? 2.5 : 10) : m.type === 'time' ? m.to + 15 : m.to + (m.to < 5 ? 2 : 5); return st; };
/* Marks newly reached milestones and returns them */
const msCheck = (D, today) => { const out = []; for (const m of D.milestones) { if (m.done) continue; const n = msNow(D, m); if (msHit(m, n) && m.from !== n.v) { m.done = { date:n.date || today, v:n.v }; m.u = Date.now(); out.push(m); } } return out; };
/* First set of milestones, built from the person's own starting points */
const msSeed = D => { const o = [], b = id => { const q = baselineOf(D, id); return q && q.w; }, t = id => { const q = D.tests.filter(z => z.ex === id)[0]; return q && q.r; }, add = (id, m) => { if (m.from != null && m.from !== m.to) o.push({ id:'ms-' + id, u:1, ...m }); };
  add('pullup', { ex:'pullup', type:'reps', from:t('pullup'), to:10 }); add('dip', { ex:'dip', type:'reps', from:t('dip'), to:15 }); add('bench', { ex:'bench', type:'weight', reps:5, from:b('bench'), to:80 }); add('incline', { ex:'incline-db', type:'weight', reps:5, from:b('incline-db'), to:25 }); add('shoulder', { ex:'db-shoulder', type:'weight', reps:5, from:b('db-shoulder'), to:22.5 });
  const w = D.weights.slice().sort((x, y) => x.date < y.date ? -1 : 1)[0]; if (D.profile.target && w) add('body', { type:'body', from:w.kg, prov:w.prov ? 1 : 0, to:D.profile.target }); if (t('pullup')) add('muscleup', { ex:'muscleup', type:'reps', from:0, to:1, tech:'Clean, no kick or swing' }); return o; };

/* ---------- the week in review ---------- */
const avgW = (D, a, b) => { const l = D.weights.filter(w => !w.prov && w.date >= a && w.date <= b); return l.length >= 2 ? sum(l.map(w => w.kg)) / l.length : null; };
const bestReps = (D, id, a, b) => { const r = D.sessions.filter(s => s.date >= a && s.date <= b).flatMap(s => s.ex).filter(e => e.ex === id && styleOf(D, e) === 'body').flatMap(reps); return r.length ? Math.max(...r) : null; };
const buildReport = (D, mon) => {
  const end = addDays(mon, 6), pm = addDays(mon, -7), pe = addDays(mon, -1), R = ringsFor(D, mon), S = between(D.sessions, mon, end), tr = R[0].days, up = new Set(), pr = [];
  S.forEach(s => { gainsIn(D, s).forEach(g => up.add(g.ex)); recordsIn(D, s).forEach(q => { const k = pr.findIndex(z => z.ex === q.ex); if (k >= 0) pr[k] = q; else pr.push(q); }); });
  const best = ['pullup', 'dip'].map(id => { const n = bestReps(D, id, mon, end), p = bestReps(D, id, pm, pe); return n != null && p != null && n > p ? { ex:id, by:n - p } : null; }).filter(Boolean);
  const wa = avgW(D, mon, end), wp = avgW(D, pm, pe), miss = missed(D, mon, addDays(end, 1)), goals = S.filter(s => s.goal && s.goal.kind !== 'start'), lost = goals.filter(s => !goalMet(D, s, s.goal)).map(s => s.goal.ex).filter(Boolean);
  const r = { id:'rep-' + mon, u:0, mon, train:tr.length, goal:R[0].goal, short:tr.filter(t => t.how === 'short').length, reported:tr.filter(t => t.how === 'reported').length, planned:sum([0, 1, 2, 3, 4, 5, 6].map(i => +primary(D, planFor(D, addDays(mon, i)), addDays(mon, i)))), move:R[1].v, moveT:R[1].t, prac:R[2].v, pracT:R[2].t, up:[...up], best, pr:pr.map(q => ({ ex:q.ex, w:q.w, r:q.r, type:q.type })), wavg:wa == null ? null : +wa.toFixed(1), wdiff:wa != null && wp != null ? +(wa - wp).toFixed(1) : null, miss:miss.length, goals:goals.length, hit:goals.length - lost.length, lost:[...new Set(lost)] };
  const F = []; const nx = D.week[1] && D.routines.find(q => q.id === D.week[1]);
  if (r.goal && r.train < r.goal) F.push(r.miss ? `Protect your ${r.goal} sessions. If a day fails, move it the same week.` : `Finish the week at ${r.goal} sessions.`);
  const stuck = S.flatMap(s => s.ex).filter(e => !e.cardio && work(e).length).map(e => ({ e, g:suggest(D, { ex:e.ex, sets:e.plan || 2, lo:e.lo, hi:e.hi, load:e.load, machine:e.machine }, { today:addDays(end, 1) }) })).filter(q => q.g), w1 = stuck.find(q => q.g.dir === 'down'), up1 = stuck.filter(q => q.g.dir === 'up' && q.g.from != null).pop();
  if (up1) F.push(`Take ${exOf(D, up1.e.ex).name.toLowerCase()} to ${num(up1.g.w)} kg.`); else if (w1) F.push(`Reset ${exOf(D, w1.e.ex).name.toLowerCase()} at ${num(w1.g.w || 0)} kg and rebuild.`);
  if (r.move < r.moveT * .75 && F.length < 2) F.push(`Add ${Math.min(30, r.moveT - r.move)} minutes of easy cardio.`); if (r.prac < r.pracT && F.length < 2) F.push('Fit in one more calisthenics practice, even inside a gym day.');
  const pl = stuck.find(q => q.e.ex === 'pullup' && q.g.dir === 'up'); if (pl && F.length < 2) F.push(`Pull-ups: aim for ${pl.g.reps.join(', ')}.`); if (!F.length) F.push(nx ? `Same again. Start with ${nx.name} on Monday.` : 'Same again next week.'); r.focus = F.slice(0, 2); return r;
};
const weekHas = (D, mon) => between(D.sessions, mon, addDays(mon, 6)).length || between(D.reported, mon, addDays(mon, 6)).length;
/* Saves finished weeks once; a corrected workout refreshes that week's report */
const saveReports = (D, today, hour, at = 19) => { const f = firstDay(D); if (!f) return []; const made = []; for (let m = mondayOf(f); m <= today; m = addDays(m, 7)) { const end = addDays(m, 6); if (!(end < today || (end === today && hour >= at)) || !weekHas(D, m)) continue; const old = D.reports.find(r => r.mon === m), dirty = old && between(D.sessions, m, end).some(s => (s.u || 0) > old.u); if (old && !dirty) continue; const r = buildReport(D, m); r.u = Date.now(); if (old) D.reports[D.reports.indexOf(old)] = r; else { D.reports.push(r); made.push(r); } } return made; };

/* ---------- lines: one at a time, always from data ---------- */
/* [id, gentle, balanced, direct] ; {x} is filled from facts. A line appears only when its facts exist. */
const LINES = {
  before: [
    ['last1', '{left} session to go this week.', 'One session away from closing your week.', 'One session closes the week. Go get it.', f => f.left === 1],
    ['ready', 'You can try the next weight today.', 'You have earned the next weight.', 'You earned {w} kg. Use it.', f => f.goal && f.goal.kind === 'weight'],
    ['pull', 'A little more on pull-ups today.', 'Every clean pull-up counts toward the muscle-up.', 'Your first muscle-up starts with today\'s pull-ups.', f => f.pull && f.mu],
    ['bench', 'Last time you benched {bw} kg for {br}.', '{bw} kg for {br} on the bench last time. Aim for one more.', '{bw} kg on the bench last time. Earn another rep.', f => f.bw && f.br],
    ['back', 'Good to have you back.', 'It has been {gap} days. Start steady.', '{gap} days off. Ease in, then get back to it.', f => f.gap >= 5],
    ['first', 'A new week, one session at a time.', 'First session of the week.', 'New week. Set the tone.', f => f.n === 0 && f.dow === 1],
    ['half', '{n} done, {left} to go.', '{n} down, {left} to go this week.', '{n} done. {left} left. Keep moving.', f => f.n > 0 && f.left > 1],
    ['streak', '{st} full weeks in a row.', '{st} full weeks in a row. Add to it.', '{st} weeks straight. Do not hand it back.', f => f.st >= 2],
  ],
  during: [
    ['tie', 'One more rep matches your best.', 'One more clean rep matches your best.', 'One more clean rep matches your best.', f => f.toBest === 1],
    ['beat', 'This set can be your best yet.', 'Match last time, then add one.', 'Match it. Then add one.', f => f.toBest === 0],
  ],
  after: [
    ['goal', 'Target reached.', 'Target reached. Well earned.', 'Target hit.', f => f.met],
    ['week', '{n} sessions this week. Week complete.', '{n} sessions. Week complete.', '{n} sessions. Week closed.', f => f.closed],
    ['pr', 'Your best {pr} so far.', 'Your best {pr} yet.', 'Strongest {pr} yet.', f => f.pr],
    ['up', '{up} better than last time.', 'Stronger than last {day} on {up}.', 'Stronger than last {day}.', f => f.upN && f.day],
    ['short', 'Short session, still counts.', 'Short, and it still counts.', 'You showed up. That counts.', f => f.short],
    ['firstlog', 'Your first logged workout.', 'First workout logged. Next time has a mark to beat.', 'First one logged. Now there is something to beat.', f => f.total === 1],
    ['done', '{sets} sets logged.', '{sets} sets done. Rest well.', '{sets} sets. Eat, sleep, repeat.', f => f.sets],
  ],
  progress: [
    ['pullpct', 'Pull-ups are up {pp}% since you started.', 'Your pull-ups have improved by {pp}%.', 'Pull-ups up {pp}%.', f => f.pp >= 10],
    ['streak', '{st} full weeks in a row.', '{st} full weeks in a row.', '{st} full weeks in a row.', f => f.st >= 2],
    ['roll', '{hit} of {plan} planned sessions in 30 days.', '{hit} of {plan} planned sessions in 30 days.', '{hit} of {plan} planned sessions in 30 days.', f => f.plan >= 4],
  ],
};
const fill = (t, f) => t.replace(/\{(\w+)\}/g, (_, k) => f[k] != null ? f[k] : '');
const toneIx = D => ({ gentle:1, balanced:2, direct:3 }[D.coach.tone] || 3);
/* Avoids lines used recently; keeps the same line for the rest of the day */
const lineFor = (D, ctx, f, day) => { const C = D.coach, said = C.said || (C.said = {}), had = said[ctx]; const ok = LINES[ctx].filter(l => l[4](f)); if (!ok.length) return null; const stay = had && had.day === day && ok.find(l => l[0] === had.id); const hist = (had && had.log) || [], pick = stay || (ctx === 'after' ? ok[0] : ok.slice().sort((a, b) => hist.lastIndexOf(a[0]) - hist.lastIndexOf(b[0]))[0]); if (!stay) said[ctx] = { day, id:pick[0], log:[...hist, pick[0]].slice(-8) }; return fill(pick[toneIx(D)], f); };
const factsBefore = (D, today, rt, goal) => { const mon = mondayOf(today), n = trainDays(D, mon, today).length, g = weekGoal(D, mon), b = rt && rt.items.some(i => i.ex === 'bench') && historyOf(D, 'bench')[0], l = [...D.sessions.map(s => s.date), ...D.reported.map(r => r.date)].sort().pop(), B = b && work(b.e); return { n, left:g - n, goal, w:goal && goal.w != null ? num(goal.w) : null, pull:rt && rt.items.some(i => i.ex === 'pullup'), mu:D.milestones.some(m => m.ex === 'muscleup' && !m.done), bw:B && B.length ? num(Math.max(...B.map(s => +s.w || 0))) : null, br:B && B.length ? Math.max(...B.map(s => s.r)) : null, gap:l ? daysBetween(l, today) : 0, dow:noon(today).getDay(), st:streaks(D, today).now }; };
const factsAfter = (D, s) => { const mon = mondayOf(s.date), tr = trainDays(D, mon, s.date), g = weekGoal(D, mon), m = summary(D, s), p = D.sessions.filter(q => q.rid && q.rid === s.rid && q.t0 < s.t0).pop(); return { met:goalMet(D, s, s.goal), n:tr.length, closed:strength(D, s) && g > 0 && tr.length === g, pr:m.pr[0] && exOf(D, m.pr[0].ex).name.toLowerCase(), upN:m.gains.length, up:m.gains[0] && exOf(D, m.gains[0].ex).name.toLowerCase(), day:p && daysBetween(p.date, s.date) === 7 ? noon(p.date).toLocaleDateString('en-GB', { weekday:'long' }) : null, short:s.short, total:D.sessions.length, sets:m.sets }; };
const factsProgress = (D, today) => { const T = D.tests.filter(t => t.ex === 'pullup'), a = T[0] && T[0].r, n = Math.max(0, ...T.map(t => t.r), ...historyOf(D, 'pullup', { lad:1, style:'body' }).flatMap(h => reps(h.e))), r = rolling(D, today); return { pp:a && n > a ? Math.round((n - a) / a * 100) : 0, st:streaks(D, today).now, hit:r.hit, plan:r.plan }; };

/* ---------- notification plan ---------- */
/* Local wall-clock time in a named zone to a real moment */
const zoneOffset = (ms, tz) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone:tz, hourCycle:'h23', year:'numeric', month:'numeric', day:'numeric', hour:'numeric', minute:'numeric', second:'numeric' }).formatToParts(ms).map(x => [x.type, x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000; };
const atZone = (date, hm, tz) => { const [y, m, d] = date.split('-').map(Number), [h, i] = hm.split(':').map(Number); if (!tz) return +new Date(y, m - 1, d, h, i); const g = Date.UTC(y, m - 1, d, h, i); let t = g - zoneOffset(g, tz); return g - zoneOffset(t, tz); };
const dayIn = (ms, tz) => tz ? new Intl.DateTimeFormat('en-CA', { timeZone:tz, year:'numeric', month:'2-digit', day:'2-digit' }).format(ms) : iso(new Date(ms));
const hourIn = (ms, tz) => { const p = new Intl.DateTimeFormat('en-GB', { timeZone:tz || undefined, hour:'2-digit', minute:'2-digit', hourCycle:'h23' }).format(ms); return +p.slice(0, 2) + p.slice(3, 5) / 60; };
const inQuiet = (hm, q) => q && q[0] !== q[1] && (q[0] < q[1] ? hm >= q[0] && hm < q[1] : hm >= q[0] || hm < q[1]);
/* Text sets: [private, gentle, balanced, direct]. Private lines carry no numbers, exercises or body data. */
const NOTES = {
  morning: [
    [f => f.bw && f.bench, 'Training day.', 'Bench day. Last time was {bw} kg.', '{bw} kg on the bench last time. Aim for another rep.', '{bw} kg on the bench last time. Let\'s earn another rep.'],
    [f => f.pull && f.mu, 'Training day.', '{r} today, starting with pull-ups.', 'Pull-ups first today. They build the muscle-up.', 'Your first muscle-up starts with today\'s pull-ups.'],
    [f => f.left === 1, 'One session left this week.', 'One session left this week.', 'One session closes the week.', 'One session closes your week. Up.'],
    [f => f.n === 0 && f.goal, 'A new training week.', 'A new week. {r} today.', 'You planned {goal} sessions this week. Start with {r}.', 'You committed to {goal} sessions this week. Let\'s get one.'],
    [() => true, 'Training day.', 'Good morning, {name}. {r} today.', 'Morning, {name}. {r} day.', 'Get up, {name}. {r} day.'],
    [() => true, 'Your session is ready.', '{r} is ready when you are.', '{r} is planned and ready.', '{r}. Shoes on.'],
  ],
  missed: [
    [() => true, 'Still training today?', 'Still training today? A short one counts.', 'Still training today? Even 30 minutes counts.', 'Still training today? 30 minutes counts.'],
    [() => true, 'Plans changed?', 'Plans changed? You can move today\'s session.', 'Plans changed? Move today\'s session.', 'Plans changed? Move it. Do not drop it.'],
  ],
  midday: [
    [f => f.k > 1, 'Not trained yet today.', '{r} is still open today.', '{r} is not done. Pick a time.', '{r} is not done. {k} days in a row are on the line. Pick a time.'],
    [() => true, 'Not trained yet today.', '{r} is still open today.', '{r} is not done. Pick a time for it.', 'Half the day is gone. {r} is not done. Pick a time.'],
  ],
  last: [
    [() => true, 'Last call for today.', 'There is still time for a short {r}.', 'Last call. The short version still counts.', 'Last call. Short version, no excuses. Go.'],
    [f => f.k > 1, 'Last call for today.', 'There is still time for a short {r}.', 'Last call. {k} days in a row end tonight.', 'Your {k} days in a row end tonight. Unless you go now.'],
  ],
  vow: [[() => true, 'It is time.', 'It is {t}. You planned {r} now.', 'It is {t}. Time for {r}.', 'It is {t}. You gave your word. {r}, now.']],
  vowlate: [[() => true, 'Still waiting for you.', 'Did {r} get started?', 'You said {t}. Not started yet.', 'You said {t}. Still not started. Move.']],
  after: [[() => true, 'Yesterday was missed. Today counts.', 'Yesterday was missed. {r} today.', 'You missed yesterday. {r} today.', 'You missed yesterday. {r} today is not optional. Up.']],
  answer: [[() => true, 'Yesterday did not happen.', 'Yesterday\'s session was missed. Want to make it up?', 'You missed yesterday. Pick a day to make it up.', 'You missed yesterday. Open Forge and answer for it.']],
  evening: [
    [() => true, 'Training tomorrow.', 'Tomorrow is {r}. Rest well.', '{r} tomorrow. Prepare your gym clothes.', '{r} tomorrow. Clothes out tonight.'],
    [() => true, 'Training tomorrow.', 'A good night helps tomorrow\'s session.', 'Tomorrow starts tonight. Get some sleep.', 'Tomorrow starts tonight. Go to bed.'],
  ],
  lapse: [
    [f => f.left === 1, 'One session left this week.', 'One session would complete your week.', 'One session away from completing your week.', 'One session away from a full week.'],
    [() => true, 'It has been a few days.', 'It has been a few days. Whenever you are ready.', 'It\'s been a few days. Let\'s get back to it.', 'A few days off. Next session, you\'re in.'],
  ],
  wins: [
    [f => f.closed, 'Week complete.', '{goal} sessions. Your week is complete.', '{goal} sessions. Week completed.', '{goal} sessions. Week closed.'],
    [f => f.pr, 'A new best today.', 'Your best {pr} so far.', 'Your best {pr} yet.', 'Your strongest {pr} yet.'],
    [f => f.met, 'Target reached today.', 'You reached today\'s target.', 'Today\'s target: reached.', 'Target hit. Recover well.'],
  ],
  report: [[() => true, 'Your week is ready.', 'Your week in Forge is ready.', 'Your week in Forge is ready.', 'Your week in Forge. Read it.']],
};
/* Messages for the next days, at most `max` a day, outside quiet hours, never on rest days. */
const PRIORITY = ['vow', 'vowlate', 'answer', 'after', 'morning', 'missed', 'last', 'midday', 'report', 'wins', 'lapse', 'evening'];
const notePlan = (D, now, days = 10) => {
  const N = D.coach.notify, tz = D.profile.tz, today = dayIn(now, tz), out = [], tone = D.coach.tone, name = (D.profile.name || '').split(' ')[0] || 'you', used = {};
  const text = (kind, f, seed) => { const ok = NOTES[kind].filter(l => l[0](f)); used[kind] = (used[kind] == null ? seed : used[kind] + 1); const l = ok[used[kind] % ok.length]; return fill(N.private ? l[1] : l[{ gentle:2, balanced:3, direct:4 }[tone] || 4], f); };
  const trainedOn = new Set([...D.sessions.filter(s => strength(D, s)).map(s => s.date), ...D.reported.map(r => r.date)]), last = [...trainedOn].sort().pop();
  for (let i = 0; i < days; i++) {
    const d = addDays(today, i); if (inBreak(D, d)) continue; const id = planFor(D, d), r = D.routines.find(q => q.id === id), day = primary(D, id, d), mon = mondayOf(d), n = trainDays(D, mon, d).length, ahead = i ? [...Array(i).keys()].filter(k => { const q = addDays(today, k); return q >= mon && primary(D, planFor(D, q), q) && !trainedOn.has(q); }).length : 0, goal = weekGoal(D, mon);
    const bh = r && r.items.some(q => q.ex === 'bench') && historyOf(D, 'bench')[0], bl = bh ? num(Math.max(...work(bh.e).map(s => +s.w || 0))) : r && r.items.some(q => q.ex === 'bench') && baselineOf(D, 'bench') && num(baselineOf(D, 'bench').w || 0), f = { name, r:r && r.name, goal, n:n + ahead, left:goal - n - ahead, bench:!!bl, bw:bl || null, pull:r && r.items.some(q => q.ex === 'pullup'), mu:D.milestones.some(m => m.ex === 'muscleup' && !m.done) }, seed = Math.abs(daysBetween('2026-01-01', d));
    const L = [], done = trainedOn.has(d) || (D.active && !D.active.edit && D.active.date === d); if (day && !done) { L.push(['morning', '#today']); L.push(['missed', '#late']); }
    /* Not done: it keeps asking. A promised time takes the place of the general reminders before it */
    const vow = (D.vows || {})[d], skip = ((D.answers || {})[d] || {}).a === 'skip'; if (day && !done && !skip) { const k = i === 0 ? streak(D, d).now : 0, g = { ...f, k, t:vow }; if (vow) { L.push(['vow', '#late', g], ['vowlate', '#late', g]); } if (!vow || vow < N.times.midday) L.push(['midday', '#late', g]); if (!vow || vow < N.times.last) L.push(['last', '#late', g]); } if (skip) for (let q = L.length; q--;) if (['morning', 'missed'].includes(L[q][0])) L.splice(q, 1);
    /* The morning after. Planned today in advance, and taken back the moment today is done */
    const y = addDays(d, -1); if (i < 2 && !(D.answers || {})[y] && primary(D, planFor(D, y), y) && !inBreak(D, y) && !trainedOn.has(y) && firstDay(D) && y >= firstDay(D)) { const k = L.findIndex(q => q[0] === 'morning'); if (k >= 0) L[k] = ['after', '#today']; else L.push(['answer', '#answer']); }
    const td = addDays(d, 1), tr = D.routines.find(q => q.id === planFor(D, td)); if (primary(D, planFor(D, td), td) && !inBreak(D, td) && !trainedOn.has(td)) L.push(['evening', '#today', { ...f, r:tr.name }]);
    /* After missed days, one nudge on the next training day in place of the usual one */
    if (day && !done && i === 0 && last && missed(D, last, d).filter(q => q > last).length >= 2) { const k = L.findIndex(q => q[0] === 'morning'); L[k] = ['lapse', '#today']; }
    if (i === 0) { const s = D.sessions.filter(q => q.date === d && !q.solo).pop(), a = s && factsAfter(D, s); if (a && (a.closed || a.pr || a.met)) L.push(['wins', '#today', { ...f, ...a, goal }]); }
    if (noon(d).getDay() === 0 && D.coach.show.report) L.push(['report', '#report']);
    const hm = (t, m) => { const [a, b] = t.split(':').map(Number), x = Math.min(1439, a * 60 + b + m); return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; }, T = { ...N.times, lapse:N.times.morning, after:N.times.morning, vow:vow || '00:00', vowlate:hm(vow || '00:00', 20) }, S = L.filter(q => (N.cats[q[0] === 'after' ? 'morning' : q[0]] || q[0].startsWith('vow')) && (q[0] === 'report' || !inQuiet(T[q[0]], N.quiet))).sort((a, b) => PRIORITY.indexOf(a[0]) - PRIORITY.indexOf(b[0])).slice(0, N.max);
    for (const [kind, url, g] of S) { const at = atZone(d, T[kind], tz); if (at <= now) continue; out.push({ id:kind + '-' + d, kind, date:d, at, title:'Forge', body:text(kind, g || f, seed), url, ttl:{ morning:3600, missed:7200, lapse:7200, evening:5400, report:43200, wins:21600, midday:7200, last:7200, vow:1800, vowlate:3600, after:3600, answer:21600 }[kind] }); }
  }
  return out.sort((a, b) => a.at - b.at);
};
const coachDefaults = () => ({ on:true, tone:'direct', rings:{ train:4, move:110, practice:3 }, style:'blocks', show:{ streak:true, rings:true, target:true, lines:true, report:true, milestones:true, short:true }, said:{}, notify:{ on:false, url:'', cats:{ morning:true, missed:true, evening:true, lapse:true, wins:true, report:true, midday:true, last:true, answer:true }, times:{ midday:'12:30', last:'17:30', answer:'07:00', morning:'05:35', missed:'06:45', evening:'21:30', report:'19:00', wins:'18:00' }, quiet:['22:00', '05:30'], max:5, private:true } });
if (typeof module !== 'undefined') Object.assign(module.exports, { streak, wall, wallSize, wallCheck, activeWall, primary, homeMain, ringsFor, weekState, streaks, rolling, missed, unanswered, makeupDay, allOut, targetFor, goalText, goalMet, shortVersion, msNow, msHit, msPct, msNext, msCheck, msSeed, buildReport, saveReports, lineFor, factsBefore, factsAfter, factsProgress, notePlan, atZone, dayIn, mondayOf, coachDefaults, planFor, inQuiet });
