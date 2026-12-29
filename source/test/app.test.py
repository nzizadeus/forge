"""Browser test of the built app. python3 test/app.test.py"""
import json,sys,os
from playwright.sync_api import sync_playwright
U='file://'+os.path.abspath('out/forge-sample.html');bad=[];cloud={}
def ok(n,c,x=''):
    print(('ok   ' if c else 'FAIL ')+n,x if not c else '');c or bad.append(n)
CL='''(()=>{const snap=(id,j)=>({id,exists:j!=null,data:()=>j,metadata:{fromCache:false}});const col=p=>({limit:()=>col(p),get:async()=>{const a=JSON.parse(await window.__c('list',''));return{docs:a.map(x=>snap(x[0],x[1])),metadata:{fromCache:false}}},doc:id=>({set:async d=>{await window.__c('set',JSON.stringify([id,d]))},delete:async()=>{await window.__c('del',id)}})});window.claude={use:async n=>n==='db'?{collection:col}:n==='user'?{id:async()=>'u1'}:n==='downloads'?{save:async o=>{window.__file=[o.filename,await o.data.text()]}}:null}})()'''
def rpc(k,v):
    if k=='list':return json.dumps([[a,b] for a,b in cloud.items()])
    if k=='set':a,b=json.loads(v);cloud[a]=b
    if k=='del':cloud.pop(v,None)
    return ''
