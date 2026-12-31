/* Exercise library and generic templates. No personal data in this file.
   mode: load (kg needed) | body | hold (seconds) | cardio
   conv: hand (kg per hand) | total (bar plus plates) | arm (kg per arm) | stack (machine setting) | plates
   kind: compound | iso | cali | core | cardio (sets the default rest) */
const EX_ROWS = [
  // id, name, mode, conv, kind, muscle group, equipment, reps low, reps high
  ['bench','Flat barbell bench press','load','total','compound','Chest','barbell',10,12],
  ['incline-db','Incline dumbbell press','load','hand','compound','Chest','dumbbells',10,12],
  ['flat-db','Flat dumbbell press','load','hand','compound','Chest','dumbbells',8,12],
  ['cable-fly','Cable fly','load','arm','iso','Chest','cable',10,15],
  ['pushup','Push-ups','body','','cali','Chest','floor',8,12],
  ['dip','Dips','body','','cali','Chest','dip station',2,3],
  ['bar-dip','Straight-bar dips','body','','cali','Chest','pull-up bar',3,6],
  ['pike','Pike push-ups','body','','cali','Shoulders','floor',5,8],
  ['db-shoulder','Dumbbell shoulder press','load','hand','compound','Shoulders','dumbbells',8,12],
  ['bb-shoulder','Barbell overhead press','load','total','compound','Shoulders','barbell',6,10],
  ['lateral','Cable lateral raises','load','arm','iso','Shoulders','cable',10,15],
  ['db-lateral','Dumbbell lateral raises','load','hand','iso','Shoulders','dumbbells',10,15],
  ['rev-fly','Reverse cable fly','load','arm','iso','Shoulders','cable',12,15],
  ['pullup','Pull-ups','body','','cali','Back','pull-up bar',2,3],
  ['chinup','Chin-ups','body','','cali','Back','pull-up bar',3,6],
  ['explosive','Explosive pull-ups','body','','cali','Back','pull-up bar',2,4],
  ['muscleup','Muscle-up','body','','cali','Back','pull-up bar',1,2],
  ['scap','Scapular pull-ups','body','','cali','Back','pull-up bar',5,8],
  ['hang','Dead hangs','hold','','cali','Back','pull-up bar',20,30],
  ['pulldown','Lat pulldown','load','stack','compound','Back','lat pulldown',8,12],
  ['row','Seated cable row','load','stack','compound','Back','cable',8,12],
  ['db-row','Dumbbell rows','load','hand','compound','Back','dumbbells',8,12],
  ['oh-tri','Overhead cable triceps extensions','load','stack','iso','Arms','cable',10,15],
  ['pushdown','Triceps pushdowns','load','stack','iso','Arms','cable',10,15],
  ['db-tri','Dumbbell triceps extension','load','total','iso','Arms','dumbbells',10,15],
  ['incline-curl','Incline dumbbell curls','load','hand','iso','Arms','dumbbells',10,12],
  ['hammer','Hammer curls','load','hand','iso','Arms','dumbbells',10,12],
  ['rev-curl','Reverse curls','load','total','iso','Arms','barbell',10,15],
  ['cable-curl','Cable curls','load','stack','iso','Arms','cable',10,15],
  ['leg-press','Leg press','load','plates','compound','Legs','leg press',10,12],
  ['db-rdl','Dumbbell Romanian deadlift','load','hand','compound','Legs','dumbbells',8,12],
  ['split-squat','Bulgarian split squat','load','hand','compound','Legs','dumbbells',8,10],
  ['goblet','Goblet squat','load','total','compound','Legs','dumbbells',8,12],
  ['squat','Barbell squat','load','total','compound','Legs','barbell',6,10],
  ['leg-curl','Leg curl','load','stack','iso','Legs','leg curl',10,15],
  ['db-leg-curl','Dumbbell leg curl','load','total','iso','Legs','dumbbells',10,15],
  ['calf','Standing calf raises','load','hand','iso','Legs','dumbbells',12,20],
  ['bw-squat','Bodyweight squats','body','','cali','Legs','floor',15,20],
  ['knee-raise','Hanging knee raises','body','','core','Core','pull-up bar',8,15],
  ['leg-raise','Hanging leg raises','body','','core','Core','pull-up bar',5,10],
  ['cable-crunch','Cable crunches','load','stack','core','Core','cable',12,15],
  ['hollow','Hollow body hold','hold','','core','Core','floor',20,30],
  ['lsit','L-sit','hold','','cali','Core','floor',5,15],
  ['plank','Plank','hold','','core','Core','floor',30,60],
  ['treadmill','Incline treadmill','cardio','','cardio','Cardio','treadmill',30,30],
  ['bike','Stationary bike','cardio','','cardio','Cardio','stationary bike',30,30],
  ['rope','Jump rope','cardio','','cardio','Cardio','jump rope',10,10],
  ['elliptical','Elliptical','cardio','','cardio','Cardio','elliptical',20,20],
  ['run','Outdoor running','cardio','','cardio','Cardio','outdoors',20,20],
  ['walk','Walking','cardio','','cardio','Cardio','outdoors',30,30],
  ['mobility','Mobility and stretching','cardio','','cardio','Cardio','floor',10,10],
];
const EX = Object.fromEntries(EX_ROWS.map(r => [r[0], { id:r[0], name:r[1], mode:r[2], conv:r[3], kind:r[4], grp:r[5], eq:r[6], lo:r[7], hi:r[8] }]));
EX['split-squat'].per = 'per leg';
/* Clean reps at which adding load or a harder variation becomes worth considering */
const CEIL = { pullup:12, chinup:12, dip:15, 'bar-dip':12, pushup:30, scap:12, 'knee-raise':20, 'leg-raise':12, 'bw-squat':30, pike:15, explosive:6, hang:60, hollow:60, lsit:30, plank:120 };
const REST = { compound:120, iso:75, cali:120, core:75, cardio:0 };
/* Inputs shown for each cardio activity: key, label, unit, step */
const METRIC = { min:['Duration','min',1], dist:['Distance','km',.1], speed:['Speed','km/h',.5], incline:['Incline','%',.5], res:['Resistance','level',1], cad:['Cadence','rpm',5], rounds:['Intervals','rounds',1], hr:['Heart rate','bpm',5], rpe:['Effort','of 10',1] };
const CARDIO = { treadmill:['min','incline','speed','dist','hr','rpe'], bike:['min','res','cad','dist','hr','rpe'], rope:['min','rounds','hr','rpe'], elliptical:['min','res','cad','hr','rpe'], run:['min','dist','hr','rpe'], walk:['min','dist','hr','rpe'], mobility:['min'] };
const GROUPS = ['Chest','Back','Shoulders','Arms','Legs','Core','Cardio'];

