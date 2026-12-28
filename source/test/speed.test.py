"""Faster paths must give the same answers; artwork settles and survives a graphics reset. python3 build.py --sample first."""
import os,sys
from playwright.sync_api import sync_playwright
sys.path.insert(0,'test');bad=[]
YEAR=[l for l in open('test/perf.py') if l.startswith('YEAR=')][0][5:].strip().strip('"')
def ok(n,c,x=''):
    print(('ok   ' if c else 'FAIL ')+n,x if not c else '');c or bad.append(n)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    c=b.new_context(viewport=dict(width=414,height=896));c.add_init_script("const o=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){const r=o.call(this,t,...a);if(t==='webgl')window.__gl=r;return r}")
    g=c.new_page();g.on('pageerror',lambda e:(print('ERR',e),bad.append('error')));g.goto('file://'+os.path.abspath('out/forge-sample.html'));g.wait_for_function('window.FORGE&&FORGE.ready');g.evaluate("FORGE.A.start();FORGE.A.demo('on')");g.wait_for_timeout(1200);J=g.evaluate
    J(YEAR);r=J("""(()=>{const {bests,recordsIn}=FORGE.t,D=FORGE.D,m=new Map();D.sessions.forEach(s=>recordsIn(D,s).forEach(q=>m.set(q.ex,{...q,date:s.date,sid:s.id})));const k=a=>JSON.stringify([...a].sort((x,y)=>x.ex<y.ex?-1:1)),a=k(m.values()),b=k(bests());return [a===b,m.size,a.slice(0,200),b.slice(0,200)]})()""");ok('Records are identical to the slow way',r[0] and r[1]>5,r)
    J("(()=>{const ok=e=>!e.load&&!e.cardio&&e.sets.some(q=>q.kind==='work'&&q.w>5),s=FORGE.D.sessions.filter(s=>s.ex.some(ok)).at(-1),e=s.ex.find(e=>!e.load&&e.sets.some(q=>q.kind==='work'&&q.w>5)),q=e.sets.find(q=>q.kind==='work');q.w=300;q.ok=1;s.u=Date.now()})()");ok('A changed workout refreshes them',J("FORGE.t.bests().some(b=>b.w===300)"))
    J("FORGE.A.go('history')");n=g.locator('.sc .row').count();g.locator('[data-a="all"]').click();ok('Long lists load 60, then all',n==60 and g.locator('.sc .row').count()>200,n)
    fr="new Promise(r=>{let n=0;const o=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(...a){n++;return o.apply(this,a)};setTimeout(()=>{CanvasRenderingContext2D.prototype.drawImage=o;r(n)},1000)})"
    J("FORGE.S.sid=FORGE.D.sessions.at(-1).id;FORGE.S.v='complete';FORGE.render()");g.wait_for_timeout(1000);a=J(fr);g.wait_for_timeout(13500);z=J(fr);ok('Artwork moves, then stops',a>3 and z==0,[a,z]);g.screenshot(path='png/settled.png')
    lum="(()=>{const c=document.querySelector('.sc canvas, canvas'),x=document.createElement('canvas');x.width=x.height=20;const t=x.getContext('2d');t.drawImage(c,0,0,20,20);const d=t.getImageData(0,0,20,20).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i];return Math.round(s/400)})()"
    l0=J(lum);J("window.__x=__gl.getExtension('WEBGL_lose_context');__x.loseContext()");g.wait_for_timeout(300);J("FORGE.render()");g.wait_for_timeout(300);l1=J(lum);J("__x.restoreContext()");g.wait_for_timeout(900);l2=J(lum);ok('Artwork comes back after a graphics reset',l0>20 and abs(l2-l0)<25,[l0,l1,l2])
    J("FORGE.S.v='today';FORGE.render()");ok('No old spelling on screen',not any('FORGE' in J(f"FORGE.S.sheet=null;FORGE.S.v='{v}';FORGE.render(),document.getElementById('app').innerText") for v in('today','progress','library','settings','coach','notes','report','programs','streak')))
print(len(bad),'failed',bad);sys.exit(bool(bad))
