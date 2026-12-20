"""Audit the complete built link graph. Use --external and --live when online."""
import os,sys,json,re,concurrent.futures,subprocess
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin,urlsplit,unquote
from xml.etree import ElementTree as ET
root=Path('dist');site=json.loads(Path('site.json').read_text());origin=site['origin']
found,external,issues,ids=set(),set(),[],{}
class Scan(HTMLParser):
 def handle_starttag(self,tag,items):
  attr=dict(items)
  if 'id' in attr:ids[here].add(attr['id'])
  if tag=='script' and 'src' not in attr and attr.get('type')!='application/ld+json':issues.append('inline script '+here)
  if any(k.startswith('on') for k in attr):issues.append('inline script attribute '+here)
  for key in ('href','src','poster','content' if attr.get('property')=='og:image' or attr.get('name')=='citation_pdf_url' else '_'):
   if key in attr and attr[key]:
    u=urljoin(origin+here,attr[key]);p=urlsplit(u)
    if p.scheme!='https' or '\\' in u:issues.append('Invalid URL '+u)
    elif p.netloc!=urlsplit(origin).netloc:external.add(u)
    else:found.add((here,unquote(p.path),p.fragment))
def loc(file):
 return '/'+str(file.relative_to(root)).removesuffix('index.html')
for file in root.rglob('*.html'):
 here=loc(file);ids[here]=set();txt=file.read_text()
 if re.search(r'(?i)AIza[\w-]{35}|gh[pousr]_\w{20,}|@gmail\.com|BEGIN (?:RSA )?PRIVATE KEY|/Users/|katex-error|:::(?:demo|audio|video)',txt):issues.append('Check rendered content '+here)
 Scan().feed(txt)
for file in root.rglob('*.css'):
 for value in re.findall(r'url\(["\']?([^"\'\)]+)',file.read_text()):
  if not value.startswith('data:'):found.add((loc(file),urljoin(loc(file),value),''))
for file in root.glob('*.xml'):ET.parse(file)
for src,p,frag in sorted(found):
 f=root/p.lstrip('/')
 if p.endswith('/'):f=f/'index.html'
 if not f.is_file() or (frag and p in ids and frag not in ids[p]):issues.append(src+' missing '+p+'#'+frag)
for f in root.rglob('*.json'):json.loads(f.read_text())
def ping(u):
 r=subprocess.run(['curl','-LsS','--proto','=https','--retry','1','--max-time','25','-w','%{http_code}','-o',os.devnull,u],capture_output=True,text=True)
 if not r.stdout.startswith('2'):return u+' HTTP '+r.stdout+' '+r.stderr[:100]
targets=set()
if '--external' in sys.argv:targets.update(external)
if '--live' in sys.argv:targets.update(origin+p for _,p,_ in found if p!='/404.html')
if targets:
 with concurrent.futures.ThreadPoolExecutor(7) as pool:
  for result in pool.map(ping,sorted(targets)):
   if result:issues.append(result)
print(len(ids),'pages,',len(found),'internal references,',len(external),'external URLs,',len(targets),'network checks')
print('\n'.join(issues))
sys.exit(int(bool(issues)))
