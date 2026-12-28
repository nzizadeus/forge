"""Timings on a slowed processor with a year of invented training. python3 build.py --sample first."""
import os,json,sys
from playwright.sync_api import sync_playwright
YEAR="""(()=>{const F=FORGE,D=F.D,S0=D.sessions.slice(),D0=new Date();let out=[],n=0;for(let w=0;w<11;w++)for(const s of S0){const c=JSON.parse(JSON.stringify(s)),k=(w+1)*35*864e5;c.id='y'+(n++);c.t0-=k;c.t1-=k;c.date=new Date(+new Date(c.date+'T12:00')-k).toLocaleDateString('en-CA');out.push(c)}D.sessions=[...out,...S0].sort((a,b)=>a.t0-b.t0);for(let i=0;i<300;i++){D.weights.push({id:'yw'+i,u:1,date:new Date(Date.now()-(40+i)*864e5).toLocaleDateString('en-CA'),kg:93})}document.dispatchEvent(new Event('visibilitychange',{bubbles:true}));F.Store.save();return [D.sessions.length,JSON.stringify(D).length]})()"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info','--js-flags=--expose-gc'])
    c=b.new_context(viewport=dict(width=414,height=896),device_scale_factor=2);g=c.new_page();g.on('pageerror',lambda e:print('ERR',e));g.goto('file://'+os.path.abspath('out/forge-sample.html'));g.wait_for_function('window.FORGE&&FORGE.ready');g.evaluate("FORGE.A.start();FORGE.A.demo('on')");g.wait_for_timeout(1200)
    print('sessions, bytes',g.evaluate(YEAR));d=c.new_cdp_session(g);d.send('Emulation.setCPUThrottlingRate',{'rate':4})
    m=lambda js,n=7:g.evaluate("([js,n])=>{const f=new Function(js),t=[];for(let i=0;i<n;i++){const a=performance.now();f();document.body.offsetHeight;t.push(performance.now()-a)}t.sort((a,b)=>a-b);return [+t[n>>1].toFixed(0),+t[n-1].toFixed(0)]}",[js,n])
    print('draw, ms (typical, worst), processor slowed 4x')
    for v in('today','library','progress','streak','weekv','history','strength','skills','body','milestones','report','coach','notes','settings','weights','photos'):print('  %-10s'%v,m(f"FORGE.S.sheet=null;FORGE.S.v='{v}';FORGE.render()"))
    g.evaluate("FORGE.S.ex='bench';FORGE.S.v='detail'");print('   detail   ',m("FORGE.S.ex='bench';FORGE.S.v='detail';FORGE.render()"))
    g.evaluate("FORGE.A.begin('upper')");print('   workout  ',m("FORGE.render()"));print('   log a set',m("(()=>{const s=FORGE.D.active;const i=s.ex.findIndex(e=>e.sets.some(q=>!q.ok));FORGE.A.log(i,s.ex[i].sets.findIndex(q=>!q.ok))})()",6));print('   save     ',m("FORGE.Store.save()"));print('   finish   ',m("FORGE.A.logall()",1));print('   open tick',m("document.dispatchEvent(new Event('visibilitychange',{bubbles:true}))"))
    print('   reminders',m("FORGE.notePlan(FORGE.D,Date.now())"))
    d.send('Emulation.setCPUThrottlingRate',{'rate':1});d.send('Performance.enable')
    def cpu():return {x['name']:x['value'] for x in d.send('Performance.getMetrics')['metrics']}
    for v in('today','progress','active','complete','library'):
        g.evaluate(f"FORGE.S.sheet=null;FORGE.S.v='{v}';FORGE.render()") if v!='active' else g.evaluate("FORGE.A.begin('push')");g.wait_for_timeout(1500);a=cpu();g.wait_for_timeout(3000);z=cpu();print('  idle load %-9s script %.1f%% total %.1f%%'%(v,(z['ScriptDuration']-a['ScriptDuration'])/3*100,(z['TaskDuration']-a['TaskDuration'])/3*100))
        if v=='active':g.evaluate("FORGE.A.discard()")
    d.send('HeapProfiler.collectGarbage');a=cpu()
    g.evaluate("(async()=>{const V=['today','progress','library','history','streak','settings','body'];for(let i=0;i<700;i++){FORGE.S.v=V[i%7];FORGE.render();if(i%50==0)await new Promise(r=>setTimeout(r,20))}})()");g.wait_for_timeout(500);g.evaluate("FORGE.S.v='today';FORGE.render()");g.wait_for_timeout(800);d.send('HeapProfiler.collectGarbage');z=cpu();print('memory after 700 page changes: %.1f to %.1f MB, nodes %d to %d, listeners %d to %d'%(a['JSHeapUsedSize']/1e6,z['JSHeapUsedSize']/1e6,a['Nodes'],z['Nodes'],a['JSEventListeners'],z['JSEventListeners']))
    g2=c.new_page();e=c.new_cdp_session(g2);e.send('Emulation.setCPUThrottlingRate',{'rate':4});g2.goto('file://'+os.path.abspath('out/forge-sample.html'));g2.wait_for_function('window.FORGE&&FORGE.ready');print('start to ready, ms, slowed 4x:',g2.evaluate('Math.round(performance.now())'))
