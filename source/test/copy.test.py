"""The online copy, against the real service. python3 build.py --sample first. Needs miniflare in $TOOLS."""
import os,json,subprocess,threading,functools,http.server
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,c,x=''):
    print(('ok   ' if c else 'FAIL ')+n,'' if c else x);c or bad.append(n)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='out'));threading.Thread(target=srv.serve_forever,daemon=True).start()
O=f'http://127.0.0.1:{srv.server_port}';P=8799;SV=f'http://127.0.0.1:{P}'
w=subprocess.Popen(['node','test/serve-worker.mjs',str(P),O],stdout=subprocess.PIPE,text=True);assert w.stdout.readline().strip()=='ready'
LOG="(()=>{const s=FORGE.D.active;s.ex.forEach(e=>e.sets&&e.sets.forEach(q=>{if(q.w==null)q.w=20;q.r=q.r||8}));FORGE.A.logall()})()"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    def phone(js=''):
        c=b.new_context(viewport=dict(width=414,height=896),reduced_motion='reduce',permissions=['clipboard-read','clipboard-write']);js and c.add_init_script(js);g=c.new_page();g.set_default_timeout(6000);g.on('pageerror',lambda e:(print('  ERR',e),bad.append('page error')));g.goto(O+'/forge-sample.html');g.wait_for_function('window.FORGE&&FORGE.ready');return g
    A=lambda g,a:(g.locator(f'[data-a="{a}"]').first.click(),g.wait_for_timeout(60))
    T=lambda g,s='#app':g.locator(s).first.inner_text().replace('\n',' | ')
    def wait(g,js,ms=8000):
        try:g.wait_for_function(js,timeout=ms);return True
        except Exception:return False
    sess=lambda g:g.evaluate("JSON.stringify(FORGE.D.sessions.map(s=>s.id+s.ex.length).sort())")
    g=phone();sent=[];g.on('request',lambda r:'/copy/' in r.url and sent.append(r.post_data or ''))
    A(g,'start');g.evaluate("FORGE.A.begin('push')");g.evaluate(LOG);g.evaluate("FORGE.A.go('today')")
    ok('Today offers to protect the training','Protect your training' in T(g))
    A(g,'sheet:cloud');g.fill('#ku',SV);g.fill('#kc','wrong-code');A(g,'cloudon');ok('Wrong setup code is explained',wait(g,"document.body.innerText.includes('Wrong setup code')") and not g.evaluate('FORGE.Cloud.ready()'))
    ok('Codes stay out of the draft','wrong-code' not in (g.evaluate("localStorage.getItem('forge-ui')||''")))
    g.fill('#kc','setup-code-1');A(g,'cloudon');ok('Turned on, and the recovery code is shown',wait(g,"!!document.querySelector('.rcd')"),T(g))
    ok('The code must be copied before it can be ticked off',g.locator('[data-a=rkept]').is_disabled());A(g,'rcopy');code=g.evaluate('navigator.clipboard.readText()');A(g,'rkept');ok('Code has the address and 28 letters',code.startswith(SV) and len(code.split('/')[-1].replace('-',''))==28,code)
    ok('Nothing readable is sent',sent and not any(x in s for s in sent for x in('push','sessions','bench',code.split('/')[-1])));ok('The nudge is gone','Protect' not in T(g) and 'recovery code' not in T(g))
    # changes follow by themselves
    n=len(sent);g.evaluate("FORGE.A.go('today')");g.evaluate("FORGE.D.weights.push({id:'w1',u:Date.now(),date:'2027-01-01',kg:80});FORGE.A.theme('dark')");at=g.evaluate('FORGE.Cloud.at');ok('A change is saved by itself',wait(g,f'FORGE.Cloud.at>{at}') and len(sent)>n)
    n=len([s for s in sent if '"data"' in s]);g.reload();g.wait_for_function('window.FORGE&&FORGE.ready');g.wait_for_timeout(5000);ok('Opening again uploads nothing new',len([s for s in sent if '"data"' in s])==n and g.evaluate('FORGE.Cloud.state')=='on',[n,len(sent)])
    at=g.evaluate('FORGE.Cloud.at');g.evaluate("FORGE.A.theme('light');FORGE.A.theme('dark')");ok('Saving still works after opening with nothing new',wait(g,f'FORGE.Cloud.at>{at}'))
    # lost phone
    h=phone();A(h,'sheet:recover');typo=code[:-1]+('0' if code[-1]!='0' else '4');bad1=code[:-6]+('A' if code[-6]!='A' else 'B')+code[-5:]
    h.fill('#rk',bad1);A(h,'recover');ok('A mistyped code is caught before anything is sent','wrong' in T(h),T(h));h.fill('#rk',' '+code.lower().replace('1','l',0)+' ');A(h,'recover')
    ok('New phone gets everything back',wait(h,"FORGE.S.v==='today'&&FORGE.D.sessions.length===1") and sess(h)==sess(g) and h.evaluate("FORGE.D.weights.some(w=>w.kg===80)&&FORGE.D.settings.theme==='dark'"),T(h)[:200])
    ok('It does not ask to save the code again','recovery code' not in T(h))
    # both phones change things
    h.wait_for_timeout(5000);h.evaluate("FORGE.shift(864e5);FORGE.A.begin('pull')");h.evaluate(LOG);h.evaluate("FORGE.Cloud.now(FORGE.D)");g.evaluate("FORGE.shift(2*864e5);FORGE.A.begin('legs')");g.evaluate(LOG);g.evaluate("FORGE.Cloud.now(FORGE.D)")
    ok('Two phones at once: nothing is lost',g.evaluate('FORGE.D.sessions.length')==3 and g.evaluate("FORGE.Cloud.state")=='on',[g.evaluate('FORGE.D.sessions.length'),g.evaluate('FORGE.Cloud.err')])
    h.reload();ok('The other phone catches up on opening',wait(h,'window.FORGE&&FORGE.ready&&FORGE.D.sessions.length===3') and sess(h)==sess(g))
    d=h.evaluate("(()=>{const s=FORGE.D.sessions[1];FORGE.D.del[s.id]=Date.now();FORGE.D.sessions.splice(1,1);FORGE.A.theme('light');return s.id})()");h.evaluate("FORGE.Cloud.now(FORGE.D)");g.reload();ok('A deleted workout stays deleted on both',wait(g,"window.FORGE&&FORGE.ready&&FORGE.D.sessions.length===2"),g.evaluate('FORGE.D.sessions.length'))
    # no connection
    g.wait_for_timeout(4500);g.context.set_offline(True);g.evaluate("FORGE.shift(4*864e5);FORGE.A.begin('upper')");g.evaluate(LOG);g.evaluate("FORGE.Cloud.now(FORGE.D)");ok('Without a connection it says so and keeps working',g.evaluate('FORGE.Cloud.state')=='fail' and 'connection' in g.evaluate('FORGE.Cloud.err') and g.evaluate('FORGE.D.sessions.length')==3)
    g.context.set_offline(False);ok('Back online, it saves by itself',wait(g,"FORGE.Cloud.state==='on'"),g.evaluate('FORGE.Cloud.err'))
    # storage wiped but the key kept: an empty app must never replace a good copy
    g.evaluate("(async()=>{localStorage.removeItem('forge-state');await new Promise(r=>{const q=indexedDB.open('forge');q.onsuccess=()=>{const t=q.result.transaction('kv','readwrite');t.objectStore('kv').clear();t.oncomplete=r}})})()");g.evaluate("window.dispatchEvent=()=>{};Object.defineProperty(document,'hidden',{get:()=>false})");
    c=g.context;st=g.evaluate("localStorage.getItem('forge-copy')");g.close();k=phone(f"localStorage.getItem('forge-copy')||localStorage.setItem('forge-copy',{json.dumps(st)})");ok('An emptied phone is refilled, not copied over',wait(k,'FORGE.D.sessions.length===3'),k.evaluate('[FORGE.D.sessions.length,FORGE.Cloud.state]'))
    # earlier copies, switching off, erasing
    k.evaluate("FORGE.A.go('settings')");A(k,'sheet:cloud');ok('Settings shows when it was last saved','Last saved' in T(k,'.sheet'),T(k,'.sheet'));A(k,'odays');ok('Earlier copies are listed',wait(k,"document.querySelectorAll('[data-a^=\"oday:\"]').length>0"));k.locator('[data-a^="oday:"]').first.click();ok('One can be looked at before restoring',wait(k,"document.querySelector('.sheet')&&document.querySelector('.sheet').innerText.includes('Restore this backup')"));A(k,'close')
    A(k,'sheet:cloud');A(k,'cloudt');ok('It can be switched off',k.evaluate('FORGE.Cloud.state')=='off');A(k,'cloudt') if k.locator('.sheet').count() else (A(k,'sheet:cloud'),A(k,'cloudt'));ok('And on again',wait(k,"FORGE.Cloud.state==='on'"))
    k.evaluate("FORGE.A.demo('on')");k.wait_for_timeout(600);k.evaluate("FORGE.A.theme('dark')");k.wait_for_timeout(5000);ok('Sample data never goes online',k.evaluate('FORGE.Cloud.state')=='off');k.evaluate("FORGE.A.demo('off')");k.wait_for_timeout(1500);h.reload();h.wait_for_function('window.FORGE&&FORGE.ready');h.wait_for_timeout(1500);ok('The real copy is untouched',h.evaluate('FORGE.D.sessions.length')==3)
    k.evaluate("FORGE.S.sheet=['erase'];FORGE.render()");k.fill('#er','ERASE');A(k,'erase!');k.wait_for_timeout(1500);h2=phone();A(h2,'sheet:recover');h2.fill('#rk',code);A(h2,'recover');ok('Erase also removes the online copy',wait(h2,"document.body.innerText.includes('No online copy for this code')"),T(h2))
finally:w.terminate()
print(len(bad),'failed',bad) if bad else print('all passed')
