"""Coaching in the real app. python3 build.py --sample first."""
import json,os,sys
from playwright.sync_api import sync_playwright
U='file://'+os.path.abspath('out/forge-sample.html');bad=[]
def ok(n,c,x=''):
    print(('ok   ' if c else 'FAIL ')+n,x if not c else '');c or bad.append(n)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    def phone(w=390,h=844,init=None,**k):
        c=b.new_context(viewport=dict(width=w,height=h),reduced_motion='reduce',timezone_id='Africa/Maputo',**k)
        if init:c.add_init_script(init)
        g=c.new_page();g.set_default_timeout(6000);g.on('pageerror',lambda e:(print('  ERR',e),bad.append('page error')));g.goto(U);g.wait_for_function('window.FORGE&&FORGE.ready');return g
    g=phone();J=lambda e:g.evaluate(e)
    def A(a):g.locator(f'[data-a="{a}"]').first.click();g.wait_for_timeout(50)
    T=lambda s='.sc':g.locator(s).first.inner_text().replace('\n',' | ')
    mon="(()=>{const d=new Date();d.setDate(d.getDate()+((8-d.getDay())%7||7));d.setHours(5,0,0,0);return d-Date.now()})()";base=J(mon)
    def at(d,h=0):J(f'FORGE.shift({base+d*864e5+h*36e5});FORGE.S.v="today";FORGE.S.sheet=null;FORGE.S.toast=null;document.dispatchEvent(new Event("visibilitychange",{{bubbles:true}}));FORGE.render()')
    A('start');ok('Three rings on Today',g.locator('.r3 .rs').count()==3);at(0)
    ok('First week: log a starting point, no invented target','Log every set' in T());print('    ',T()[:210])
    def train(rid,f=''):
        J(f"FORGE.A.begin('{rid}')");J("FORGE.D.active.ex.forEach((e,i)=>{if(e.cardio){e.cardio.ok=1}else e.sets.forEach((q,k)=>{if(q.w==null&&FORGE.D.active)q.w=q.w??20;"+f+"})});FORGE.render()");J("(()=>{const s=FORGE.D.active;s.ex.forEach((e,i)=>e.sets&&e.sets.forEach((q,k)=>{if(!q.ok)FORGE.A.log(i,k)}))})()");J("FORGE.A['finish!']()")
    train('push');ok('Finish line comes from the data',"First one logged" in T('.ft'),T('.ft'));at(1);train('pull');at(3);train('legs');at(4);J("FORGE.render()");ok('One session left is noticed','One session' in T(),T()[:260]);train('upper');ok('Week closes at four','4 sessions. Week closed.' in T('.ft') or 'Strongest' in T('.ft') or 'Target' in T('.ft'),T('.ft'))
    J('FORGE.A.go("weekv")');ok('Train ring shows 4 of 4','4/4' in T() or '4 | /4' in T(),T()[:200]);J('FORGE.A.go("progress")');ok('Progress shows the streak and this week',g.locator('.core canvas[data-w^="ddrdd"]').count()==1 and 'Height' in T() and 'Waist' in T(),T()[:300]);A('sheet:height');g.fill('#hv','183');A('saveh');ok('Height can be set','183 cm' in T());J('FORGE.A.go("streak")');ok('Calendar marks the four days, joined when in a row',J("[...document.querySelectorAll('.cal button.t')].length")==4 and g.locator('.cal .jr').count()==2 ,T()[:200]);g.locator('.cal button.t').first.click();ok('Tapping a day opens its workout','Push' in T('.hero'))
    at(6,15);ok('Sunday evening: report waits on Today','Your week in Forge' in T());A('rep0:'+J('FORGE.D.reports.at(-1).mon'));print('    ',T()[:330]);ok('Report is stored',J('FORGE.D.reports.length')>=1 and '4/4' in T());ok('One or two next steps',1<=J('FORGE.D.reports.at(-1).focus.length')<=2)
    at(7);ok('Second Monday has a real target',g.locator('.goal .gt').count()==1 and 'Log every set' not in T('.goal'),T()[:300]);tg=J("JSON.stringify(FORGE.D)") and T('.goal');print('     target:',tg)
    J("FORGE.A.begin('push')");gx=J('FORGE.D.active.goal');i=J(f"FORGE.D.active.ex.findIndex(e=>e.ex==='{gx['ex']}')");ok('Target is shown on its exercise only',g.locator('.gl').count()==1)
    seen=False
    for k,r in enumerate(gx['reps']):
        if J('FORGE.D.active.goal.hit'):seen='Target reached' in T('.toast');break
        if gx['kind']=='reps' and k==gx['set']:r=gx['best']
        J(f"FORGE.D.active.ex[{i}].sets[{k}].r={r};"+(f"FORGE.D.active.ex[{i}].sets[{k}].w={gx['w']};" if gx.get('w') else '')+f"FORGE.A.log({i},{k})")
    ok('Reaching it is marked once',J('FORGE.D.active.goal.hit')==1 and 'Target reached' in (T('.toast') if g.locator('.toast').count() else '') or seen);J(f"FORGE.D.active.ex[{i}].sets.forEach((q,k)=>q.ok&&FORGE.A.un({i},k))");ok('Undo takes it back',J('FORGE.D.active.goal.hit')==0);J('FORGE.A.discard()')
    at(8);A('sheet:late');ok('Short on time offers a short version, a move and rest','Short version' in T('.sheet') and 'Move it' in T('.sheet') and 'ill or hurt' in T('.sheet'));print('    ',T('.sheet')[:260]);A('short');ok('Short session: three lifts, two sets, warm-up first',J("FORGE.D.active.ex.filter(e=>!e.cardio).length")==3 and J("FORGE.D.active.ex.filter(e=>!e.cardio).every(e=>e.sets.filter(s=>s.kind==='work').length===2)") and J("FORGE.D.active.ex.some(e=>e.sets&&e.sets[0]&&e.sets[0].kind==='warm')"))
    J("(()=>{const s=FORGE.D.active;s.ex.forEach((e,i)=>e.sets&&e.sets.forEach((q,k)=>{if(q.w==null)q.w=20;FORGE.A.log(i,k)}))})()");J("FORGE.A['finish!']()");ok('Recorded as short','short, done' in T('.lit') and J('FORGE.D.sessions.at(-1).short')==1);J('FORGE.A.go("weekv")');ok('Shown as short in the week','Short session' in T())
    at(10);A('sheet:late');A('sheet:moveday');t2=J("(()=>{const d=new Date(Date.now()+"+str(base+12*864e5)+");return d.toLocaleDateString('en-CA')})()");A('moveto:'+t2);ok('Moved: today is free, the other day holds it','Legs' not in T('.hero'));at(12);ok('It appears on the new day','Legs' in T('.hero'),T('.hero'));at(10);J("FORGE.A.go('weekv')")
    J('FORGE.A.sheet("breaks")');A('mkbreak');ok('A planned break is saved',J('FORGE.D.breaks.length')==1);J('FORGE.D.breaks=[]')
    J("FORGE.D.milestones=[{id:'ms-pullup',u:1,ex:'pullup',type:'reps',from:5,to:10},{id:'ms-bench',u:1,ex:'bench',type:'weight',reps:5,from:60,to:80},{id:'ms-muscleup',u:1,ex:'muscleup',type:'reps',from:0,to:1}]");J('FORGE.A.go("milestones")');n0=J('FORGE.D.milestones.length');ok('Milestones are listed with progress','Muscle-up' in T() and '/ 80 kg' in T().replace(' | ',''),T()[:300]);A('sheet:ms:new');A('mftype:weight');g.select_option('#mfex','leg-press');g.fill('#mffrom','100');g.fill('#mfto','150');g.fill('#mfreps','8');A('mssave');ok('Add a milestone',J('FORGE.D.milestones.length')==n0+1)
    J("FORGE.D.tests.push({id:'zz',u:1,ex:'pullup',date:'2027-01-20',r:10});FORGE.A.go('today');FORGE.D.settings.welcomed=true");J("document.dispatchEvent(new Event('visibilitychange',{bubbles:true}))");g.wait_for_timeout(100);J("FORGE.A.go('milestones')");ok('Reached milestone gets its date','Reached' in T() and '20 Jan' in T(),T()[-200:]);A('sheet:ms:ms-pullup');ok('It suggests the next one','Next: 15' in T('.sheet'));A('msnext:ms-pullup');ok('Next milestone starts from here',J("FORGE.D.milestones.at(-1).from")==10)
    # everything at the end, in one go
    at(14);J("FORGE.A.begin('push')");n0=J('FORGE.D.sessions.length');J("FORGE.D.active.ex[1].skipped=1;FORGE.render()");A('finish');ok('Finish offers to log it all','Log the whole workout?' in T('.sheet'));tot=J("FORGE.D.active.ex.filter(e=>!e.skipped&&!e.opt&&e.sets.length).reduce((a,e)=>a+e.sets.filter(s=>s.kind==='work').length,0)");A('logall');q=J('FORGE.D.sessions.at(-1)')
    ok('One tap logs every set and finishes',J('FORGE.D.sessions.length')==n0+1 and sum(len([z for z in e['sets'] if z['kind']=='work' and z['ok']]) for e in q['ex'])==tot and not q['partial'],[q.get('partial'),tot]);ok('Skipped exercise is left out',len([e for e in q['ex'] if e['ex']==J("FORGE.D.routines.find(r=>r.id==='push').items[1].ex")])==0);J('FORGE.A.go("today")');ok('Time is an estimate and says so','About' in T('.sc') and q['min']>30,q.get('min'))
    at(15);J("FORGE.A.begin('pull');FORGE.D.active.ex.filter(e=>e.sets.length).at(-1).sets.forEach(s=>s.w=null);FORGE.D.active.ex.filter(e=>e.sets.length).at(-1).load='load';FORGE.A.finish()");A('logall');ok('A missing weight is asked for, not invented',J('FORGE.D.active!==null') and 'need' in T('.toast'),T()[:80]);J("FORGE.A.discard()")
    # settings, all optional
    J('FORGE.A.go("coach");FORGE.A.sheet("cshows")');[A('cshow:'+k) for k in('rings','streak','target','lines','short','milestones','report')];at(7);ok('Everything can be switched off',g.locator('.goal,.cl,.rs,.core').count()==0 and 'Short on time' not in T());J('FORGE.A.close();FORGE.A.go("coach")');A('con');at(7);ok('Coaching off leaves the app as it was',g.locator('.goal,.cl,.rs,.core').count()==0 and 'Start' in T('.dk'))
    # permission
    for perm,want in (('denied','Blocked in iPhone Settings'),('default','Off')):
        g=phone(init="window.__n=[];class N{static permission='%s';static async requestPermission(){N.permission=window.__ans||'denied';return N.permission}};window.Notification=N;Object.defineProperty(navigator,'serviceWorker',{value:{ready:Promise.resolve({showNotification:async(t,o)=>{window.__n.push([t,o.body])},pushManager:{getSubscription:async()=>null}}),addEventListener(){}},configurable:true})"%perm);A('start');J('FORGE.A.go("notes")');ok(f'Permission {perm}: says so',want in T(),T()[:120])
    A('nask');ok('Saying no is respected','Blocked' in T() and J('FORGE.D.coach.notify.on')==False);J("Notification.permission='default';window.__ans='granted';FORGE.render()");A('ntest');ok('Test notification is really handed over',J('window.__n.length')==1 and 'Handed to iPhone' in T());ok('Without the service it says reminders are only a preview','service not connected' in T())
    J("FORGE.D.coach.notify.on=true;FORGE.render()");ok('Upcoming list is private by default','Preview' in T() and 'bench' not in T().split('Next')[1])
    # layout
    for w,h in((320,568),(375,667),(414,896)):
        g=phone(w,h,color_scheme='dark' if w==375 else 'light');A('start');J("FORGE.A.demo('on')");g.wait_for_timeout(900)
        r=J("""(()=>{const W=innerWidth,out=[];const chk=n=>{document.querySelectorAll('#app .sc *, #app .dk *, #app .sheet *').forEach(e=>{const q=e.getBoundingClientRect();if(q.width&&q.right>W+1&&!e.closest('.chips,.cl,.wrap,.seg,svg')&&e.tagName!=='CANVAS')out.push(n+':'+(e.className||e.tagName)+':'+Math.round(q.right)+':'+(e.textContent||'').slice(0,20))})};const F=FORGE;for(const v of ['today','progress','weekv','streak','milestones','report','coach','notes','ntimes']){F.D.coach.notify.on=true;F.A.close();F.S.v=v;F.render();chk(v)}for(const s of [['targets'],['breaks'],['ms','new'],['connect'],['goal'],['height'],['cshows'],['finish'],['late'],['moveday']]){F.S.sheet=s;F.S.mf=null;try{F.render()}catch(e){out.push(s+':'+e.message)};chk(s[0])}return [...new Set(out)].slice(0,8)})()""");ok(f'Nothing cut off at {w} x {h}',r==[],r)
print('\n',len(bad),'failed',bad);sys.exit(bool(bad))
