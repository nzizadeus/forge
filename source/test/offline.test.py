"""The installable build must open with no connection. python3 build.py --app first."""
import http.server,threading,functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8765),functools.partial(Q,directory='dist'));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome');c=b.new_context();g=c.new_page();g.goto('http://127.0.0.1:8765/');g.wait_for_function('window.FORGE&&FORGE.ready');g.evaluate('navigator.serviceWorker.ready');g.wait_for_timeout(500);g.reload();g.wait_for_timeout(500)
    g.evaluate("FORGE.A.start();FORGE.A.begin('push');FORGE.A.log(0,0)");g.wait_for_timeout(300);c.set_offline(True);srv.shutdown();g.reload();g.wait_for_function('window.FORGE&&FORGE.ready')
    ok=g.evaluate("FORGE.S.v==='active'&&FORGE.D.active.ex[0].sets[0].ok===1");print('ok   Opens offline and resumes the workout' if ok else 'FAIL offline')
