"""Builds the camera app that is served at the root of the site.

Reads the readable source in camera-source/ and writes the small files into site/:
index.html, app.js, engine.js, resonance.js, heart3d.js, history.js, report.js, calm.js, sound.js and config.js. Needs Python 3 and Node (for terser).
Run from anywhere:  python3 tools/build.py
The chest app in site/wave/ is plain source and needs no build; it uses the same heart3d.js, history.js, report.js and calm.js.
The shape and surface of the 3D heart, site/heart3d.bin and site/heart3d.webp, are made by tools/heart3d/pack.mjs.
"""
import re, hashlib, os, shutil, subprocess
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src=os.path.join(root,'camera-source','')
out=os.path.join(root,'site','')
s=open(src+'index.html',encoding='utf-8').read()
s=s.replace('<claude-header>','<header class="top">').replace('</claude-header>','</header>').replace("claude-header{",".top{")
s=s.replace('\n  --claude-color:var(--text);--claude-background:var(--bg);--claude-height:36px;--claude-font-family:var(--body)}','}')
s=re.sub(r'<meta name="claude:search"[^>]*>\n','<meta name="robots" content="noindex,nofollow">\n',s)
old=s[s.index("    NotAllowedError: '"):s.index("    NotFoundError:")]
s=s.replace(old,"    NotAllowedError: 'No camera access. Allow the camera for this site in the browser settings, then tap \"Start\" again.',\n")
a=s.index("  // Say up front when this view cannot offer a camera at all."); b=s.index("  window.__pulse"); s=s[:a]+s[b:]
eng=open(src+'engine.js',encoding='utf-8').read()
def strip_js(t):
    t=re.sub(r'/\*.*?\*/','',t,flags=re.S)
    return re.sub(r'(?m)(^|[ \t])//.*$','',t)
def squeeze(t): return '\n'.join(l.strip() for l in t.split('\n') if l.strip())
m=re.search(r'<script src="config.js"></script>\n<script src="engine.js"></script>\n<script src="resonance.js"></script>\n<script src="heart3d.js"></script>\n<script src="history.js"></script>\n<script src="report.js"></script>\n<script>\n(.*?)</script>',s,flags=re.S)
head=re.sub(r'/\*.*?\*/','',s[:m.start()],flags=re.S)
html=squeeze(head)+'\n<script src="config.js"></script>\n<script src="engine.js"></script>\n<script>\n'+squeeze(strip_js(m.group(1)))+'\n</script>\n</body>\n</html>\n'
engjs=squeeze(strip_js(eng))+'\n'
assert 'claude' not in html.lower(), 'claude mention left'
assert '\\' not in html and '\\' not in engjs
open(out+'index.html','w',encoding='utf-8').write(html)
open(out+'engine.js','w',encoding='utf-8').write(engjs)
shutil.copy(src+'config.js',out+'config.js'); shutil.copy(src+'sound.js',out+'sound.js'); shutil.copy(src+'resonance.js',out+'resonance.js'); shutil.copy(src+'heart3d.js',out+'heart3d.js'); shutil.copy(src+'history.js',out+'history.js'); shutil.copy(src+'calm.js',out+'calm.js'); shutil.copy(src+'report.js',out+'report.js')

# Second step: the scripts are made small with terser (the version is fixed, so the same source always gives the same files).
d=out; T=os.environ.get('TERSER') or 'npx --yes terser@5.51.4'
def mini(code):
    r=subprocess.run(T.split()+['--compress','--mangle','--format','quote_style=1,max_line_len=400'],input=code.encode(),capture_output=True)
    assert r.returncode==0, r.stderr.decode()[:400]
    return r.stdout.decode()
eng=open(d+'engine.js',encoding='utf-8').read(); open(d+'engine.js','w',encoding='utf-8').write(mini(eng).strip()+'\n')
h=open(d+'index.html',encoding='utf-8').read()
m=re.search(r'<script src="engine.js"></script>\n<script>\n(.*?)</script>',h,flags=re.S)
open(d+'app.js','w',encoding='utf-8').write(mini(m.group(1)).strip()+'\n')
h=h[:m.start()]+'<script src="engine.js"></script>\n<script src="resonance.js"></script>\n<script src="heart3d.js"></script>\n<script src="history.js"></script>\n<script src="report.js"></script>\n<script src="app.js"></script>\n<script src="calm.js"></script>\n<script src="sound.js"></script>'+h[m.end():]
open(d+'index.html','w',encoding='utf-8').write(h)
for f in ('sound.js','resonance.js','heart3d.js','history.js','report.js','calm.js'):
    c=open(d+f,encoding='utf-8').read(); open(d+f,'w',encoding='utf-8').write(mini(c).strip()+'\n')
for f in ('sound.js','resonance.js','heart3d.js','history.js','report.js','calm.js','index.html','app.js','engine.js','config.js','heart.webp'):
    raw=open(d+f,'rb').read(); print(f,len(raw),'bytes sha1',hashlib.sha1(raw).hexdigest(),'backslashes',raw.count(b'\\') if f!='heart.webp' else '-')
