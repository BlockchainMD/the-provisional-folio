"""Firebase Hosting REST release, with short-lived GitHub OIDC or existing local gcloud credentials."""
import json,os,sys,hashlib,gzip,urllib.request,urllib.parse,urllib.error,subprocess,concurrent.futures,time
from pathlib import Path
config=json.loads(Path('site.json').read_text())
site=config['site']
project=config['project']
def call(url,data=None,method=None,token=None):
 headers={}
 if token:headers['Authorization']='Bearer '+token
 if isinstance(data,bytes):headers['Content-Type']='application/octet-stream'
 elif data is not None:
  headers['Content-Type']='application/json'
  data=json.dumps(data).encode()
 try:
  with urllib.request.urlopen(urllib.request.Request(url,data,headers,method=method),timeout=90) as r:
   raw=r.read()
   return json.loads(raw) if raw and raw[:1]==b'{' else {}
 except urllib.error.HTTPError as err:
  detail=err.read().decode()[:400] if 'firebasehosting.googleapis.com/' in url else ''
  raise RuntimeError(f'HTTP {err.code} {detail}') from None
def get_token():
 if 'GITHUB_ACTIONS' not in os.environ:
  return subprocess.check_output(['gcloud','auth','print-access-token'],text=True).strip()
 aud='//iam.googleapis.com/projects/462952025214/locations/global/workloadIdentityPools/folio/providers/github'
 jwt=call(os.environ['ACTIONS_ID_TOKEN_REQUEST_URL']+'&audience='+urllib.parse.quote(aud,safe=''),token=os.environ['ACTIONS_ID_TOKEN_REQUEST_TOKEN'])['value']
 scope='https://www.googleapis.com/auth/cloud-platform'
 sts=call('https://sts.googleapis.com/v1/token',dict(audience=aud,grantType='urn:ietf:params:oauth:grant-type:token-exchange',requestedTokenType='urn:ietf:params:oauth:token-type:access_token',scope=scope,subjectTokenType='urn:ietf:params:oauth:token-type:jwt',subjectToken=jwt))['access_token']
 service='folio-deploy@'+project+'.iam.gserviceaccount.com'
 return call('https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/'+service+':generateAccessToken',{'scope':[scope],'lifetime':'1200s'},token=sts)['accessToken']
def deploy():
 assert Path("dist/index.html").is_file()
 files,paths={},{}
 for f in Path("dist").rglob('*'):
  if f.is_dir():continue
  if f.is_symlink() or any(k.startswith('.') for k in f.parts):raise ValueError(f)
  compressed=gzip.compress(f.read_bytes(),mtime=0)
  digest=hashlib.sha256(compressed).hexdigest()
  files[digest]=compressed
  paths['/'+f.relative_to('dist').as_posix()]=digest
 token=get_token()
 base='https://firebasehosting.googleapis.com/v1beta1/'
 def api(path,data,method=None):return call(base+path,data,method,token)
 target='sites/'+site
 ver=api(target+'/versions',{'config':json.loads(Path('hosting.json').read_text())})['name']
 print('Staging',len(paths),'files in',ver,flush=True)
 for i in range(0,len(paths),500):
  part=dict(list(paths.items())[i:i+500])
  r=api(ver+':populateFiles',{'files':part})
  def upload(key):
   if urllib.parse.urlparse(r['uploadUrl']).hostname!='upload-firebasehosting.googleapis.com':raise ValueError('Unexpected upload host')
   for attempt in range(4):
    try:return call(r['uploadUrl']+'/'+key,files[key],token=token)
    except Exception:
     if attempt==3:raise
     time.sleep(2**attempt)
  with concurrent.futures.ThreadPoolExecutor(6) as pool:list(pool.map(upload,r.get('uploadRequiredHashes',[])))
 api(ver+'?updateMask=status',{'status':'FINALIZED'},'PATCH')
 result=api(target+'/releases?versionName='+ver,{'message':'Folio '+os.environ.get('GITHUB_SHA','local owner release')[:12]})
 print(result['name'],config['origin'])
if __name__=='__main__':deploy()
