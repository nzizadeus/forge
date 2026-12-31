"""Being held to it: late card, promise, missed day. python3 build.py --sample first"""
import os
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,c,x=''):
    print(('ok   ' if c else 'FAIL ')+n,'' if c else x);c or bad.append(n)
AT="{const R=Date,o=new R(2026,11,31,12,9).getTime()-R.now();window.Date=class extends R{constructor(...a){a.length?super(...a):super(R.now()+o+(+sessionStorage.o||0))}static now(){return R.now()+o+(+sessionStorage.o||0)}}}"
DO="r=>{const F=FORGE;F.A.begin(r);F.D.active.ex.forEach(e=>e.sets&&e.sets.forEach(q=>{if(q.w==null)q.w=20;q.r=q.r||8}));F.A.logall()}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome');c=b.new_context(viewport=dict(width=414,height=896),reduced_motion='reduce');c.add_init_script(AT);g=c.new_page();g.set_default_timeout(5000);g.on('pageerror',lambda e:(print('ERR',e),bad.append('page error')));U='file://'+os.path.abspath('out/forge-sample.html')
    def load():g.goto(U);g.wait_for_function('window.FORGE&&FORGE.ready');g.wait_for_timeout(200)
    J=g.evaluate;A=lambda a:(g.locator(f'[data-a="{a}"]').last.click(),g.wait_for_timeout(60));T=lambda s='#app':g.locator(s).first.inner_text()
    load();J("sessionStorage.o=-3*864e5");load();A('start');J("FORGE.D.week={1:'push',2:'pull',3:'recovery',4:'legs',5:'upper',6:'home',0:null}");J(DO,'push');J("sessionStorage.o=-2*864e5");J(DO,'pull');J("sessionStorage.o=-7*36e5;FORGE.A.go('progress');FORGE.A.go('today')")
    ok('Early morning: no nagging','Not done yet' not in T('.sc'));J("sessionStorage.o=0;FORGE.render()");ok('Past its time: Today says so','Not done yet' in T('.sc') and '3 days in a row end tonight' in T('.sc').replace('\u00a0',' '),T('.sc'));ok('Only one card',g.locator('.goal').count()==1)
    A('sheet:late');ok('Times to choose from',g.locator('.vw button').count()==6 and T('.vw button')=='12:30');A('vow:15.30');ok('The promise is kept in view','You said 15:30' in T('.sc') and J("FORGE.D.vows['2026-12-31']")=='15:30');J("sessionStorage.o=4*36e5;FORGE.render()");ok('And called out when it passes','Not started' in T('.sc'),T('.sc'))
    A('sheet:late');A('dropd');ok('Skipping is on the record',J("FORGE.D.answers['2026-12-31'].a")=='skip' and 'You said' not in T('.sc'));A('undrop');J("sessionStorage.o=864e5");load();ok('Next day it is put in front of you','It did not happen' in T('.sheet') and '3 days in a row ended there' in T('.sheet'),T('.sheet'));A('close') if g.locator('[data-a="close"]').count() else J("FORGE.A.close();FORGE.render()")
    load();ok('Once a day, not every time',g.locator('.sheet').count()==0);ok('But it stays on Today until answered','Thursday did not happen' in T('.sc'));A('sheet:answer');A('makeup:2026-12-31:2027-01-02');ok('Make-up day is planned',J("FORGE.D.moves['2027-01-02']")=='legs' and 'did not happen' not in T('.sc'))
    J("FORGE.D.answers={};FORGE.D.moves={};FORGE.render()");A('sheet:answer');A('wasill:2026-12-31');ok('Ill: the streak is restored',J("FORGE.D.breaks.length")==1 and '3' in T('.core b'),T('.core'));J("FORGE.D.answers={};FORGE.D.breaks=[];FORGE.render()");A('sheet:answer');A('wasskip:2026-12-31');ok('Skipped: noted, and the next one is named','Next: Upper body, today' in T() and T('.core b')=='0',T()[:200])
    J("FORGE.D.coach.on=false;FORGE.D.answers={};FORGE.render()");ok('Coaching off: silent','did not happen' not in T('.sc') and 'Not done yet' not in T('.sc'));J("FORGE.D.coach.on=true;FORGE.D.answers={'2026-12-31':{a:'skip'}};sessionStorage.o=4*864e5;FORGE.A.begin('push')");ok('One all-out set in the workout',g.locator('.ao').count()==1);J("FORGE.A.go('today')");ok('A running workout is not nagged',g.locator('.ow').count()==0)
print(len(bad),'failed',bad) if bad else print('all passed')
