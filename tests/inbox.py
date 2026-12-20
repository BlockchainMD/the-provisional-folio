"""Live privacy smoke test. Requires project owner gcloud login. Sends one marked private QA letter then removes only that test."""
import time,subprocess,json,urllib.request as u,urllib.error
base="https://firestore.googleapis.com/v1/projects/the-provisional-record/databases/(default)/documents/letters"
def api(path,method="GET",data=None,auth=False):
 headers={"Content-Type":"application/json"}
 if auth: headers['Authorization']='Bearer '+subprocess.check_output(['gcloud','auth','print-access-token'],text=True).strip()
 try:
  with u.urlopen(u.Request(path,method=method,data=json.dumps(data).encode() if data else None,headers=headers)) as r:return r.status,json.load(r)
 except urllib.error.HTTPError as e:return e.code,json.load(e)
assert api(base)[0]==403
if time.time()%20>15:time.sleep(5)
slot=str(int(time.time()//20))
url=base+'?documentId='+slot
item=base+'/'+slot
data={"fields":{k:{"stringValue":v} for k,v in dict(credit="",reply="",article="QA",kind="Contact",message="Automated private QA. Delete immediately after access control test.").items()}}
data["fields"]["consent"]={"booleanValue":False}
assert api(url,'POST',{"fields":{}})[0]==403
code,result=api(url,"POST",data)
assert code==200,(code,result.get('error',{}).get('message'))
try:
 assert api(item)[0]==403 and api(item,"PATCH",data)[0]==403 and api(item,"DELETE")[0]==403
 assert api(url,"POST",data)[0] in [403,409]
 assert api(item,auth=True)[1]["fields"]==data["fields"]
 print('PASS. Valid letter accepted. Invalid, duplicate, list, read, edit and delete blocked. Owner read verified.')
finally:
 assert api(item+'?currentDocument.updateTime='+result['updateTime'],"DELETE",auth=True)[0]==200
