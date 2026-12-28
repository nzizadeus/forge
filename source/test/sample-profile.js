/* Anonymous stand-in for src/personal.js, used by the tests. Same shape, no personal data. */
const PERSONAL = D => {
  D.profile = { name:'Sample', target:80, units:'in' };
  D.week = { 1:'push', 2:'pull', 3:'recovery', 4:'legs', 5:'upper', 6:'home', 0:null };
  const g = D.places[0]; g.db = [10, 15, 17.5, 20, 22.5, 30]; g.eq.push('punching bag', 'exercise step');
  const day1 = '2026-12-28';
  D.programs = [{ id:'forge80', u:0, name:'FORGE 80', start:day1, days:80, show:true, status:'on', checks:[1, 20, 40, 60, 80], targets:[['Pull-ups', '10 to 12']] }];
  D.baselines = [
    { id:'b1', ex:'bench', date:day1, w:60, r:'10 to 12 reps' }, { id:'b2', ex:'incline-db', date:day1, w:17.5, r:'10 to 12 reps' },
    { id:'b3', ex:'db-shoulder', date:day1, w:17.5, r:'10 clean reps' }, { id:'b4', ex:'lateral', date:day1, w:10, r:'10 reps' },
    { id:'b5', ex:'oh-tri', date:day1, w:40, r:'15 clean reps' }, { id:'b6', ex:'pushdown', date:day1, w:40, r:'15 reps' },
    { id:'b7', ex:'dip', date:day1, w:null, r:'done, reps not confirmed' },
  ];
  D.reported = [{ id:'r1', date:day1, rid:'push', name:'Push' }];
  D.tests = [{ id:'t1', ex:'pullup', date:null, r:5 }, { id:'t2', ex:'dip', date:null, r:5 }];
  D.weights = [{ id:'w1', date:day1, kg:90.5, prov:1, note:'Sample note' }];
  D.measures = [{ id:'m1', date:day1, part:'Chest', v:39, unit:'in', prov:1 }, { id:'m2', date:day1, part:'Upper arm', v:15, v2:15.5, unit:'in', prov:1 }, { id:'m3', date:day1, part:'Waist', v:35, unit:'in', prov:1 }];
  return D;
};
