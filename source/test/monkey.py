"""Random taps through the whole app; any script error or broken number is a bug. python3 build.py --sample first."""
import os,sys,random
from playwright.sync_api import sync_playwright
seeds=[int(x) for x in sys.argv[1:]] or [1,2,3,4];bad={}
JS="""(seed)=>{let a=seed*7919+13;const R=()=>(a=(a*48271)%2147483647)/2147483647,F=FORGE,log=[],bad=[],skip=/^(erase|demo|snap|doimp|go:photos|nask|ntest|nfar|nconnect|nstop|sheet:erase|sheet:snaps|sheet:pic)/;window.addEventListener('error',e=>bad.push([log.slice(-6).join(' > '),e.message]));const oe=console.error;
for(let i=0;i<1500;i++){const L=[...document.querySelectorAll('#app [data-a]')].filter(e=>!e.disabled&&!skip.test(e.dataset.a)&&!e.matches('.dim'));if(!L.length){bad.push([log.slice(-6).join(' > '),'dead end on '+F.S.v]);F.S.v='today';F.S.sheet=null;F.render();continue}
 const top=document.querySelector('.sheet'),P=top?L.filter(e=>top.contains(e)):L;const el=(P.length?P:L)[Math.floor(R()*(P.length?P:L).length)];log.push(el.dataset.a);
 if(R()<.25){const I=[...document.querySelectorAll('.sheet input:not([type=file]),.sheet textarea,.sheet select')];const f=I[Math.floor(R()*I.length)];if(f&&f.tagName!=='SELECT'){const v=f.type==='date'?['2026-12-30','','2027-02-01'][Math.floor(R()*3)]:f.type==='time'?'06:10':['','0','12','7,5','-3','abc','999999','<b>x'][Math.floor(R()*8)];f.value=v;f.dispatchEvent(new Event('input',{bubbles:true}));f.dispatchEvent(new Event('change',{bubbles:true}))}}
 try{el.click()}catch(e){bad.push([log.slice(-6).join(' > '),e.message])}
 if(R()<.03){F.shift((F._s=(F._s||0)+Math.floor(R()*3)*864e5+36e5));document.dispatchEvent(new Event('visibilitychange',{bubbles:true}))}
 const t=document.getElementById('app').textContent;const m=/(NaN|undefined|Infinity|\\[object|null )/.exec(t);if(m)bad.push([log.slice(-6).join(' > '),m[0]+' on '+F.S.v+' '+(F.S.sheet||'')+': '+t.slice(Math.max(0,m.index-50),m.index+20)]);if(!document.querySelector('.sc,.full'))bad.push([log.slice(-6).join(' > '),'blank '+F.S.v]);if(document.querySelector('#app b x,#app [data-a] b:empty'))0;}
return bad}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for s in seeds:
        g=b.new_context(viewport=dict(width=414,height=896),reduced_motion='reduce').new_page();g.on('pageerror',lambda e:bad.setdefault('page: '+str(e)[:200],'seed'));g.goto('file://'+os.path.abspath('out/forge-sample.html'));g.wait_for_function('window.FORGE&&FORGE.ready');g.evaluate("FORGE.A.start()")
        if s%2:g.evaluate("FORGE.A.demo('on')");g.wait_for_timeout(1000)
        for w,m in g.evaluate(JS,s):bad.setdefault(m[:170],w)
        g.context.close()
for m,w in bad.items():print('BUG',m,'\n    after',w[:260])
print(len(bad),'kinds of problem in',len(seeds)*1500,'taps')
