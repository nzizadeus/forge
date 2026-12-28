"""Joins the source files into one self-contained page.
   python3 build.py            personal build (needs src/personal.js)
   python3 build.py --public   without any personal data
   python3 build.py --sample   with an invented profile, for the tests
   python3 build.py --app      installable, offline version in dist/ (add --public to leave personal data out)"""
import sys,os
r=lambda f:open('src/'+f,encoding='utf-8').read()
pub='--public' in sys.argv
sam='--sample' in sys.argv
js=[('../test/sample-profile.js' if f=='personal.js' and sam else f) for f in ['data.js','engine.js','personal.js','demo.js','store.js','icons.js','ui.js','sheets.js','heat.js','actions.js'] if not(f=='personal.js' and not sam and (pub or not os.path.exists('src/personal.js')))]
out='''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>FORGE prototype</title><meta name="claude:search" content="FORGE, a personal fitness app for logging gym, home and cardio workouts. Shows what to train today, what was lifted last time and what to try next, with rest timers, routines, progress and backups. Black and white with a blurred lifter and a glowing block F.">
<style>
'''+r('app.css')+'</style></head><body><main class="ph" id="app"></main>\n'+'<script>\n{\n'+''.join('/* ===== '+f+' ===== */\n'+r(f)+'\n' for f in js)+'}\n</script>'+'</body></html>'
os.makedirs('out',exist_ok=True);p='out/forge-sample.html' if sam else 'out/forge-public.html' if pub else 'out/forge.html';open(p,'w',encoding='utf-8').write(out);print(p,len(out))

if '--app' in sys.argv:
    import shutil,hashlib
    shutil.rmtree('dist',ignore_errors=True);shutil.copytree('pwa','dist');os.remove('dist/icon-1024.png')
    h=out.replace('<style>','<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="FORGE"><meta name="robots" content="noindex">\n<style>',1).replace('<title>FORGE prototype</title>','<title>FORGE</title>').replace('</body>',"<script>if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js')</script></body>")
    open('dist/index.html','w',encoding='utf-8').write(h);w=open('dist/sw.js').read().replace('__BUILD__',hashlib.sha1(h.encode()).hexdigest()[:10]);open('dist/sw.js','w').write(w);print('dist/')
