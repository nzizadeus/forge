"""iOS flips an app to dark and back while it is in the background, to photograph it. Forge must not react. python3 build.py --sample first"""
import os
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,c,x=''):
    print(('ok   ' if c else 'FAIL ')+n,'' if c else x);c or bad.append(n)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for mine,other in(('light','dark'),('dark','light')):
        g=b.new_context(viewport=dict(width=414,height=896),color_scheme=mine).new_page();g.on('pageerror',lambda e:(print('ERR',e),bad.append('page error')));g.goto('file://'+os.path.abspath('out/forge-sample.html'));g.wait_for_function('window.FORGE&&FORGE.ready');J=g.evaluate
        J("FORGE.A.start();let h=false;Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});window.away=v=>{h=v;document.dispatchEvent(new Event('visibilitychange',{bubbles:true}))};window.n=0;new MutationObserver(()=>n++).observe(document.querySelector('#app'),{childList:true,attributes:true,attributeFilter:['class']})");g.wait_for_timeout(1700)
        look=lambda:J("[document.querySelector('#app').classList.contains('dark'),document.body.style.background,document.documentElement.style.background,document.querySelector('meta[name=theme-color]').content]")
        a=look();J("n=0;away(true)");g.emulate_media(color_scheme=other);J("dispatchEvent(new Event('resize'))");g.wait_for_timeout(500);ok(f'{mine}: the photo in {other} changes nothing',look()==a and J('n')==0,[a,look(),J('n')])
        J("away(false)");g.wait_for_timeout(120);first=look();g.emulate_media(color_scheme=mine);g.wait_for_timeout(900);ok(f'{mine}: back without a flash, even if iOS switches back late',first==a and look()==a and J('n')==0,[first,look(),J('n')])
        J("away(true)");g.emulate_media(color_scheme=other);J("away(false)");g.wait_for_timeout(900);ok(f'{mine}: a real change while away is picked up',look()[0]==(other=='dark'),look());g.emulate_media(color_scheme=mine);g.wait_for_timeout(700);ok(f'{mine}: and a change while open',look()==a,look())
print(len(bad),'failed',bad) if bad else print('all passed')
