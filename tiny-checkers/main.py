import os,json
from urllib.request import urlopen
A=1,1,-1,-1;F=-1,1,-1,1;DS=(0,1),(2,3),(0,1,2,3)
T=[-1]*128;U=[-1]*128;L=[0]*32;R=[0]*32;G=[0]*32
D=0,0,2,4,7,11,16,0
for q in range(32):
 r=q>>2;f=L[q]=(q&3)*2+(q>>2&1);v=D[r]
 if 2<=r<=5 and 2<=f<=5:v+=3
 if f==0 or f==7:v-=1
 if r==0:v+=8 if f in(2,6)else 4 if f==4 else 0
 R[q]=v;G[q]=3*(min(f,7-f)+min(r,7-r))-6
 for d in range(4):
  a=r+A[d];b=f+F[d]
  if 0<=a<8 and 0<=b<8:T[q*4+d]=a*4+(b>>1)
  c=a+A[d];e=b+F[d]
  if 0<=c<8 and 0<=e<8:U[q*4+d]=c*4+(e>>1)
Z=4026531840,15
B=W=K=S=Q=P=M=N=GP=ND=O=0
TT={};J=[(-1,-1)]*256;Y=[0]*1024
E=Exception
def tx(pa):return''.join(chr(97+L[q])+chr(49+(q>>2))for q in pa)
def jr(f,q,kg,ds,oc,th,tk,pa,ou):
 an=0
 for d in ds:
  ln=U[q*4+d]
  if ln<0 or oc>>ln&1:continue
  md=T[q*4+d]
  if not th>>md&1:continue
  an=1;nt=tk|1<<md
  if not kg and Z[S]>>ln&1:ou.append((f,ln,nt,1,pa+(ln,)))
  else:jr(f,ln,kg,ds,oc&~(1<<md),th&~(1<<md),nt,pa+(ln,),ou)
 if not an and tk:ou.append((f,q,tk,0,pa))
def gen():
 us=(B,W)[S];oc=B^W;th=oc^us;ou=[];st=[]
 p=us
 while p:
  q=(p&-p).bit_length()-1;p&=p-1;kg=K>>q&1;ds=DS[2 if kg else S]
  jr(q,q,kg,ds,oc&~(1<<q),th,0,(q,),ou)
  for d in ds:
   t=T[q*4+d]
   if t>=0 and not oc>>t&1:st.append((q,t,0,1 if not kg and Z[S]>>t&1 else 0,(q,t)))
 return ou or st
def ap(m):
 f,t,c,cr,_=m;kg=K>>f&1;u=(B,W)[S];v=(W,B)[S];k=K;p=P;mt=M;n=N;g=1-2*S
 mt-=g*(130 if kg else 100);p-=g*((G[f] if kg else R[f]) if S==0 else(G[31-f] if kg else R[31-f]));u&=~(1<<f)
 cc=c
 while cc:
  s=(cc&-cc).bit_length()-1;cc&=cc-1;ek=k>>s&1
  mt+=g*(130 if ek else 100);p+=g*((G[31-s] if ek else R[31-s]) if S==0 else(G[s] if ek else R[s]));v&=~(1<<s);n-=1
 nk=kg or cr
 mt+=g*(130 if nk else 100);p+=g*((G[t] if nk else R[t]) if S==0 else(G[31-t] if nk else R[31-t]));u|=1<<t
 k2=k&~c
 if kg:k2^=(1<<f)|(1<<t)
 elif nk:k2|=1<<t
 return(u,v,k2,1-S,0 if c else Q+1,p,mt,n) if S==0 else(v,u,k2,1-S,0 if c else Q+1,p,mt,n)
def sr(d,a,b,y):
 global B,W,K,S,Q,P,M,N,ND
 ND+=1
 if ND>O:raise E
 if y>120 or Q>=40:return 0
 ms=gen()
 if not ms:return-99999+y
 if GP+y>=400:return 0
 if d<=0 and not ms[0][2]:
  v=M+P+M*(24-N)//96
  return-v if S else v
 k=(B,W,K,S,Q);e=TT.get(k);tm=None
 if e:
  s,ed,fl,bm=e
  if ed>=d:
   if fl==0 or fl==1 and s>=b or fl==2 and s<=a:return s
  tm=bm
 ms.sort(key=lambda m:1<<26 if tm and tm==m[:3] else(1<<24)+m[2].bit_count()*64+(m[3]<<4) if m[2] else 1<<20 if m[3] else 70000 if m[:2]==J[y*2] else 60000 if m[:2]==J[y*2+1] else Y[m[0]*32+m[1]],reverse=True)
 bs=-100000;bm=ms[0];a0=a
 for m in ms:
  st=(B,W,K,S,Q,P,M,N)
  B,W,K,S,Q,P,M,N=ap(m)
  v=-sr(d-1,-b,-a,y+1)
  B,W,K,S,Q,P,M,N=st
  if v>bs:bs=v;bm=m
  if v>a:a=v
  if a>=b:
   if not m[2] and not m[3]:
    J[y*2+1]=J[y*2];J[y*2]=(m[0],m[1]);Y[m[0]*32+m[1]]+=d*d+1
   break
 if len(TT)>250000:TT.clear()
 if-90000<bs<90000:TT[k]=(bs,d,1 if bs>=b else 2 if bs<=a0 else 0,bm)
 return bs
def ch(lg):
 global B,W,K,S,Q,P,M,N,J,Y,ND,O
 J=[(-1,-1)]*256;Y=[0]*1024
 gm=gen();odr=[0]
 if len(gm)>1:
  sc=[0]*len(gm);odr=[*range(len(gm))]
  for d in range(1,65):
   ND=0;O=10000
   try:
    a=-100001
    for i in odr:
     st=(B,W,K,S,Q,P,M,N)
     B,W,K,S,Q,P,M,N=ap(gm[i])
     sc[i]=-sr(d-1,-100001,-a,1)
     B,W,K,S,Q,P,M,N=st
     if sc[i]>a:a=sc[i]
   except E:break
   odr.sort(key=lambda i:-sc[i])
   if sc[odr[0]]>=99879:break
 t=tx(gm[odr[0]][4])
 return t if t in lg else lg[0]
def se(pos):
 global B,W,K,S,Q,P,M,N
 s,sd,q=pos.split();B=W=K=0;P=M=N=0
 for i,c in enumerate(s):
  if c=='b':B|=1<<i;M+=100;P+=R[i];N+=1
  elif c=='B':B|=1<<i;K|=1<<i;M+=130;P+=G[i];N+=1
  elif c=='w':W|=1<<i;M-=100;P-=R[31-i];N+=1
  elif c=='W':W|=1<<i;K|=1<<i;M-=130;P-=G[31-i];N+=1
 S=sd=='w';Q=int(q)
V=os.environ['MAKEFUN_ENV_URL']
def post(p,o):
 return json.loads(urlopen(V+p,json.dumps(o).encode()).read())
while 1:
 g=post('/game',{})
 if g.get('status')=='done':break
 while g.get('status')=='your_move':
  try:
   GP=g['plies'];se(g['position']);mv=ch(g['legal_moves'])
  except Exception:mv=g['legal_moves'][0]
  g=post('/move',{'game':g['game'],'move':mv})
  if 'status' not in g:break
