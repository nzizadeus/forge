"""Runs the live version with real-shaped data, then swaps in the new build, as the phone would see it.
   python3 test/upgrade.test.py <folder with the live build> <backup.json>   (build with --app --public first)"""
import http.server,threading,functools,sys,shutil,json,os,re
from playwright.sync_api import sync_playwright
live,bk=sys.argv[1:3];shutil.rmtree('/tmp/up',ignore_errors=True);os.makedirs('/tmp/up/forge');[shutil.copy(live+'/'+f,'/tmp/up/forge') for f in os.listdir(live) if os.path.isfile(live+'/'+f)]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8766),functools.partial(Q,directory='/tmp/up'));threading.Thread(target=srv.serve_forever,daemon=True).start()
U='http://127.0.0.1:8766/forge/';bad=[]
def ok(n,c,x=''):
    print(('ok   ' if c else 'FAIL ')+n,x if not c else '');c or bad.append(n)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome');c=b.new_context(viewport=dict(width=414,height=896),timezone_id='Africa/Maputo',reduced_motion='reduce',permissions=['notifications']);g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:(print('  ERR',e),bad.append('page error')))
    J=lambda e:g.evaluate(e);wait=lambda:(g.wait_for_function('window.FORGE&&FORGE.ready'),g.wait_for_timeout(300))
    g.goto(U);wait();J('navigator.serviceWorker.ready.then(()=>1)');g.set_input_files('#bk',bk);g.wait_for_timeout(500);J("FORGE.D.settings.welcomed=true;FORGE.S.v='today';FORGE.S.sheet=null;FORGE.render()")
    ok('Live version loaded with the backup',J('FORGE.D.schema')==2 and len(J('FORGE.D.baselines'))==7,J('FORGE.D.schema'))
    J("FORGE.A.begin('push')");J("FORGE.D.active.ex.forEach((e,i)=>e.sets&&e.sets.forEach((q,k)=>{if(q.w==null)q.w=10;FORGE.A.log(i,k)}));FORGE.A['finish!']()");J("FORGE.A.begin('pull');FORGE.A.log(0,0);FORGE.S.sheet=null;FORGE.A.go('today')");g.wait_for_timeout(500);old=J('FORGE.D')
    [shutil.copy('dist/'+f,'/tmp/up/forge') for f in os.listdir('dist')];g.reload();g.wait_for_timeout(2500);wait()
    for _ in range(3):
        if J('FORGE.D.schema')==3 and J('!!FORGE.t'):break
        g.reload();g.wait_for_timeout(2000);wait()
    new=J('FORGE.D');[x.update(name='Forge 80') for x in old['programs'] if x['name']=='FORGE 80'];ok('Challenge gains its wall size, nothing else',[x.pop('n',None) for x in new['programs']]==[46]);[x.pop('u',None) for x in old['programs']+new['programs']];ok('New version took over by itself',new['schema']==3)
    diff=[k for k in old if k not in('u','schema','applied','profile') and new.get(k)!=old[k]];ok('Every saved part is identical: workouts, routines, weights, measurements, baselines, open workout',diff==[],[(k,old[k],new[k]) for k in diff][:1]);ok('Profile kept',all(new['profile'].get(k)==v for k,v in old['profile'].items() if v))
    m={x['id']:(x['from'],x['to']) for x in new['milestones']};ok('Milestones start from the real numbers',m=={'ms-pullup':(5,10),'ms-dip':(5,15),'ms-bench':(60,80),'ms-incline':(17.5,25),'ms-shoulder':(17.5,22.5),'ms-body':(old['weights'][0]['kg'],85),'ms-muscleup':(0,1)},m);ok('Nothing counted as reached that was not',all(not x.get('done') for x in new['milestones']))
    ok('Reminders stay off until switched on',new['coach']['notify']['on'] is False)
    J("FORGE.A.go('settings');FORGE.A.sheet('restore');FORGE.A.sheet('snaps')");g.wait_for_timeout(300);ok('Copy from before the update is listed','Before the version 7 update' in g.locator('.sheet').inner_text());g.locator('[data-a="snap:before-7"]').click();g.wait_for_timeout(300);J("FORGE.A.doimp('replace')");g.wait_for_timeout(400);ok('And restores',J('FORGE.D.sessions.length')==len(old['sessions']) and J('FORGE.D.sessions[0].ex')==old['sessions'][0]['ex'])
    # push handling in the installed app, delivered by the browser itself
    d=c.new_cdp_session(g);R=[];d.on('ServiceWorker.workerRegistrationUpdated',lambda e:R.extend(e['registrations']));d.send('ServiceWorker.enable');g.wait_for_timeout(300);rid=R[-1]['registrationId']
    def push(**m):
        d.send('ServiceWorker.deliverPushMessage',dict(origin='http://127.0.0.1:8766',registrationId=rid,data=json.dumps(m)));g.wait_for_timeout(500);return J("navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(n=>n.map(x=>[x.title,x.body,x.tag]))")
    day=J("new Date().toLocaleDateString('en-CA')");n=push(title='Forge',body='Bench is waiting.',kind='missed',date='2099-01-01',tag='missed',url='#late');ok('A push shows its message',['Forge','Bench is waiting.','missed'] in n,n)
    n=push(title='Forge',body='Changed text.',kind='missed',date='2099-01-01',tag='missed',url='#late');ok('A repeat replaces the first, no duplicate',len([x for x in n if x[2]=='missed'])==1)
    n=push(title='Forge',body='You have not started.',kind='morning',date=day,tag='morning',url='#start');ok('Already trained: the message changes on arrival',any('Already done' in x[1] or 'under way' in x[1] for x in n),n)
    # local test notification through the real permission and service worker
    J("FORGE.A.close();FORGE.A.go('notes')");g.locator('[data-a="ntest"]').click();g.wait_for_timeout(500);ok('Send test notification really shows one',any('from the app itself' in x[1] for x in J("navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(n=>n.map(x=>[x.title,x.body]))")))
    c.set_offline(True);g.reload();wait();ok('Opens offline',J('FORGE.D.schema')==3);J("FORGE.A.go('weekv')");ok('Rings work offline',g.locator('.rs').count()>=1)
print('\n',len(bad),'failed',bad);sys.exit(bool(bad))
