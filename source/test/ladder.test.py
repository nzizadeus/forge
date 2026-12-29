"""Ladders and typed minutes. python3 build.py --sample first"""
import os
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,c,x=''):
    print(('ok   ' if c else 'FAIL ')+n,'' if c else x);c or bad.append(n)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    def phone(w=414,h=896):
        g=b.new_context(viewport=dict(width=w,height=h),reduced_motion='reduce').new_page();g.set_default_timeout(5000);g.on('pageerror',lambda e:(print('ERR',e),bad.append('page error')));g.goto('file://'+os.path.abspath('out/forge-sample.html'));g.wait_for_function('window.FORGE&&FORGE.ready');g.click('[data-a="start"]');return g
    g=phone();J=g.evaluate;A=lambda a:(g.locator(f'[data-a="{a}"]').last.click(),g.wait_for_timeout(50));T=lambda s='#app':g.locator(s).first.inner_text()
    J("FORGE.A.edit('home')");A('open:0')
    for v in('2','7','12'):g.fill('#edmin-0',v);ok(f'{v} minutes can be typed',J('FORGE.S.ed.items[0].lo')==float(v) and f'{v} min' in T('.edr'),T('.edr'))
    A('eds:0:min:1');ok('Plus adds one minute',J('FORGE.S.ed.items[0].lo')==13);A('eds:0:min:-1');A('eds:0:min:-1');g.fill('#edmin-0','');ok('An empty box keeps the last number',J('FORGE.S.ed.items[0].lo')==11);g.fill('#edmin-0','3');A('saveed');ok('Saved as typed',J("FORGE.D.routines.find(r=>r.id==='home').items[0].lo")==3)
    J("FORGE.A.go('library')");A('sheet:new');A('newlad');A('saveed');ok('Offers to replace the home day','instead of' in T('.sheet'));A(g.locator('[data-a^="uselad:"]').get_attribute('data-a'));rid=J('FORGE.D.week[6]');ok('Saturday is the ladder now',J(f"!!FORGE.D.routines.find(r=>r.id==='{rid}').lad") and 'home' not in J('Object.values(FORGE.D.week)'))
    J(f"FORGE.A.begin('{rid}')");A('rnd:0');ok('A round starts the rope timer',J("FORGE.D.active.rest&&FORGE.D.active.rest.span===120&&FORGE.D.active.rest.rope===1"));A('rnd:0') if False else g.click('.la [data-a="rnd:0"]');ok('A round can be undone',J("FORGE.D.active.ex[0].sets[0].ok")==0 and J("FORGE.D.active.rest")is None)
    A('rnd:0');A('rnd:1');g.click('.la [data-a="key:0:2:r"]');ok('The pad has no warm-up or remove here','Warm-up' not in T('.sheet') and 'Remove' not in T('.sheet'));A('d:2');A('keylog');ok('Changing a number does not tick the round',J("FORGE.D.active.ex[0].sets[2].r===2&&!FORGE.D.active.ex[0].sets[2].ok"))
    A('rnd:2');g.click('.bar [data-a="finish"]');A('finish!');s=J("FORGE.D.sessions.at(-1)");ok('Stopped after three rounds: only what was done is saved',[len(e['sets']) for e in s['ex'][:3]]==[3,3,3] and s['ex'][3]['cardio']['min']==6 and s['partial']==1,s['ex'])
    J(f"FORGE.shift(7*864e5);FORGE.A.begin('{rid}')");g.locator('.sc [data-a="finish"]').last.click();A('logall');s=J("FORGE.D.sessions.at(-1)");ok('Log everything in one go',[[q['r'] for q in e['sets']] for e in s['ex'][:3]]==[[5,4,3,2,1],[10,8,6,4,2],[10,8,6,4,2]] and s['ex'][3]['cardio']['min']==8 and not s['partial'],s)
    J("FORGE.A.ses(FORGE.S.sid)");ok('Next time starts higher','Start at 6' in T('.sc') and 'Start at 12' in T('.sc'),T('.sc'));J(f"FORGE.A.editses('{s['id']}')");ok('It can be corrected later',g.locator('.la').count()==5);g.click('.la [data-a="key:1:0:r"]');A('d:9');A('close');A('finish');ok('Correction saved',J("FORGE.D.sessions.at(-1).ex[1].sets[0].r")==9 and J("FORGE.D.sessions.at(-1).ex[3].cardio.min")==8)
    J("FORGE.shift(14*864e5);FORGE.A.begin('%s')"%rid);A('rnd:0');ok('Rope is first','jump rope' in T('.lp .on'));R=J("FORGE.D.active.rest.end");J("FORGE.D.active.rest.end=Date.now()+14*864e5-500");g.wait_for_timeout(1200);q=J("FORGE.D.active.rest");ok('Then two minutes of rest by itself',q and q['span']==120 and not q.get('rope') and 'rest' in T('.lp .on'),q)
    J("FORGE.D.active.rest.end=Date.now()+14*864e5-500");g.wait_for_timeout(1200);ok('Then the next round is up',J("FORGE.D.active.rest")is None and g.locator('.la.now [data-a="rnd:1"]').count()==1);A('rnd:1');J("FORGE.A.restx()");ok('Skipping the rope goes to the rest',J("FORGE.D.active.rest.span")==120 and not J("!!FORGE.D.active.rest.rope"));J("FORGE.A.restx()");ok('Skipping the rest too',J("FORGE.D.active.rest")is None)
    A('rnd:2');J("FORGE.D.active.rest.end=Date.now()+14*864e5-6e5");g.wait_for_timeout(1200);ok('Phone locked a long time: no leftover timer',J("FORGE.D.active.rest")is None);J("FORGE.A.discard()")
    J(f"delete FORGE.D.routines.find(r=>r.id==='{rid}').lad.rest;FORGE.A.edit('{rid}')");ok('A ladder saved earlier gets the rest too','2:00' in T('.sc'));A('edlr:-15');ok('Rest can be changed','1:45' in T('.sc'));J("FORGE.S.ed=null;FORGE.A.go('today')")
    J("FORGE.A.edit('home')");A('edlad');A('edn:1');A('saveed');ok('Any routine can become a ladder',J("FORGE.D.routines.find(r=>r.id==='home').lad.n")==6);J("FORGE.A.begin('home')");ok('And runs',g.locator('.la').count()==6);J("FORGE.A.discard()")
    h=phone(320,568);h.evaluate("FORGE.A.newlad();FORGE.S.open=2;FORGE.render()");w1=h.evaluate("document.querySelector('.sc').scrollWidth");h.evaluate("FORGE.A.saveed();FORGE.A.close();FORGE.A.begin(FORGE.D.routines.at(-1).id)");w2=h.evaluate("document.querySelector('.sc').scrollWidth");ok('Fits a small phone',w1<=320 and w2<=320,[w1,w2])
print(len(bad),'failed',bad) if bad else print('all passed')
