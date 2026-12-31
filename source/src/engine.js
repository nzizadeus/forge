/* Training rules. Pure functions: no screen, no storage, no network, no AI service. */
const DAY = 864e5;
const pad = n => String(n).padStart(2, '0');
const iso = d => { d = d instanceof Date ? d : new Date(d); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const noon = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (s, n) => { const d = noon(s); d.setDate(d.getDate() + n); return iso(d); };
const daysBetween = (a, b) => Math.round((noon(b) - noon(a)) / DAY);
const num = n => String(+(+n).toFixed(2));
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const clone = o => JSON.parse(JSON.stringify(o));

const exOf = (D, id) => EX[id] || (D.custom || []).find(c => c.id === id) || { id, name:id, mode:'load', conv:'stack', kind:'iso', grp:'', eq:'', lo:8, hi:12 };
const prefOf = (D, id) => (D.prefs && D.prefs[id]) || {};
/* load style for one logged exercise: load | body | added | assist | hold */
const styleOf = (D, e) => { const m = exOf(D, e.ex).mode; return m === 'body' ? (e.load || 'body') : m; };
const usesKg = s => s === 'load' || s === 'added' || s === 'assist';
const work = e => e.sets.filter(s => s.kind === 'work' && s.ok);
const reps = e => work(e).map(s => s.r);
const sum = a => a.reduce((x, y) => x + y, 0);

/* Earlier finished entries of the same exercise, same load style, same machine. Newest first. */
const historyOf = (D, id, o = {}) => {
  const out = [];
  for (const s of D.sessions) {
    if (s.id === o.skip) continue;
    for (const e of s.ex) if (e.ex === id && !e.skipped) {
      if (e.lad && !o.lad) continue; /* ladder sets drop on purpose, so they never steer a normal workout */
      if (o.style && styleOf(D, e) !== o.style) continue;
      if (o.machine != null && (e.machine || '') !== o.machine) continue;
      if (e.cardio ? !e.cardio.ok : !work(e).length) continue;
      out.push({ date:s.date, t:s.t0 || +noon(s.date), sid:s.id, e });
    }
  }
  return out.sort((a, b) => b.t - a.t);
};
const baselineOf = (D, id) => (D.baselines || []).filter(b => b.ex === id).slice(-1)[0] || null;

/* ---------- available weights ---------- */
const placeOf = (D, id) => D.places.find(p => p.id === id) || D.places[0];
const stepOf = (D, id, place) => {
  const x = exOf(D, id), p = placeOf(D, place), pr = prefOf(D, id);
  if (pr.step) return { step:pr.step, sure:true };
  if (x.eq === 'dumbbells') return { list:(p.db || []).slice().sort((a, b) => a - b), step:2.5, sure:!!(p.db || []).length };
  const k = x.eq === 'barbell' ? 'barbell' : x.eq === 'cable' || x.eq === 'lat pulldown' ? 'cable' : 'machine';
  return { step:p.step[k], sure:!!p.sure[k], key:k };
};
const nextWeight = (D, id, w, place) => { const s = stepOf(D, id, place); if (s.list && s.list.length) { const n = s.list.find(x => x > w + 1e-6); return n == null ? null : n; } return +(w + s.step).toFixed(2); };
const roundDown = (D, id, w, place) => { const s = stepOf(D, id, place); if (s.list && s.list.length) { const l = s.list.filter(x => x <= w + 1e-6); return l.length ? l[l.length - 1] : s.list[0]; } return Math.max(0, +(Math.floor(w / s.step + 1e-6) * s.step).toFixed(2)); };

/* One more rep, in the most useful place: lift the weakest set if it lags by two, else the first set with room. */
const bump = (r, hi, by = 1) => {
  const a = r.slice(), min = Math.min(...a), max = Math.max(...a);
  if (max - min >= 2 * by) { a[a.lastIndexOf(min)] = min + by; return a; }
  const i = a.findIndex(x => x < hi); if (i < 0) return a;
  a[i] = Math.min(hi, a[i] + by); return a;
};
const JUMP = .20;      // largest single increase, as a share of the current weight
const BREAK = 14;      // days off after which the first session back is lighter

/* What to try next for one exercise.
   it: {ex, sets, lo, hi, load, machine}. Returns
   {dir: up | hold | down | new, text, why, w, reps, change} ; change = there is something to accept. */
const suggest = (D, it, o = {}) => {
  const x = exOf(D, it.ex), pr = prefOf(D, it.ex), place = o.place || 'gym', today = o.today || iso(new Date());
  if (x.mode === 'cardio') return null;
  const style = styleOf(D, it), kg = usesKg(style), hold = style === 'hold', u = hold ? ' s' : '';
  const lo = it.lo, hi = Math.max(it.lo, it.hi), n = Math.max(1, it.sets);
  const list = a => a.join(', ') + u;
  const H = historyOf(D, it.ex, { style, machine: it.machine || pr.machine || '', skip:o.skip });
  if (pr.rule === 'off') return H.length ? { dir:'hold', text:'Suggestions off', why:'You turned suggestions off for this exercise.', change:false } : null;
  if (!H.length) {
    const b = style !== 'added' && style !== 'assist' && !(it.machine || pr.machine) && baselineOf(D, it.ex);
    if (kg && b && b.w != null) return { dir:'new', w:b.w, reps:Array(n).fill(lo), change:false, text:`Start at ${num(b.w)} kg, log ${n === 1 ? 'the set' : 'every set'}`, why:`You reported ${num(b.w)} kg for ${b.r}. That is a starting reference, not a logged workout, so nothing goes up until ${n} full set${n > 1 ? 's are' : ' is'} logged here.` };
    return { dir:'new', change:false, reps:Array(n).fill(lo), text: kg ? 'Choose a starting weight' : `Start with ${lo === hi ? lo : lo + ' to ' + hi}${hold ? ' s' : ' reps'}`, why: kg ? `No weight is confirmed yet. Pick one you can lift for ${lo} to ${hi} clean reps with 1 or 2 left.` : 'Nothing logged yet. Start inside the range and keep every rep clean.' };
  }
  const L = H[0].e, W = work(L), away = daysBetween(H[0].date, today), first = W.slice(0, n), r = first.map(s => s.r), ws = first.map(s => +s.w || 0), w = Math.max(...ws), same = ws.every(v => v === ws[0]);
  const base = { w: kg ? w : undefined, reps:r.concat(Array(Math.max(0, n - r.length)).fill(lo)).slice(0, n), change:false };
  const effort = L.effort;
  if (away > BREAK) {
    const cut = away > 28 ? .8 : .9, lw = kg && style !== 'assist' ? roundDown(D, it.ex, w * cut, place) : w;
    const rr = kg ? Array(n).fill(lo) : r.map(v => Math.max(1, Math.round(v * cut)));
    const lower = kg && style !== 'assist' && lw < w && lw > 0;
    return { dir:'down', w:kg ? (lower ? lw : w) : undefined, reps:rr, change:true, text: lower ? `Ease back in at ${num(lw)} kg` : `Ease back in: ${list(rr)}`, why:`It has been ${away} days. Start lighter for one session, then carry on from where you were.` };
  }
  if (W.length < n) return { ...base, dir:'hold', text:`Complete ${n} sets first`, why:`Last time ${W.length} of ${n} working sets ${W.length === 1 ? 'was' : 'were'} logged. Nothing goes up from an incomplete exercise.` };
  if (kg && !same) return { ...base, dir:'hold', ws, text:'Use one weight for all sets', why:'Last time the sets used different weights. Repeat them at one weight so the next step is clear.' };
  const lowBad = v => Math.min(...work(v).slice(0, n).map(s => s.r)) < lo, sameW = v => !kg || Math.max(...work(v).map(s => +s.w || 0)) === w;
  if (effort === 'form') return { ...base, dir:'hold', text: kg ? `Stay at ${num(w)} kg, clean reps` : 'Repeat with clean reps', why:'You marked that form slipped. Repeat the same target cleanly before adding anything.' };
  if (lowBad(L)) {
    const run = H.slice(0, 3);
    if (run.length === 3 && run.every(h => work(h.e).length >= n && lowBad(h.e) && sameW(h.e)) && sum(reps(run[0].e).slice(0, n)) <= sum(reps(run[2].e).slice(0, n))) {
      if (style === 'load' || style === 'added') { let lw = roundDown(D, it.ex, w * .92, place); if (lw >= w) lw = roundDown(D, it.ex, w - .01, place); if (lw > 0 && lw < w) return { dir:'down', w:lw, reps:Array(n).fill(lo), change:true, text:`Reassess: try ${num(lw)} kg`, why:`Three sessions in a row fell under ${lo} reps at ${num(w)} kg without improving. A lighter weight for full sets usually moves this again. Sleep, food and rest days matter here too.` }; }
      return { ...base, dir:'hold', text:'Reassess this one', why:`Three sessions in a row fell under ${lo}${u || ' reps'} without improving. Rest longer, use an easier variation, or lower the range.` };
    }
  }
  const top = r.every(v => v >= hi);
  if (!top) {
    if (effort === 'max') return { ...base, dir:'hold', text: kg ? `Repeat ${num(w)} kg × ${list(r)}` : `Repeat ${list(r)}`, why:'Last time left nothing in reserve. Match it with a rep to spare before asking for more.' };
    const t = bump(r, hi, hold ? 5 : 1), far = hi - Math.max(...r);
    return { ...base, reps:t, dir:kg ? 'hold' : 'up', change:true, text: kg && far >= 3 ? `Build toward ${hi} reps` : `Aim for ${list(t)}`, why:`${kg ? `Keep ${num(w)} kg. ` : ''}Next target is ${list(t)}, up from ${list(r)}. ${kg ? `The weight goes up once ${n === 2 ? "both" : "all " + n} sets reach ${hi}.` : 'One small step at a time, with every rep clean.'}` };
  }
  if (effort === 'max') return { ...base, dir:'hold', text: kg ? `Repeat ${num(w)} kg × ${list(r)}` : `Repeat ${list(r)}`, why:`You reached the top of the range but with nothing left. Repeat it with 1 or 2 reps in reserve${kg ? ', then go up' : ''}.` };
  const ask = effort ? '' : ' You did not record how hard it was, so take this only if form was clean with 1 or 2 reps left.';
  if (style === 'body' || hold) {
    const cap = CEIL[it.ex] || (hold ? 60 : 20);
    if (Math.min(...r) >= cap) return { ...base, dir:'hold', text: hold ? 'Ready for a harder variation' : 'Consider added weight', why:`All sets are at ${cap}${u || ' reps'} or more. Adding a little weight or moving to a harder variation is now worth considering. Your choice.` };
    const a = r.slice(), max = Math.max(...a), i = a.findIndex(v => v < max); a[i < 0 ? 0 : i] += hold ? 5 : 1;
    return { reps:a, dir:'up', change:true, text:`Aim for ${list(a)}`, why:`All sets reached ${hi}${u || ' reps'}. Add ${hold ? '5 seconds' : 'one rep'} before thinking about extra weight.${ask}` };
  }
  if (style === 'assist') { const s = stepOf(D, it.ex, place).step, lw = Math.max(0, +(w - s).toFixed(2)); return { w:lw, reps:Array(n).fill(lo), dir:'up', change:true, text: lw ? `Try ${num(lw)} kg less help: −${num(lw)} kg`.replace(`${num(lw)} kg less help: `, '') : 'Try without help', why:`All sets reached ${hi} reps. Reduce the assistance by ${num(s)} kg and return to about ${lo} reps.${ask}` }; }
  if (pr.rule === 'reps') { const a = r.map(v => v + 1); return { ...base, reps:a, dir:'up', change:true, text:`Aim for ${list(a)}`, why:`This exercise is set to add reps only.${ask}` }; }
  const st = stepOf(D, it.ex, place), nw = nextWeight(D, it.ex, w, place), pct = nw == null ? 1 : (nw - w) / (w || nw);
  if (w > 0 && (nw == null || pct > (pr.jump || JUMP)) && Math.min(...r) < hi + 3) {
    const a = bump(r, hi + 3);
    return { ...base, reps:a, dir:'hold', change:true, text:`Build toward ${hi + 3} reps`, why: nw == null ? `No heavier weight is listed for this place, so add clean reps up to ${hi + 3}. You can add weights under Equipment.` : `The next weight is ${num(nw)} kg, a ${Math.round(pct * 100)}% jump. Build to ${hi + 3} clean reps first, or use a smaller step if your gym has one.` };
  }
  if (nw == null) return { ...base, dir:'hold', text:'Add a heavier weight', why:'You have outgrown the weights listed for this place. Add heavier ones under Equipment if they exist.' };
  return { w:nw, reps:Array(n).fill(lo), dir:'up', change:true, from:w, text:`Try ${num(nw)} kg`, why:`${n === 2 ? "Both" : n === 1 ? "Your set" : "All " + n} ${n === 1 ? "" : "sets "}reached ${hi} reps at ${num(w)} kg. Go up to ${num(nw)} kg and expect about ${lo} reps again.${ask}${st.sure ? '' : ` The ${num(st.step)} kg step is assumed. Correct it under Equipment if yours differs.`}` };
};

/* ---------- describing sets ---------- */
const CONV = { hand:'per hand', arm:'per arm', total:'total', stack:'setting', plates:'plates' };
const unitOf = (D, id) => CONV[exOf(D, id).conv] || '';
const mmss = s => Math.floor(s / 60) + ':' + pad(Math.floor(s % 60));
const lastText = (D, e) => {
  if (e.cardio) return cardioText(e.cardio);
  const s = styleOf(D, e), W = work(e); if (!W.length) return '';
  const r = W.map(q => q.r).join(', ') + (s === 'hold' ? ' s' : ''), ws = [...new Set(W.map(q => +q.w || 0))], sg = s === 'added' ? '+' : s === 'assist' ? '−' : '';
  if (!usesKg(s)) return r;
  return ws.length === 1 ? `${sg}${num(ws[0])} kg × ${r}` : W.map(q => `${sg}${num(q.w)} × ${q.r}`).join(', ');
};
const cardioText = c => ['min','dist','incline','speed','res','cad','rounds'].filter(k => c[k]).map(k => k === 'res' ? 'level ' + num(c[k]) : num(c[k]) + (METRIC[k][1] === '%' ? '%' : ' ' + METRIC[k][1])).join(', ');

/* ---------- records and improvements: logged sets only ---------- */
/* A first logged session is a starting point, never a record. A new best is a heavier weight than ever, or more reps or seconds in a bodyweight move. */
const recordsIn = (D, ses) => {
  const out = [];
  for (const e of ses.ex) {
    if (e.skipped || e.cardio) continue; const W = work(e); if (!W.length) continue;
    const style = styleOf(D, e), P = historyOf(D, e.ex, { lad:1, style, machine:e.machine || '', skip:ses.id }).filter(h => h.t < (ses.t0 || +noon(ses.date)));
    if (!P.length) continue; const old = P.flatMap(h => work(h.e));
    if (style === 'load' || style === 'added') {
      const b = baselineOf(D, e.ex), prev = Math.max(...old.map(s => +s.w || 0), style === 'load' && b && b.w || 0), now = Math.max(...W.map(s => +s.w || 0));
      if (now > prev) { const s = W.filter(q => +q.w === now).sort((a, c) => c.r - a.r)[0]; out.push({ ex:e.ex, type:'weight', w:now, r:s.r, by:+(now - prev).toFixed(2) }); continue; }
    }
    let best = null;
    for (const s of W) { const cmp = old.filter(q => style === 'assist' ? (+q.w || 0) <= (+s.w || 0) : (+q.w || 0) >= (+s.w || 0)); if (!cmp.length) continue; const m = Math.max(...cmp.map(q => q.r)); if (s.r > m && (!best || s.r - m > best.by)) best = { ex:e.ex, type:style === 'hold' ? 'hold' : 'reps', w:usesKg(style) ? +s.w || 0 : null, r:s.r, by:s.r - m }; }
    if (best && !usesKg(style)) out.push(best); /* with weights, extra reps are progress; only a heavier weight is a new best */
  }
  return out;
};
/* Compared with the previous session of the same exercise */
const gainsIn = (D, ses) => {
  const out = [];
  for (const e of ses.ex) {
    if (e.skipped || e.cardio || !work(e).length) continue;
    const style = styleOf(D, e), p = historyOf(D, e.ex, { lad:e.lad, style, machine:e.machine || '', skip:ses.id }).filter(h => !!h.e.lad === !!e.lad && h.t < (ses.t0 || +noon(ses.date)))[0]; if (!p) continue;
    const A = work(e), B = work(p.e), wa = Math.max(...A.map(s => +s.w || 0)), wb = Math.max(...B.map(s => +s.w || 0));
    if (usesKg(style) && wa !== wb) { const d = style === 'assist' ? wb - wa : wa - wb; if (d > 0) out.push({ ex:e.ex, text:style === 'assist' ? `${num(d)} kg less help` : `+${num(d)} kg` }); continue; }
    const k = Math.min(A.length, B.length), d = sum(A.slice(0, k).map(s => s.r)) - sum(B.slice(0, k).map(s => s.r));
    if (d > 0) out.push({ ex:e.ex, text:style === 'hold' ? `+${d} s` : `+${d} rep${d > 1 ? 's' : ''}` });
  }
  return out;
};
const sessionMinutes = s => s.min != null ? s.min : Math.max(1, Math.round(((s.t1 || Date.now()) - s.t0 - (s.paused || 0)) / 6e4));
const summary = (D, s) => {
  const done = s.ex.filter(e => !e.skipped && (e.cardio ? e.cardio.ok : work(e).length));
  return { min:sessionMinutes(s), ex:done.length, sets:sum(done.map(e => e.cardio ? 0 : work(e).length)), reps:sum(done.filter(e => !e.cardio && styleOf(D, e) !== 'hold').map(e => sum(reps(e)))), cardio:sum(done.filter(e => e.cardio).map(e => +e.cardio.min || 0)), pr:recordsIn(D, s), gains:gainsIn(D, s) };
};
/* Typical length: your own last three, or an estimate from sets and rest */
const estimate = (D, rt) => {
  const past = D.sessions.filter(s => s.rid === rt.id && !s.partial && !s.short && sessionMinutes(s) >= 10).sort((a, b) => b.t0 - a.t0).slice(0, 3).map(sessionMinutes).sort((a, b) => a - b);
  if (past.length >= 2) return { min:past[Math.floor(past.length / 2)], real:true };
  if (rt.lad) { const n = rt.lad.n; let t = 0; for (const i of rt.items) t += exOf(D, i.ex).mode === 'cardio' ? i.lo * 60 * (n - 1) : sum(ladder(i.hi, n).map(r => 20 + r * 4)); return { min:Math.max(1, Math.round((t + n * 20 + ladRest(rt.lad) * (n - 1)) / 60)), real:false }; }
  const all = rt.items.every(i => i.opt); let s = 0; for (const i of rt.items) { if (i.opt && !all) continue; s += exOf(D, i.ex).mode === 'cardio' ? i.lo * 60 + 60 : i.sets * (45 + i.rest) + 75; }
  return { min:Math.max(1, Math.round(s / 60)), real:false };
};

/* ---------- program and schedule ---------- */
const programDay = (p, today) => { const n = daysBetween(p.start, today) + 1; return { n, day:Math.min(p.days, Math.max(0, n)), left:Math.max(0, p.days - n), end:addDays(p.start, p.days - 1), state:n < 1 ? 'soon' : n > p.days ? 'over' : 'on' }; };
const checkpoints = p => (p.checks || []).map(n => ({ n, date:addDays(p.start, n - 1) }));
/* The weekly plan that applied on a given date, so changing the plan never rewrites the past */
const weekAt = (D, date) => { const L = (D.weekLog || []).filter(w => w.from <= date); return L.length ? L[L.length - 1].week : D.week; };
const planFor = (D, date) => Object.prototype.hasOwnProperty.call(D.moves, date) ? D.moves[date] : weekAt(D, date)[noon(date).getDay()];
const doneOn = (D, date) => D.sessions.filter(s => s.date === date);
/* Planned gym-style days so far against days trained. Reported days count as trained and are shown as reported. */
const consistency = (D, from, to) => {
  let plan = 0, hit = 0; const rec = id => { const r = D.routines.find(x => x.id === id); return !r || r.items.every(i => i.opt); };
  const on = new Set([...D.sessions, ...D.reported].map(s => s.date));
  for (let d = from; d <= to; d = addDays(d, 1)) { const id = planFor(D, d), did = on.has(d); if (id && !rec(id)) { if (d < to || did) plan++; if (did) hit++; } }
  return { plan, hit };
};
const weekAvg = (list, date) => { const a = list.filter(w => { const d = daysBetween(w.date, date); return d >= 0 && d < 7; }); return a.length ? sum(a.map(w => w.kg)) / a.length : null; };

/* ---------- building a workout ---------- */
const newEntry = (D, i, o = {}) => {
  const x = exOf(D, i.ex), pr = prefOf(D, i.ex), e = { ex:i.ex, rest:i.rest, lo:i.lo, hi:i.hi, plan:i.sets };
  if (i.ss) e.ss = i.ss; if (i.opt) e.opt = 1; if (i.note) e.tip = i.note;
  if (x.mode === 'cardio') { const p = historyOf(D, i.ex)[0]; e.sets = []; e.cardio = { min:i.lo, ok:0 }; if (p) for (const k of ['incline','speed','res','cad']) if (p.e.cardio[k]) e.cardio[k] = p.e.cardio[k]; return e; }
  if (i.load) e.load = i.load; if (pr.machine) e.machine = pr.machine;
  const style = styleOf(D, e), p = historyOf(D, i.ex, { style, machine:e.machine || '' })[0], s = suggest(D, { ...i, load:e.load, machine:e.machine }, o), W = p ? work(p.e) : [];
  const acc = D.accepted[i.ex];
  e.sets = Array.from({ length:i.sets }, (_, k) => {
    const l = W[k] || W[W.length - 1]; let w = usesKg(style) ? (l ? +l.w : s && s.w != null && s.dir === 'new' ? s.w : null) : null, r = l ? l.r : i.lo;
    if (acc && acc.style === style) { if (acc.w != null) w = acc.w; r = acc.reps[k] != null ? acc.reps[k] : r; }
    return { kind:'work', w, r, ok:0 };
  });
  if (acc && acc.style === style) e.took = 1;
  return e;
};
/* A ladder: every round drops, from the top number down. 5 in five rounds is 5 4 3 2 1; 10 is 10 8 6 4 2.
   Cardio in a ladder is done between the rounds, so it happens one time fewer than there are rounds. */
const ladder = (top, n) => Array.from({ length:n }, (_, k) => Math.max(1, Math.round(top * (n - k) / n)));
/* Rest before the next round, in seconds. Two minutes unless changed. */
const ladRest = l => l && l.rest != null ? l.rest : 120;
const ladEntry = (D, i, n, o) => { const e = newEntry(D, { ...i, sets:n }, o); delete e.took; delete e.opt; delete e.ss;
  if (e.cardio) { e.each = i.lo; e.cardio = { min:i.lo * (n - 1), rounds:n - 1, ok:0 }; return e; }
  const h = historyOf(D, i.ex, { lad:1, style:styleOf(D, e) }).find(h => h.e.lad), w = usesKg(styleOf(D, e)) ? i.w != null ? i.w : h ? Math.max(...work(h.e).map(s => +s.w || 0)) : null : null; e.lad = 1; e.lo = 1; e.sets = ladder(i.hi, n).map(r => ({ kind:'work', w, r, ok:0 })); return e; };
/* Every round of the last one done as planned: the next one can start a little higher */
const ladderUp = (D, rt) => { if (!rt || !rt.lad) return null; const s = D.sessions.filter(q => q.rid === rt.id && q.lad).pop(); if (!s || s.partial || s.short) return null; const L = rt.items.filter(i => exOf(D, i.ex).mode !== 'cardio'); if (!L.length || !L.every(i => { const e = s.ex.find(q => q.ex === i.ex && q.lad), W = e ? work(e) : [], P = ladder(i.hi, rt.lad.n); return W.length >= P.length && P.every((r, k) => W[k].r >= r); })) return null; return L.map(i => ({ ex:i.ex, to:i.hi + (i.hi >= 10 ? 2 : 1) })); };
const buildSession = (D, rt, date, now, o = {}) => ({ ...(rt.lad ? { lad:{ n:rt.lad.n, rest:ladRest(rt.lad) } } : {}), id:uid('s'), rid:rt.id || null, name:rt.name, place:o.place || 'gym', date, t0:now, t1:null, paused:0, pausedAt:null, last:now, ex:rt.items.map(i => rt.lad ? ladEntry(D, i, rt.lad.n, { ...o, today:date }) : newEntry(D, i, { ...o, today:date })) });

/* ---------- merging, importing, migrating ---------- */
const MIGRATE = { 1: d => ({ ...freshState(), ...d, schema:2, del:d.del || {}, tests:d.tests || [], reported:d.reported || [] }),
  /* 3: coaching. Only adds; nothing already saved is changed. */
  2: d => { const o = { ...freshState(), ...d, schema:3, coach:coachDefaults(), milestones:[], reports:[], breaks:[], weekLog:[] }; o.milestones = msSeed(o); return o; } };
const migrate = d => { let g = 0; while ((d.schema || 1) < SCHEMA && g++ < 20) d = MIGRATE[d.schema || 1](d); if (d.schema > SCHEMA) throw new Error('This backup was made by a newer version of Forge.'); const o = { ...freshState(), ...d }, n = o.coach && o.coach.notify; /* reminders added in 10.7 */ if (n && n.cats.midday == null) o.coach = { ...o.coach, notify:{ ...n, cats:{ ...n.cats, midday:true, last:true, answer:true }, times:{ ...n.times, midday:'12:30', last:'17:30', answer:'07:00' }, max:Math.max(n.max || 0, 5) } }; return o; };
const LISTS = ['routines','programs','custom','weights','measures','tests','reported','baselines','sessions','milestones','reports','breaks'];
/* Joins two copies without losing anything: newest edit of each item wins, deletions are remembered. */
const merge = (a, b) => {
  a = migrate(a); b = migrate(b); const [nw, od] = (b.u || 0) > (a.u || 0) ? [b, a] : [a, b], out = clone(nw); out.del = { ...od.del };
  for (const k in nw.del) out.del[k] = Math.max(out.del[k] || 0, nw.del[k]);
  for (const L of LISTS) { const m = new Map(); for (const x of [...od[L], ...nw[L]]) { const id = x.id, c = m.get(id); if (!c || (x.u || 0) >= (c.u || 0)) m.set(id, x); } out[L] = [...m.values()].filter(x => !(out.del[x.id] >= (x.u || 0) && out.del[x.id])); }
  out.sessions.sort((x, y) => x.t0 - y.t0); out.prefs = { ...od.prefs, ...nw.prefs }; out.moves = { ...od.moves, ...nw.moves }; out.vows = { ...od.vows, ...nw.vows }; out.answers = { ...od.answers, ...nw.answers };
  if (out.active && out.sessions.some(s => s.id === out.active.id) && !out.active.edit) out.active = null;
  return clone(out);
};
/* Accepts a Forge backup, or the old app's training-backup file */
const readBackup = txt => {
  let d; try { d = JSON.parse(txt); } catch (e) { throw new Error('That file is not a readable backup.'); }
  if (d && d.app === 'forge' && d.data) { const x = migrate(d.data); if (!Array.isArray(x.sessions)) throw new Error('That backup is incomplete.'); return { kind:'forge', data:x, photos:d.photos || [] }; }
  if (d && Array.isArray(d.sessions) && d.sessions.length && d.sessions.every(s => s.date && !s.t0)) return { kind:'old', data:fromOld(d) };
  throw new Error('That file is not a Forge backup.');
};
const fromOld = d => {
  const out = freshState(); out.routines = []; out.u = 0; const map = {}; const find = n => { const k = String(n).trim(), hit = Object.values(EX).find(x => x.name.toLowerCase() === k.toLowerCase()); if (hit) return hit.id; if (!map[k]) { map[k] = 'c-' + k.toLowerCase().replace(/[^a-z0-9]+/g, '-'); out.custom.push({ id:map[k], u:1, name:k, mode:'load', conv:'stack', kind:'iso', grp:'Imported', eq:'', lo:8, hi:12 }); } return map[k]; };
  const CT = { rope:'rope', running:'run', run:'run', walking:'walk', walk:'walk', cycling:'bike', bike:'bike', elliptical:'elliptical', treadmill:'treadmill' };
  d.sessions.forEach((s, i) => { const t0 = +noon(s.date) + i; const b = { id:'old-' + (s.id || i), u:1, rid:null, name:s.label || (s.exercises ? 'Strength' : 'Cardio'), place:'gym', date:s.date, t0, t1:t0, paused:0, min:s.minutes || 0, note:s.note || '', old:1, ex:[] };
    if (s.exercises) b.ex = s.exercises.map(e => ({ ex:find(e.name), rest:90, lo:8, hi:12, plan:e.sets.length, machine:'', sets:e.sets.map(q => ({ kind:'work', w:+q.weight || 0, r:+q.reps, ok:1 })) }));
    else b.ex = [{ ex:CT[s.type] || 'rope', sets:[], cardio:{ min:+s.minutes || 0, ok:1 } }]; out.sessions.push(b); });
  return out;
};
const csvCell = v => { v = v == null ? '' : String(v); if (/^[=+\-@]/.test(v) && isNaN(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
const toCSV = D => {
  const rows = [['date','workout','exercise','set','type','weight_kg','weight_means','reps','seconds','minutes','distance_km','speed_kmh','incline_pct','resistance','cadence_rpm','heart_rate','machine','effort','note']];
  for (const s of D.sessions) for (const e of s.ex) { if (e.skipped) continue; const x = exOf(D, e.ex), st = styleOf(D, e); if (e.cardio) { if (e.cardio.ok) { const c = e.cardio; rows.push([s.date, s.name, x.name, 1, 'cardio', '', '', '', '', c.min, c.dist, c.speed, c.incline, c.res, c.cad, c.hr, '', c.rpe, e.note]); } continue; }
    e.sets.filter(q => q.ok).forEach((q, i) => rows.push([s.date, s.name, x.name, i + 1, q.kind, usesKg(st) ? q.w : '', usesKg(st) ? (st === 'load' ? unitOf(D, e.ex) : st) : '', st === 'hold' ? '' : q.r, st === 'hold' ? q.r : '', '', '', '', '', '', '', '', e.machine, e.effort, e.note])); }
  D.weights.forEach(w => rows.push([w.date, 'Body weight', '', '', w.prov ? 'provisional' : 'measured', w.kg, 'body', '', '', '', '', '', '', '', '', '', '', '', w.note]));
  D.measures.forEach(m => rows.push([m.date, 'Measurement', m.part, '', m.prov ? 'provisional' : 'measured', '', m.unit, m.v2 ? m.v + ' to ' + m.v2 : m.v, '', '', '', '', '', '', '', '', '', '', '']));
  return rows.map(r => r.map(csvCell).join(',')).join('\r\n');
};
if (typeof module !== 'undefined') module.exports = { iso, addDays, daysBetween, suggest, bump, historyOf, recordsIn, ladder, ladderUp, gainsIn, summary, estimate, programDay, checkpoints, planFor, consistency, buildSession, newEntry, merge, migrate, readBackup, toCSV, lastText, nextWeight, roundDown, weekAvg, clone, noon };