const it = (ex, sets, lo, hi, o) => Object.assign({ ex, sets, lo, hi, rest: REST[EX[ex].kind] }, o || {});
const cardio = (ex, min, o) => Object.assign({ ex, sets:1, lo:min, hi:min, rest:0 }, o || {});
const TEMPLATES = {
  push: { name:'Push', folder:'gym', cover:['push','push',.45], items:[it('dip',2,2,3), it('incline-db',2,10,12), it('bench',2,10,12), it('db-shoulder',2,8,12), it('lateral',2,10,15), it('oh-tri',2,10,15), it('pushdown',2,10,15), cardio('treadmill',30)] },
  pull: { name:'Pull', folder:'gym', cover:['pull','pull',.45], items:[it('pullup',2,2,3), it('pulldown',2,8,12), it('row',2,8,12), it('rev-fly',2,12,15), it('incline-curl',2,10,12), it('hammer',2,10,12), it('rev-curl',2,10,15), cardio('bike',30)] },
  legs: { name:'Legs + core', folder:'gym', cover:['legs','squat',.04], items:[it('leg-press',2,10,12), it('db-rdl',2,8,12), it('split-squat',2,8,10), it('leg-curl',2,10,15), it('calf',2,12,20), it('knee-raise',2,8,15), it('cable-crunch',2,12,15), cardio('bike',15)] },
  upper: { name:'Upper body', folder:'gym', cover:['upper','push',.17], items:[it('pullup',2,2,3), it('dip',2,2,3), it('incline-db',2,8,12), it('db-row',2,8,12), it('lateral',2,12,15), it('hammer',2,10,12), it('oh-tri',2,10,15), cardio('treadmill',25)] },
  home: { name:'Home calisthenics', folder:'home', glyph:'bar', note:'Light, technique first.', items:[cardio('rope',5), it('scap',2,5,8), it('pushup',2,8,12), it('bw-squat',2,15,15), it('hollow',2,20,30), it('hang',2,20,30), cardio('rope',10,{opt:1}), cardio('mobility',10)] },
  recovery: { name:'Recovery', folder:'home', glyph:'core', note:'All optional.', items:[cardio('walk',30,{opt:1}), cardio('mobility',15,{opt:1})] },
};
const GYM_EQ = ['barbell','dumbbells','cable','lat pulldown','leg press','leg curl','dip station','pull-up bar','treadmill','stationary bike','elliptical','jump rope','floor'];
const HOME_EQ = ['pull-up bar','dumbbells','jump rope','floor','outdoors'];
const SCHEMA = 3;
/* A fresh, empty app. u:0 means "never edited", so any saved copy wins over it. */
const freshState = () => ({
  schema: SCHEMA, u: 0, del: {}, profile: { name:'', units:'cm' },
  settings: { theme:'auto', sound:true, vibrate:true, welcomed:false, cloud:true, rest:{ compound:120, iso:75, cali:120, core:75 } },
  folders: [{ id:'gym', name:'Gym', glyph:'bell', place:'gym' }, { id:'home', name:'Home', glyph:'home', place:'home' }, { id:'custom', name:'Custom', glyph:'star', place:'gym' }],
  places: [{ id:'gym', name:'Gym', eq:[...GYM_EQ], db:[], bar:null, step:{ barbell:2.5, cable:5, machine:5 }, sure:{} }, { id:'home', name:'Home', eq:[...HOME_EQ], db:[], bar:null, step:{ barbell:2.5, cable:5, machine:5 }, sure:{} }],
  routines: Object.entries(TEMPLATES).map(([id, t]) => ({ id, u:0, ...JSON.parse(JSON.stringify(t)) })),
  week: { 1:null, 2:null, 3:null, 4:null, 5:null, 6:null, 0:null }, moves: {},
  programs: [], custom: [], prefs: {}, accepted: {}, reported: [], baselines: [], tests: [],
  weights: [], measures: [], milestones: [], reports: [], breaks: [], weekLog: [], vows: {}, answers: {}, coach: coachDefaults(), sessions: [], active: null, lastExport: null,
});
