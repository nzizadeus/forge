"""Swipe from the left edge to go back. python3 build.py --sample first"""
import os,sys
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,c,x=''):
    print(('ok   ' if c else 'FAIL ')+n,'' if c else x);c or bad.append(n)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    c=b.new_context(viewport=dict(width=414,height=896),device_scale_factor=2,has_touch=True,is_mobile=True,color_scheme='dark');g=c.new_page();g.set_default_timeout(5000);g.on('pageerror',lambda e:(print('ERR',e),bad.append('page error')));g.goto('file://'+os.path.abspath('out/forge-sample.html'));g.wait_for_function('window.FORGE&&FORGE.ready');J=g.evaluate;cd=c.new_cdp_session(g);cd.send('Page.resetNavigationHistory') # like the installed app: no earlier page
    T=lambda t,x=0,y=0:cd.send('Input.dispatchTouchEvent',dict(type=t,touchPoints=[] if t in('touchEnd','touchCancel') else [dict(x=x,y=y)]))
    def drag(x0,x1,y0=450,y1=None,n=8,gap=16,end='touchEnd',stop=None,hold=0):
        y1=y0 if y1 is None else y1;T('touchStart',x0,y0)
        for i in range(1,n+1):T('touchMove',x0+(x1-x0)*i/n,y0+(y1-y0)*i/n);g.wait_for_timeout(gap)
        if hold:g.wait_for_timeout(hold)
        if stop:g.screenshot(path=stop)
        T(end);g.wait_for_timeout(480)
    V=lambda:J('FORGE.S.v');clean=lambda:J("!document.querySelector('.under')&&!document.querySelector('.swp')&&[...document.querySelectorAll('#app>*')].every(e=>!e.style.transform)")
    J("FORGE.A.start();FORGE.A.demo('on')");g.wait_for_timeout(1500);J("FORGE.S.toast=null;FORGE.S.sheet=null;FORGE.A.go('library')");lib=J("document.querySelector('.sc').innerText")
    J("FORGE.A.folder('gym')");g.wait_for_timeout(700);drag(6,300,stop=os.environ.get('SHOT') and '/tmp/w0.png');ok('A drag across goes back',V()=='library' and J("document.querySelector('.sc').innerText")==lib,V());ok('Nothing is left behind',clean())
    J("FORGE.A.folder('gym')");drag(6,110,n=3,gap=8);ok('A quick flick goes back',V()=='library',V())
    J("FORGE.A.folder('gym')");drag(6,120,n=12,gap=20,hold=200);ok('A short slow drag stays',V()=='folder' and clean(),V());drag(6,300,end='touchCancel');ok('An interrupted swipe stays',V()=='folder' and clean(),V())
    T('touchStart',6,450);[T('touchMove',x,450) for x in(40,150,300,200,60)];g.wait_for_timeout(30);T('touchEnd');g.wait_for_timeout(450);ok('Changing your mind stays',V()=='folder' and clean(),V())
    drag(60,340);ok('Only from the edge',V()=='folder',V());drag(8,20,700,250);ok('Scrolling at the edge still scrolls',V()=='folder' and clean())
    J("FORGE.A.go('library')");drag(6,320);ok('Nothing to go back to on a main page',V()=='library' and clean())
    J("FORGE.A.go('progress');FORGE.A.go('history')");J("document.querySelector('.sc').scrollTop=300");J("FORGE.A.ses(FORGE.D.sessions[5].id)");drag(6,300);ok('The list is where you left it',V()=='history' and J("document.querySelector('.sc').scrollTop")==300,[V(),J("document.querySelector('.sc').scrollTop")]);drag(6,300);ok('And back again, step by step',V()=='progress',V())
    J("FORGE.A.edit('push')");g.fill('#edname','Changed');drag(6,300);ok('Unsaved changes are asked about first',V()=='editor' and J('FORGE.S.sheet&&FORGE.S.sheet[0]')=='leave' and J('FORGE.S.ed.name')=='Changed',[V(),J('FORGE.S.sheet')]);drag(6,300);ok('An open sheet is not swiped away',J('FORGE.S.sheet&&FORGE.S.sheet[0]')=='leave');J("FORGE.S.sheet=null;FORGE.S.ed=null;FORGE.A.go('today')")
    J("FORGE.A.begin('push')");n=J("JSON.stringify(FORGE.D.active)");g.wait_for_timeout(500);drag(6,300,stop=os.environ.get('SHOT') and '/tmp/w1.png');ok('A running workout is kept',V()=='today' and J("JSON.stringify(FORGE.D.active)")==n,V())
    J("FORGE.A.go('active')");T('touchStart',6,450);[T('touchMove',x,450) for x in(40,150,300)];J("FORGE.render()");T('touchMove',320,450);T('touchEnd');g.wait_for_timeout(450);ok('A redraw during the swipe does no harm',V()=='active' and clean(),V());drag(6,300);ok('And the next swipe works',V()=='today',V())
    J("FORGE.S.v='complete';FORGE.S.sid=FORGE.D.sessions.at(-1).id;FORGE.render()");drag(6,300);ok('The finish screen is not swiped away',V()=='complete')
    J("FORGE.A.go('today')")
    for v in('settings','weights','strength','skills','body','programs','week','equip','timer','notes','rings'):
        if not J(f"(()=>{{try{{FORGE.A.go('progress');FORGE.A.go('{v}');return true}}catch(e){{FORGE.S.v='progress';FORGE.render();return false}}}})()"):continue
        drag(6,320,n=5);ok(f'Back from {v}',V()=='progress' and clean(),V())
print(len(bad),'failed',bad) if bad else print('all passed')
