"""Opening: fresh start plays it and lands on Today; unfinished work does not. python3 build.py --sample first."""
import os,sys
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,c,x=''):
    print(('ok   ' if c else 'FAIL ')+n,x if not c else '');c or bad.append(n)
vis=lambda h:"Object.defineProperty(document,'hidden',{value:%s,configurable:true});document.dispatchEvent(new Event('visibilitychange',{bubbles:true}))"%h
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    def run(js,away=None):
        g=b.new_context(viewport=dict(width=414,height=848)).new_page();g.on('pageerror',lambda e:(print('ERR',e),bad.append('error')));g.goto('file://'+os.path.abspath('out/forge-sample.html'));R=lambda:g.wait_for_function('window.FORGE&&FORGE.ready');R();g.evaluate('FORGE.A.start();FORGE.D.reported=[]');g.evaluate(js) if js else 0;g.wait_for_timeout(150)
        if away is None:g.evaluate(vis('true')+";dispatchEvent(new Event('pagehide'))");g.reload();R()
        else:
            g.evaluate(vis('true'));g.evaluate(f"(()=>{{const n=Date.now;Date.now=()=>n()+{away}*6e4}})()");g.evaluate(vis('false'))
        r=g.evaluate("[FORGE.S.v,!!document.querySelector('.spl'),FORGE.S.sheet&&FORGE.S.sheet[0]]");
        if r[1]:g.wait_for_timeout(2900);r.append(g.evaluate("!document.querySelector('.spl')"))
        g.context.close();return r
    for v in('progress','library','settings','streak'):r=run(f"FORGE.A.go('{v}')");ok(f'Closed on {v}: opening, then Today',r==['today',True,None,True],r)
    r=run("FORGE.A.go('progress');FORGE.A.sheet('weight')");ok('An untouched sheet does not come back',r[:3]==['today',True,None],r)
    r=run("FORGE.A.edit('push')");ok('An unchanged routine does not come back',r[:2]==['today',True],r)
    r=run("FORGE.A.edit('push');FORGE.A.eds(1,'sets',1)");ok('An edited routine does',r[:2]==['editor',False],r)
    r=run("FORGE.A.begin('push');FORGE.A.log(0,0)");ok('A workout in progress does, with no opening',r[:2]==['active',False],r)
    r=run("FORGE.A.go('progress')",1);ok('One minute away: same page',r[:2]==['progress',False],r)
    r=run("FORGE.A.go('progress')",15);ok('Fifteen minutes away: opening, then Today',r==['today',True,None,True],r)
    r=run("FORGE.A.begin('push')",15);ok('Fifteen minutes away in a workout: stays',r[:2]==['active',False],r)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome');c=b.new_context(viewport=dict(width=414,height=896));g=c.new_page();U='file://'+os.path.abspath('out/forge-sample.html');g.goto(U);g.wait_for_function('window.FORGE&&FORGE.ready');g.evaluate('FORGE.A.start();FORGE.D.reported=[]');g.wait_for_timeout(200)
    c.add_init_script("window.__p=[];const f=()=>{const a=document.getElementById('app');if(a&&a.firstChild){const r=a.getBoundingClientRect(),s=document.querySelector('.bar'),q=s&&s.getBoundingClientRect(),z=document.querySelector('.spl');__p.push([Math.round(r.top),Math.round(r.height),q?Math.round(q.top):-1,z?(z.classList.contains('bye')?'fading':'opening'):'open'])}requestAnimationFrame(f)};requestAnimationFrame(f)");g.goto('about:blank');g.goto(U);g.wait_for_timeout(4500);q=g.evaluate('__p');ks={x[3] for x in q};pos={tuple(x[:3]) for x in q}
    ok('Nothing moves while the app opens',len(pos)==1 and ks=={'opening','fading','open'},[pos,ks])
    leave=vis('true');back=vis('false')
    g.evaluate("FORGE.A.go('progress')");g.evaluate("document.querySelector('.sc').dataset.keep=1");g.evaluate(leave);g.wait_for_timeout(300);g.evaluate(back);g.wait_for_timeout(900);ok('Quick switch: the same screen stays, nothing is rebuilt',g.evaluate("document.querySelector('.sc').dataset.keep==='1'"))
    g.evaluate(leave);g.evaluate("(()=>{const n=Date.now;Date.now=()=>n()+3*6e4})()");g.evaluate(back);ok('After a few minutes it refreshes',g.evaluate("document.querySelector('.sc').dataset.keep!=='1'"))
    g.evaluate("FORGE.A.go('today')");d0=g.evaluate("document.querySelector('.lab').textContent");g.evaluate(leave);g.evaluate("FORGE.shift(864e5)");g.evaluate("document.querySelector('.sc').dataset.keep=1");g.evaluate(back);ok('Past midnight it shows the new day',g.evaluate("document.querySelector('.sc').dataset.keep!=='1'") and g.evaluate("document.querySelector('.lab').textContent")!=d0)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome');c=b.new_context(viewport=dict(width=414,height=896),has_touch=True);g=c.new_page();g.on('pageerror',lambda e:(print('ERR',e),bad.append('error')));U='file://'+os.path.abspath('out/forge-sample.html');go=lambda:(g.goto('about:blank'),g.goto(U),g.wait_for_function('window.FORGE&&FORGE.ready'));go();g.evaluate('FORGE.A.start();FORGE.D.reported=[]');g.wait_for_timeout(200)
    c.add_init_script("window.__b=[];const f=()=>{if(document.querySelector('.spl'))__b.push(getComputedStyle(document.body).backgroundColor);requestAnimationFrame(f)};requestAnimationFrame(f)")
    go();g.wait_for_timeout(1400);q=g.evaluate('__b');ok('The strip behind the clock starts black and warms up with the artwork',q[0]=='rgb(0, 0, 0)' and q[-1]!='rgb(0, 0, 0)' and len(set(q))>3,[q[0],q[-1],len(set(q))])
    go();g.evaluate("document.querySelector('.spl').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");g.wait_for_timeout(150);ok('A swipe to leave does not cut the opening',g.locator('.spl:not(.skip)').count()==1)
    g.locator('.spl').click();g.wait_for_timeout(700);ok('A tap skips it with a fade',g.locator('.spl').count()==0)
    # the finish, its parts, and the trophy at the end
    J=g.evaluate;J("(()=>{const p=FORGE.D.programs.find(p=>p.status==='on');p.start=new Date().toLocaleDateString('en-CA');p.days=null;p.n=10;FORGE.D.reported=[];FORGE.D.sessions=[]})()")
    def go2(k):
        J(f"FORGE.shift({k}*864e5);FORGE.A.begin('push');FORGE.D.active.ex.forEach(e=>e.sets&&e.sets.forEach(q=>{{if(q.w==null)q.w=20;q.r=q.r||8}}));FORGE.A.logall()");return J("[FORGE.S.v,document.querySelector('.hd').textContent,FORGE.S.won||'']")
    r=go2(0);tx=g.locator('.lit').inner_text();ok('First workout lays brick 1, cardio is shown',r[:2]==['complete','Brick 1 of 10'] and 'Cardio' in tx and 'Exercises' in tx,[r,tx]);b=J("[document.querySelector('.ft').getBoundingClientRect().bottom,innerHeight]");ok('Everything fits on the screen',b[0]<=b[1],b)
    ok('A first session is never gold',J("document.querySelector('.fs .go')===null"))
    J("(()=>{FORGE.shift(864e5);FORGE.A.begin('push');FORGE.D.active.ex.forEach((e,x)=>e.sets&&e.sets.forEach(q=>{if(q.w==null)q.w=20;q.r=q.r||8;if(x===1)q.w+=5}));FORGE.A.logall()})()");tx=g.locator('.lit').inner_text();ok('A new best turns the brick gold and says why','Gold. Your best' in tx and 'New best' in tx,tx)
    sid=J('FORGE.S.sid');J("FORGE.A.go('programs')");ok('Only that brick is gold in the wall',g.locator('canvas[data-core=wall]').first.get_attribute('data-gold')=='1',g.locator('canvas[data-core=wall]').first.get_attribute('data-gold'));J(f"FORGE.A.ses('{sid}')");ok('The workout marks the record','New best' in g.locator('.sc').inner_text() and '+5 kg' in g.locator('.sc').inner_text())
    J("(()=>{FORGE.shift(2*864e5);FORGE.A.begin('push');FORGE.D.active.ex.forEach((e,x)=>e.sets&&e.sets.forEach(q=>{if(q.w==null)q.w=20;if(q.w)q.r=(q.r||8)+1}));FORGE.A.logall()})()");tx=g.locator('.lit').inner_text();print('    ',tx.replace(chr(10),' | '))
    J("FORGE.A.go('programs')");ok('One more rep with the same weight is progress, not gold',g.locator('canvas[data-core=wall]').first.get_attribute('data-gold').split(',')[0]=='1' and J("FORGE.t.recordsIn(FORGE.D,FORGE.D.sessions.at(-1)).every(q=>q.type==='weight'||q.w==null)"))
    for k in range(3,10):r=go2(k)
    ok('The last brick finishes the wall',r[1]=='Brick 10 of 10' and r[2]!='',r);g.locator('[data-a="findone"]').click();ok('Then the trophy',J('FORGE.S.v')=='won' and 'You built this.' in g.locator('.lit').inner_text())
    g.locator('[data-a="nextc"]').click();g.locator('[data-a="mkc:w:50"]').click();ok('Next challenge is one tap away',J("FORGE.D.programs.at(-1).name")=='50 workouts' and J("FORGE.D.programs.at(-1).status")=='on');t=g.locator('.sc').inner_text();ok('Trophy shelf shows the finished one','Trophies' in t and '10 workouts' in t,t)
    g.locator('.tro button').first.click();g.wait_for_timeout(300);g.locator('canvas[data-core=wall]').click(position=dict(x=120,y=265));ok('Tapping a brick opens its workout',J('FORGE.S.v')=='session')
print(len(bad),'failed',bad);sys.exit(bool(bad))
