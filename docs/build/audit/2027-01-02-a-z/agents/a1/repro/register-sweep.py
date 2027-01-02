import json,sys,os,urllib.request
def reg(kind, name, cr, inn, email, person_email, licence=None, pw=None, person="Тестов Тест Тестович"):
  b={"kind":kind,"company":{"name":name,"cr":cr,"city":"125009, г. Москва, ул. Тверская, д. 7","email":email,"customsCode":inn,**({"licence":licence} if licence else {})},
     "person":{"name":person,"role":"Генеральный директор","email":person_email},"password":pw or os.environ["X_PW"],"consent":True,"lang":"ru"}
  r=urllib.request.Request("http://localhost:8211/api/auth/register",data=json.dumps(b).encode(),headers={"content-type":"application/json"})
  try: x=urllib.request.urlopen(r); return x.status, x.read().decode()[:400]
  except urllib.error.HTTPError as e: return e.code, e.read().decode()[:400]
cases=json.loads(sys.argv[1])
for c in cases:
  tag=c.pop("tag"); print(tag, "->", reg(**c))
