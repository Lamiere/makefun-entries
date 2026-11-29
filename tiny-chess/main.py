import json,os
import urllib.request as u
U=os.environ.get("MAKEFUN_ENV_URL")
if not U:raise SystemExit
V=[0,100,320,330,500,900,0];N=[-33,-31,-18,-14,14,18,31,33];D=[[-16,-1,1,16],[-17,-15,15,17]];ND=[0]
def post(p,b):
 q=u.Request(U+p,data=json.dumps(b).encode(),headers={"content-type":"application/json"})
 try:
  with u.urlopen(q) as r:return json.load(r)
 except Exception:raise SystemExit
def sq(s):return "abcdefgh"[s&7]+str((s>>4)+1)
def at(b,s,w):
 for o in ((-15,-17) if w>0 else (15,17)):
  q=s+o
  if 0<=q<128 and not q&136 and b[q]==w and abs((q&7)-(s&7))==1:return 1
 for o in N+D[0]+D[1]:
  q=s+o
  if 0<=q<128 and not q&136 and ((b[q]==2*w and o in N) or (b[q]==6*w and o not in N)):return 1
 for ds,pc in ((D[0],(4,5)),(D[1],(3,5))):
  for d in ds:
   q=s+d
   while 0<=q<128 and not q&136 and not b[q]:q+=d
   if 0<=q<128 and not q&136 and abs(b[q]) in pc and (b[q]>0)==(w>0):return 1
 return 0
def kp(b,w):return b.index(6*w)
def gn(b,w,e):
 ms=[]
 for s in range(128):
  p=b[s]
  if not p or (p>0)!=(w>0):continue
  a=abs(p)
  if a==1:
   d=16*w;t=s+d
   if not t&136 and not b[t]:
    r=t>>4
    for q in (5,4,3,2)if not r%7 else(0,):ms.append((s,t,q))
    if r%7 and (s>>4)==(1 if w>0 else 6):
     t2=s+2*d
     if not b[t2]:ms.append((s,t2,0))
   for o in (d-1,d+1):
    t=s+o
    if t&136:continue
    if (b[t] and (b[t]>0)!=(w>0)) or t==e:
     for q in (5,4,3,2)if not (t>>4)%7 else(0,):ms.append((s,t,q))
  elif a in (2,6):
   for o in (N if a==2 else D[0]+D[1]):
    t=s+o
    if not t&136 and (not b[t] or (b[t]>0)!=(w>0)):ms.append((s,t,0))
   if a==6 and s in (4,116):
    q=0 if s==4 else 112
    for kd,rd,em in ((6,7,(5,6)),(2,0,(3,2,1))):
     if b[q+rd]==4*w and all(not b[q+x] for x in em) and all(not at(b,q+x,-w) for x in (4,)+em[:2]):ms.append((s,q+kd,0))
  else:
   ds=D[0] if a==4 else D[1] if a==3 else D[0]+D[1]
   for d in ds:
    t=s+d
    while not t&136:
     q=b[t]
     if q:
      if (q>0)!=(w>0):ms.append((s,t,0))
      break
     ms.append((s,t,0));t+=d
 return ms
def do(b,e,m,w):
 n=b[:];f,t,p=m;q=n[f];n[f]=0
 if abs(q)==1 and t==e and not n[t]:n[t-16*w]=0
 if abs(q)==6 and abs(t-f)==2:
  rf,rt=(t+1,t-1) if t>f else (t-2,t+1)
  n[rf]=0;n[rt]=4*w
 n[t]=p*w if p else q
 ne=(f+t)//2 if abs(q)==1 and abs(t-f)==32 else -1
 return n,ne
def ev(b,w):
 s=0
 for i in range(128):
  p=b[i]
  if not p or i&136:continue
  a=abs(p);f=i&7;r=i>>4;cc=7-abs(3.5-f)-abs(3.5-r);v=V[a]+[0,(r if p>0 else 7-r)*6+cc*2,cc*6,cc*5,cc*2,cc*2,-cc*4][a]
  s+=v if p>0 else -v
 return s*w
def cv(b,m):
 v=V[abs(b[m[1]])] if b[m[1]] else 0
 return v*10-V[abs(b[m[0]])]+(900 if m[2] else 0)
def sr(b,w,e,d,a,be,pl):
 ND[0]+=1
 if ND[0]>3e4:raise StopIteration
 if d<=0 and not at(b,kp(b,w),-w):
  st=ev(b,w)
  if st>=be:return be
  if st>a:a=st
  ms=[m for m in gn(b,w,e) if b[m[1]] or m[2] or m[1]==e]
 else:ms=gn(b,w,e)
 ms.sort(key=lambda m:-cv(b,m));best=-99999
 for m in ms:
  nb,ne=do(b,e,m,w)
  if at(nb,kp(nb,w),-w):continue
  s=-sr(nb,-w,ne,d-1,-be,-a,pl+1)
  best=max(best,s);a=max(a,s)
  if a>=be:break
 if best==-99999:
  c=at(b,kp(b,w),-w)
  if d>0 or c:return -10000+pl if c else 0
 return a if d<=0 else best
def bm(b,w,e,legal):
 best=legal[0];ba=-99999
 try:
  for d in range(1,6):
   for m in sorted(legal,key=lambda m:-cv(b,m)):
    nb,ne=do(b,e,m,w)
    if at(nb,kp(nb,w),-w):continue
    s=-sr(nb,-w,ne,d-1,-99999,99999,1)
    if s>ba:ba=s;best=m
 except StopIteration:pass
 return best
def pf(fen):
 z=fen.split();b=[0]*128;i=112
 for ch in z[0]:
  if ch=="/":i-=24
  elif ch.isdigit():i+=int(ch)
  else:v="PNBRQK".index(ch.upper())+1;b[i]=v if ch.isupper() else -v;i+=1
 w=1 if z[1]=="w" else -1
 e=-1 if z[3]=="-" else ord(z[3][0])-97+(int(z[3][1])-1)*16
 return b,w,e
while True:
 g=post("/game",{})
 if g["status"]=="done":break
 b,w,e=pf(g["fen"])
 legal=[(ord(m[0])-97+(int(m[1])-1)*16,ord(m[2])-97+(int(m[3])-1)*16,{"q":5,"r":4,"b":3,"n":2}.get(m[4:],0)) for m in g["legal_moves"]]
 ND[0]=0
 m=legal[0] if len(legal)==1 else bm(b,w,e,legal)
 post("/move",{"game":g["game"],"move":sq(m[0])+sq(m[1])+("qrbn"[5-m[2]] if m[2] else "")})