# the starter plan is checked on its first day, Monday 28 December 2026, whatever today is
MON="{const R=Date,o=new R(2026,11,28,12).getTime()-R.now();window.Date=class extends R{constructor(...a){a.length?super(...a):super(R.now()+o)}static now(){return R.now()+o}}}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    def phone(w=390,h=844,cl=True,**k):
        c=b.new_context(viewport=dict(width=w,height=h),reduced_motion='reduce',**k)
        if cl:c.expose_function('__c',rpc);c.add_init_script(CL)
        c.add_init_script(MON);g=c.new_page();g.set_default_timeout(6000);g.on('pageerror',lambda e:(print('  ERR',e),bad.append('page error')));g.goto(U);g.wait_for_function('window.FORGE&&FORGE.ready');return g
    g=phone()
    A=lambda a:(J('FORGE.A.close()'),g.wait_for_timeout(20)) if a=='close' else (g.locator(f'[data-a="{a}"]').first.click(),g.wait_for_timeout(40))
    T=lambda s='#app':g.locator(s).first.inner_text().replace('\n',' | ')
    J=lambda e:g.evaluate(e)
    has=lambda a:g.locator(f'[data-a="{a}"]').count()>0
    def shift(d):J(f'FORGE.shift({d}*864e5)')
    ok('First launch shows welcome',has('start'));A('start')
    ok('Day 1 is shown as reported, not logged','reported' in T('.hero') and J('FORGE.D.sessions.length')==0);print('    ',T('.sc')[:330])
    ok('Challenge day comes from the date','day 1 of 80' in T('.sc'))
    A('go:progress');ok('Weight is marked provisional','provisional' in T('.sc') and '90.5' in T('.sc').replace(' | ',''));A('go:today')
    # Create and save
    A('go:library');A('sheet:new');A('newr');g.fill('#edname','Hotel');A('pickfor:ed');A('pick:pushup');A('pick:db-row');A('addpick')
    ok('New exercises default to two sets',J('FORGE.S.ed.items.every(i=>i.sets===2)'));A('saveed')
    ok('Create and save a routine',J("FORGE.D.routines.some(r=>r.name==='Hotel'&&r.items.length===2)"))
    # Edit
    A('go:library');A('folder:gym');A('sheet:routine:pull');A('edit:pull');A('open:1');A('eds:1:hi:1');A('eds:1:rest:15');A('saveed')
    ok('Edit a routine and keep the change',J("FORGE.D.routines.find(r=>r.id==='pull').items[1].hi")==13)
    # Move by drag
    A('sheet:routine:legs');A('edit:legs');q=g.locator('.grip').nth(0).bounding_box();g.mouse.move(q['x']+20,q['y']+20);g.mouse.down();g.mouse.move(q['x']+20,q['y']+60,steps=4);g.mouse.move(q['x']+20,q['y']+110,steps=6);g.mouse.up()
    ok('Reorder by dragging',J('FORGE.S.ed.items[0].ex')!='leg-press');A('edback');ok('Unsaved changes ask first','Leave without saving' in T('.sheet'));A('back')
    # Different routines start with their own data
    J('FORGE.A.go("today")');shift(1);ok('Tuesday shows Pull','Pull' in T('.hero'));A('begin:pull')
    ok('Pull starts with its own exercises',J('FORGE.D.active.ex[0].ex')=='pullup' and J('FORGE.D.active.ex.at(-1).ex')=='bike')
    ok('Bodyweight needs no kg',g.locator('.set.now [data-a$=":w"]').count()==0);ok('Dock logs reps','2 reps' in T('.dk'),T('.dk'))
    A('log:0:0');ok('Rest starts by itself',J('!!FORGE.D.active.rest') and '2:00' in T('.dk') or '1:59' in T('.dk'),T('.dk'))
    A('sheet:rest');A('restd:15');A('restp');v=T('.big');g.wait_for_timeout(1100);ok('Rest pauses',v==T('.big'));A('restp');A('restx')
    A('log:0:1');ok('Bodyweight exercise logged',J('FORGE.D.active.ex[0].sets.every(s=>s.ok)'));ok('Optional effort question',has('eff:0:good'));A('eff:0:good')
    ok('Unknown weight asks, never guesses','Enter weight' in T('.dk'));A('key:1:0:w')
    for d in '50':A('d:'+d)
    A('close');A('log:1:0');ok('First weight carries to empty sets only',J('FORGE.D.active.ex[1].sets[1].w')==50)
    A('key:1:1:w');A('d:4');A('d:5');A('close');ok('Editing one set leaves the other alone',J('FORGE.D.active.ex[1].sets.map(s=>s.w)')==[50,45])
    A('log:1:1');A('un:1:1');ok('Undo a set',J('FORGE.D.active.ex[1].sets[1].ok')==0);A('log:1:1')
    A('menu:2');A('addset:2:work');ok('Add a third set',J('FORGE.D.active.ex[2].sets.length')==3)
    A('key:2:0:w');A('d:4');A('d:0');A('applyrest');ok('Apply to remaining sets is explicit',J('FORGE.D.active.ex[2].sets.map(s=>s.w)')==[40,40,40]);A('close')
    A('menu:2');A('addset:2:warm');ok('Warm-up set at half weight',J('FORGE.D.active.ex[2].sets[0]')=={'kind':'warm','w':20,'r':8,'ok':0},J('FORGE.D.active.ex[2].sets[0]'))
    A('menu:3');A('sheet:swap:3');n=g.locator('[data-a^="doswap:3:"]').first.get_attribute('data-a');A(n);ok('Swap an exercise',J('FORGE.D.active.ex[3].ex')!='rev-fly')
    A('menu:4');A('mv:4:1');A('close');ok('Reorder during a workout',J('FORGE.D.active.ex[4].ex')=='hammer');A('menu:6');A('skip:6');ok('Skip an exercise',J('FORGE.D.active.ex[6].skipped')==1)
    A('menu:4');A('ss:4');ok('Superset',g.locator('.ss').count()==1)
    A('pause');ok('Pause','Resume' in T('.dk'));A('pause')
    # close and reopen
    g.reload();g.wait_for_function('window.FORGE&&FORGE.ready');shift(1);ok('Reopening resumes the workout',J('FORGE.S.v')=='active' and J('FORGE.D.active.ex[1].sets.map(s=>s.w)')==[50,45])
    A('go:today');ok('Today offers Resume','Resume' in T('.dk'));A('go:active')
    # bike
    i=J("FORGE.D.active.ex.findIndex(e=>e.ex==='bike')");A(f'sheet:cardioset:{i}');ok('Bike shows bike inputs only',g.locator('#c-res').count()==1 and g.locator('#c-incline').count()==0);g.fill('#c-res','6');g.fill('#c-min','25');A(f'savecs:{i}:1');ok('Stationary bike logged',J(f'FORGE.D.active.ex[{i}].cardio')=={'min':25,'ok':1,'res':6})
    A('finish');ok('Unfinished workout asks',has('finish!'));A('finish!');print('    ',T('.ft'))
    ok('Summary is calculated',J('FORGE.D.sessions.length')==1 and 'Cardio' in T('.ft'));ok('No invented records','record' not in T('.ft'))
    ok('The finish shows a brick laid','Brick' in T('.lit') and ' of ' in T('.lit'),T('.lit')[:120]);A('findone');ok('Done returns to Today',J('FORGE.S.v')=='today');A('go:progress');A('go:history');ok('History keeps it','Pull' in T('.sc') and 'Reported' in T('.sc'));print('    ',T('.sc')[:200])
    # progression through the app
    def push(sets,day,eff='good'):
        shift(day);J('FORGE.S.v="today";FORGE.render()');J('FORGE.A.begin("push")');k=J("FORGE.D.active.ex.findIndex(e=>e.ex==='incline-db')")
        J(f"FORGE.D.active.ex=[FORGE.D.active.ex[{k}]]");J("FORGE.render()");w=J('FORGE.D.active.ex[0].sets.map(s=>s.w)')
        for j,r in enumerate(sets):
            A(f'key:0:{j}:r');[A('d:'+c) for c in str(r)];A('close');A(f'log:0:{j}')
        A(f'eff:0:{eff}');s=J("FORGE.S.toast=null");A('finish');J("FORGE.A.go('today')");return w
    w=push([10,8],7);ok('Reported 17.5 kg is prefilled',w==[17.5,17.5],w)
    shift(14);J('FORGE.S.v="today";FORGE.render()');ok('Then: aim for 10, 9','Aim for 10, 9' in T('.sc'));push([12,12],14)
    shift(21);J('FORGE.S.v="today";FORGE.render()');ok('Then: try 20 kg','Try 20 kg' in T('.sc'));ok('Not applied without a yes',J("!FORGE.D.accepted['incline-db']"))
    n=g.locator('[data-a^="sheet:sug:incline-db"]').first.get_attribute('data-a');A(n);print('    ',T('.sheet'));A(n.replace('sheet:sug','usesug'));w=push([10,9],21);ok('Accepted weight is loaded',w==[20,20],w)
    shift(28);J('FORGE.S.v="today";FORGE.render()');ok('Then: stay at 20 kg, build reps','Aim for 11, 9' in T('.sc') or 'Aim for 10, 10' in T('.sc') ,T('.sc')[:500])
    # delete protection
    N=J('FORGE.D.sessions.length');sid=J('FORGE.D.sessions[0].id');J(f'FORGE.A.ses("{sid}")');A('sheet:ses:'+sid);A('sheet:dels:'+sid);A('dels:'+sid);ok('Delete asks, then can be undone',J('FORGE.D.sessions.length')==N-1);A('undels');ok('Undo brings it back',J('FORGE.D.sessions.length')==N)
    # correct a finished workout
    J(f'FORGE.A.ses("{sid}")');A('sheet:ses:'+sid);A('editses:'+sid);A('opn:1');A('key:1:0:w');A('d:5');A('d:5');A('close');A('finish');ok('Correct a finished workout',J(f'FORGE.D.sessions.find(s=>s.id=="{sid}").ex[1].sets[0].w')==55 and J('!FORGE.D.active'))
    # export, wipe, restore
    J('FORGE.A.go("settings")');A('sheet:export');A('exp:json');g.wait_for_timeout(200);f=J('window.__file');ok('Export a backup file',f[0].endswith('.json') and json.loads(f[1])['app']=='forge');A('sheet:export');A('exp:csv');g.wait_for_timeout(200);ok('Export a spreadsheet','Incline dumbbell press' in J('window.__file[1]'))
    open('/tmp/bk.json','w').write(f[1]);J('FORGE.Cloud.now(FORGE.D)');g.wait_for_timeout(300);ok('Online copy holds every workout',len([k for k in cloud if k.startswith('s_')])==N,list(cloud))
    before=J('JSON.stringify(FORGE.D.sessions.map(s=>({...s,u:0})))')
    # lost phone: a brand-new device, same account
    g2=g;g=phone();g.wait_for_timeout(900);ok('New phone gets everything back from the online copy',J('JSON.stringify(FORGE.D.sessions.map(s=>({...s,u:0})))')==before and J("FORGE.D.routines.some(r=>r.name==='Hotel')"));print('    ',T('.toast') if g.locator('.toast').count() else 'no toast')
    # file restore on a device with no online copy
    g=phone(cl=False);A('start');A('go:progress');A('go:settings');A('sheet:restore');g.set_input_files('#bk','/tmp/bk.json');g.wait_for_selector('[data-a="doimp:replace"]');A('doimp:replace');g.wait_for_timeout(300);ok('Restore from a file',J('JSON.stringify(FORGE.D.sessions.map(s=>({...s,u:0})))')==before)
    g.reload();g.wait_for_function('window.FORGE&&FORGE.ready');ok('Restored data survives a restart',J('JSON.stringify(FORGE.D.sessions.map(s=>({...s,u:0})))')==before)
    open('/tmp/bad.json','w').write('{}');A('go:progress');A('go:settings');A('sheet:restore');g.set_input_files('#bk','/tmp/bad.json');g.wait_for_timeout(200);ok('A wrong file is refused','not a Forge backup' in T('.toast'))
    # sample data stays apart
    J('FORGE.A.close()');A('demo:on');g.wait_for_timeout(700);ok('Sample data is separate',J('FORGE.D.sessions.length')>20 and 'Sample data' in T('.sc'));A('demo:off');g.wait_for_timeout(500);ok('Leaving it returns your data',J('JSON.stringify(FORGE.D.sessions.map(s=>({...s,u:0})))')==before)
    # hold, plates, weight, test, measure, photo
    g=phone(cl=False);A('start');shift(5);J('FORGE.A.begin("home")');k=J("FORGE.D.active.ex.findIndex(e=>e.ex==='hollow')");A(f'hold:{k}:0');J('FORGE.shift(5*864e5+12000)');A(f'stop:{k}:0');ok('Timed hold logs real seconds',J(f'FORGE.D.active.ex[{k}].sets[0].r')==12);J('FORGE.A.discard()')
    J('FORGE.A.begin("push")');A('key:2:0:w');A('sheet:plates:2:0');ok('Bar weight is never assumed','Enter the bar first' in T('.sheet'));g.fill('#barw','15');g.locator('#barw').blur();A('pla:20');A('pla:2.5');A('useplates:2:0');ok('Plates add up: 15 + 2 x 22.5 = 60',J('FORGE.D.active.ex[2].sets[0].w')==60);J('FORGE.A.close()');J('FORGE.A.discard()')
    A('go:progress');A('sheet:weight');g.fill('#wtin','91.4');A('savewt');ok('Add a body weight',J('FORGE.D.weights.at(-1).kg')==91.4);A('go:skills');A('detail:pullup');A('sheet:test:pullup');g.fill('#tr','6');A('savetest:pullup');ok('Max test kept apart from training sets',J("FORGE.D.tests.at(-1).r")==6 and J('FORGE.D.sessions.length')==0)
    J('FORGE.A.go("photos")');open('/tmp/p.png','wb').write(g.screenshot());g.set_input_files('#pic','/tmp/p.png');g.wait_for_timeout(600);ok('Photo saved on the phone',J('FORGE.S.pics.length')==1)
    J('FORGE.A.go("settings")');A('sheet:erase');A('erase!');ok('Erase needs the word',J('FORGE.D.weights.length')==2)
    # every tappable thing leads somewhere
    ids=J("""(()=>{const seen=new Set();for(const v of ['today','library','folder','picker','detail','timer','progress','weights','history','strength','skills','body','photos','programs','week','equip','settings']){FORGE.A.close();FORGE.S.ex='bench';FORGE.S.v=v;FORGE.render();document.querySelectorAll('[data-a]').forEach(b=>seen.add(b.dataset.a.split(':')[0]))}return [...seen].filter(k=>!FORGE.A[k])})()""");ok('Every button has a working action',ids==[],ids)
    # layout and themes
    for w,h in((375,667),(390,844),(414,896),(320,568)):
        g=phone(w,h,cl=False,color_scheme='dark' if w==390 else 'light');A('start');A('go:progress');A('go:settings');A('demo:on');g.wait_for_timeout(600)
        r=J("""(()=>{const W=innerWidth,out=[];const chk=n=>{const s=document.querySelector('.sc,.full');document.querySelectorAll('#app .sc *, #app .dk *, #app .sheet *').forEach(e=>{const q=e.getBoundingClientRect();if(q.width&&q.right>W+1&&!e.closest('.chips,.cl,.wrap,.seg')&&e.tagName!=='CANVAS')out.push(n+':'+(e.className||e.tagName)+':'+Math.round(q.right)+':'+(e.textContent||'').slice(0,20))})};
        const F=FORGE;F.S.pid=F.D.programs[0].id;F.S.sid=F.D.sessions.at(-1).id;for(const v of ['today','library','folder','picker','detail','timer','progress','weights','history','strength','skills','body','photos','programs','program','week','equip','settings','session','complete']){F.A.close();F.S.ex='bench';F.S.v=v;F.render();chk(v)}
        F.A.edit('push');F.S.open=1;F.render();chk('editor');F.A.begin('push');chk('active');F.S.sheet=['key',2,0,'w'];F.render();chk('key');F.S.sheet=['menu','2'];F.render();chk('menu');F.S.sheet=['rest'];F.render();chk('rest');return [...new Set(out)].slice(0,8)})()""");ok(f'Nothing cut off at {w} x {h}',r==[],r)
        if w==390:ok('Dark follows the phone',J("document.querySelector('#app').classList.contains('dark')"))
print('\n',len(bad),'failed',bad);sys.exit(bool(bad))
