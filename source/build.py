"""Joins the source files into one self-contained page.
   python3 build.py            personal build (needs src/personal.js)
   python3 build.py --public   without any personal data
   python3 build.py --sample   with an invented profile, for the tests
   python3 build.py --preview  invented data only, opens on a Friday
   python3 build.py --app      installable, offline version in dist/ (add --public to leave personal data out)"""
import sys,os
r=lambda f:open('src/'+f,encoding='utf-8').read()
pub='--public' in sys.argv
sam='--sample' in sys.argv
pre='--preview' in sys.argv;pub=pub or pre
js=[('../test/sample-profile.js' if f=='personal.js' and sam else f) for f in ['data.js','engine.js','coach.js','personal.js','demo.js','store.js','icons.js','ui.js','sheets.js','heat.js','push.js','actions.js','coachui.js','swipe.js', 'start.js'] if not(f=='personal.js' and not sam and (pub or not os.path.exists('src/personal.js')))]
out='''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Forge prototype</title><meta name="claude:search" content="Forge, a personal fitness app for logging gym, home and cardio workouts. Shows what to train today, what was lifted last time and what to try next, with rest timers, routines, progress and backups. Black and white with a blurred lifter and a glowing block F.">
<style>
'''+r('app.css')+'</style></head><body><main class="ph" id="app"></main>\n'+'<script>\n'+('window.FORGE_PREVIEW=1;\n' if pre else '')+'{\n'+''.join('/* ===== '+f+' ===== */\n'+r(f)+'\n' for f in js)+'}\n</script>'+'</body></html>'
if pre:out=out.replace('<title>Forge prototype</title>','<title>Forge 7 preview</title>')
os.makedirs('out',exist_ok=True);p='out/forge-preview.html' if pre else 'out/forge-sample.html' if sam else 'out/forge-public.html' if pub else 'out/forge.html';open(p,'w',encoding='utf-8').write(out);print(p,len(out))

if '--app' in sys.argv:
    import shutil,hashlib
    shutil.rmtree('dist',ignore_errors=True);shutil.copytree('pwa','dist');os.remove('dist/icon-1024.png');os.remove('dist/register.js')
    h=out.replace('<style>','<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="default"><meta name="apple-mobile-web-app-title" content="Forge"><meta name="robots" content="noindex">\n<style>',1).replace('<title>Forge prototype</title>','<title>Forge</title>').replace('</body>','<script>\n'+open('pwa/register.js').read()+'</script></body>')
    open('dist/index.html','w',encoding='utf-8').write(h);w=open('dist/sw.js').read().replace('__BUILD__',hashlib.sha1(h.encode()).hexdigest()[:10]);open('dist/sw.js','w').write(w);print('dist/')
