"""Leaving the app, or iOS closing it, must not lose anything typed."""
import sys
from playwright.sync_api import sync_playwright
F="file://"+__import__("os").path.abspath("out/forge-sample.html")
HIDE="Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange',{bubbles:true}));dispatchEvent(new Event('pagehide'))"
SHOW="Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange',{bubbles:true}))"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for how in('return','reload'):
        for what in('cardio','note','session','routine','weight','rename'):
            c=b.new_context(viewport=dict(width=414,height=848),reduced_motion='reduce');g=c.new_page();g.set_default_timeout(5000);g.on('pageerror',lambda e:print('ERR',e));g.goto(F);R=lambda:g.wait_for_function('window.FORGE&&FORGE.ready');R();J=g.evaluate;J("FORGE.A.start()")
            if what in('cardio','note'):
                J("FORGE.A.begin('pull')");i=J("FORGE.D.active.ex.findIndex(e=>e.ex==='bike')");J(f"FORGE.A.sheet('{'cardioset' if what=='cardio' else 'note'}','{i}')");s,v=('#c-res','7') if what=='cardio' else ('#note','felt good')
            elif what=='session':J("FORGE.A.begin('push');FORGE.A.log(0,0);FORGE.A['finish!']();FORGE.A.ses(FORGE.D.sessions[0].id);FORGE.A.sheet('ses',FORGE.D.sessions[0].id)");s,v='#snote','strong'
            elif what=='routine':J("FORGE.A.edit('push');FORGE.A.eds(1,'sets',1)");s,v='#edname','Push heavy'
            elif what=='weight':J("FORGE.A.sheet('weight')");s,v='#wtin','91.3'
            else:J("FORGE.A.sheet('folder','gym')");s,v='#fname','Main gym'
            g.fill(s,v);J(HIDE);g.wait_for_timeout(400)
            if how=='reload':g.reload();R()
            else:J(SHOW)
            g.wait_for_timeout(300);got=g.input_value(s) if g.locator(s).count() else 'GONE';x='' if what!='routine' else J("FORGE.S.ed?' sets '+FORGE.S.ed.items[1].sets:' draft gone'")
            print('ok  ' if got==v else 'LOST',how,what,repr(got),x);c.close()
