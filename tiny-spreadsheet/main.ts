import*as f from'node:fs';
const I=v=>v?.e,O=s=>({c:s.charCodeAt(0)-64,r:+s.slice(1)});
const _v={e:'#VALUE!'},_a={e:'#N/A'},_r={e:'#REF!'},_n={e:'#NUM!'},_d={e:'#DIV/0!'},_m={e:'#NAME?'},_c={e:'#CIRC!'};
const P=-2209161600000;
const u=s=>s[0]=="'"?s.slice(1):s=='TRUE'?!0:s=='FALSE'?!1:/^-?\d+\.?\d*$/.test(s)?+s:s;
const R=/\s*(?:(\d+\.?\d*)|("(?:[^"]|"")*")|(\$?[A-Z]\$?[1-9]\d{0,2}(?::\$?[A-Z]\$?[1-9]\d{0,2})?)(?![A-Za-z0-9_.(])|([A-Za-z_][A-Za-z0-9_.]*)|(<>|<=|>=|[-+*/^&=<>%(),]))/y;
function T(s){const o=[];let a=0;while(a<s.length){R.lastIndex=a;const m=R.exec(s);if(!m)break;a=R.lastIndex;o.push(m[1]?{t:'n',v:+m[1]}:m[2]?{t:'s',v:m[2].slice(1,-1).replaceAll('""','"')}:m[3]?{t:'r',v:m[3].replaceAll('$','')}:m[4]?{t:'w',v:m[4].toUpperCase()}:{t:'o',v:m[5]})}return o}
function J(s){const t=T(s);let i=0;
const o=v=>t[i]?.t=='o'&&t[i].v==v;
const B=(n,p)=>()=>{let a=n();while(t[i]?.t=='o'&&p.includes(t[i].v)){const q=t[i++].v;a={k:'b',op:q,a,b:n()}}return a};
const Y=()=>{const a=t[i++];if(a.t=='n'||a.t=='s')return{k:'l',v:a.v};
if(a.t=='r'){const p=a.v.split(':');if(p.length<2){const q=O(p[0]);return{k:'f',c:q.c,r:q.r}}const q=O(p[0]),z=O(p[1]);return{k:'g',c1:Math.min(q.c,z.c),r1:Math.min(q.r,z.r),c2:Math.max(q.c,z.c),r2:Math.max(q.r,z.r)}}
if(a.t=='w'){if(o('(')){i++;const g=[];while(!o(')')){g.push(M());if(o(','))i++}if(o(')'))i++;return{k:'c',n:a.v,a:g}}if(a.v=='TRUE'||a.v=='FALSE')return{k:'l',v:a.v=='TRUE'};return{k:'m',v:a.v}}
if(a.v=='('){const g=M();i++;return g}};
const U=()=>o('-')||o('+')?{k:'u',op:t[i++].v,a:U()}:Y();
const Q=()=>{let a=U();for(;o('%');i++)a={k:'p',a};return a};
const M=B(B(B(B(B(Q,['^']),['*','/']),['+','-']),['&']),['=','<>','<','>','<=','>=']);
return M()}
function N(n,s,g){if(typeof n!='object')return;if(n.k=='f')return s.push(n);if(n.k=='g')return g.push(n);for(const k in n)N(n[k],s,g)}
function S(e){const A=new Map;for(const l of e){const q=l.x[0]=='=';A.set(l.r*32+l.c,{...l,a:q&&J(l.x.slice(1)),v:q?null:u(l.x)})}
const y=[...A.values()].filter(x=>x.a),D=new Map;
for(const x of y){const s=[],g=[];N(x.a,s,g);const o=new Set;for(const q of s){const z=A.get(q.r*32+q.c);if(z&&z.a)o.add(z)}for(const q of g)for(const z of y)if(z.c>=q.c1&&z.c<=q.c2&&z.r>=q.r1&&z.r<=q.r2)o.add(z);D.set(x,o)}
const C=new Set;
for(const x of y){const s=new Set,st=[...D.get(x)];while(st.length){const q=st.pop();if(q===x){C.add(x);break}if(s.has(q))continue;s.add(q);for(const v of D.get(q))st.push(v)}}
const z=x=>isFinite(x)?x:_n;
const V=(c,r)=>{const x=A.get(r*32+c);if(!x)return null;if(!x.a)return x.v;if(C.has(x))return _c;if(x.v===null)x.v=ev(x.a)??0;return x.v};
const X=/^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(%?)\s*$/i;
const n=v=>{if(k(v)===0)return v;if(v===null)return 0;if(I(v))return v;if(k(v)===2)return v?1:0;const m=X.exec(v);return!m?_v:m[2]=='%'?+m[1]/100:+m[1]};
const t=v=>k(v)===1?v:v===null?'':I(v)?v:k(v)===2?v?'TRUE':'FALSE':''+ +v.toPrecision(15);
const b=v=>v===null?!1:I(v)?v:k(v)===2?v:k(v)===0?v!==0:(q=>q=='TRUE'?!0:q=='FALSE'?!1:_v)(v.toUpperCase());
const k=v=>+v===v?0:typeof v=='string'?1:2;
const d=v=>k(v)?k(v)===1?'':!1:0;
const Y2=(a,b)=>{if(a===null)a=d(b);if(b===null)b=d(a);const x=k(a),y=k(b);if(x!==y)return x<y?-1:1;if(x===1){a=a.toLowerCase();b=b.toLowerCase()}return a<b?-1:a>b?1:0};
const Q=q=>q.k=='g'?q:q.k=='f'?{c1:q.c,r1:q.r,c2:q.c,r2:q.r}:null;
const L=q=>{const o=[];for(let r=q.r1;r<=q.r2;r++)for(let c=q.c1;c<=q.c2;c++)o.push(V(c,r));return o};
const G=(a,f)=>{const o=[];for(const x of a){const q=Q(x);if(q){for(const v of L(q)){if(I(v))return v;if(k(v)===0)o.push(v)}}else{const v=n(ev(x));if(I(v))return v;o.push(v)}}return f(o)};
const M=(v,l,t)=>{let f=-1;for(let p=0;p<l.length;p++){const x=l[p];if(x===null||v===null||I(x)||I(v)||k(x)!==k(v))continue;const q=Y2(x,v);if(t===0){if(q===0)return p}else if(t===1?q<=0:q>=0)f=p;else break}return f};
const w=v=>I(v)?v:Math.trunc(v);
const cn=(a,l,h)=>a.length>=l&&a.length<=h;
const Z={
SUM:a=>G(a,x=>z(x.reduce((s,v)=>s+v,0))),
AVERAGE:a=>G(a,x=>x.length?z(x.reduce((s,v)=>s+v,0)/x.length):_d),
MIN:a=>G(a,x=>x.reduce((m,v)=>v<m?v:m,x.length?x[0]:0)),
MAX:a=>G(a,x=>x.reduce((m,v)=>v>m?v:m,x.length?x[0]:0)),
COUNT:a=>{let s=0;for(const x of a){const q=Q(x);if(q){for(const v of L(q))if(k(v)===0)s++;continue}const v=ev(x);if(k(v)===0)s++;else if(v===!0||v===!1||(k(v)===1&&!I(n(v))))s++}return s},
IF:a=>{if(!cn(a,2,3))return _v;const v=b(ev(a[0]));if(I(v))return v;return v?ev(a[1]):a[2]?ev(a[2]):!1},
VLOOKUP:a=>{if(!cn(a,3,4))return _v;const v=ev(a[0]);if(I(v))return v;if(v===null)return _a;const q=Q(a[1]);if(q===null)return _v;const d=w(n(ev(a[2])));if(I(d))return d;const p=a[3]?b(ev(a[3])):!0;if(I(p))return p;if(d<1)return _v;if(d>q.c2-q.c1+1)return _r;const k=M(v,L({c1:q.c1,r1:q.r1,c2:q.c1,r2:q.r2}),p?1:0);return k<0?_a:V(q.c1+d-1,q.r1+k)},
INDEX:a=>{if(!cn(a,2,3))return _v;const q=Q(a[0]);if(q===null)return _v;let r=w(n(ev(a[1])));if(I(r))return r;let d=1;if(a[2]){d=w(n(ev(a[2])));if(I(d))return d}else if(q.r1===q.r2&&q.c2>q.c1){d=r;r=1}if(r<1||d<1)return _v;if(r>q.r2-q.r1+1||d>q.c2-q.c1+1)return _r;return V(q.c1+d-1,q.r1+r-1)},
MATCH:a=>{if(!cn(a,2,3))return _v;const v=ev(a[0]);if(I(v))return v;if(v===null)return _a;const q=Q(a[1]);if(q===null)return _v;let t=1;if(a[2]){t=w(n(ev(a[2])));if(I(t))return t;t=Math.sign(t)}if(q.r1!==q.r2&&q.c1!==q.c2)return _a;const k=M(v,L(q),t);return k<0?_a:k+1},
CONCAT:a=>{let s='';for(const x of a){const q=Q(x);for(const v of q?L(q):[ev(x)]){const p=t(v);if(I(p))return p;s+=p}}return s},
LEFT:a=>side(a,!0),RIGHT:a=>side(a,!1),
LEN:a=>{if(!cn(a,1,1))return _v;const v=t(ev(a[0]));return I(v)?v:v.length},
DATE:a=>{if(!cn(a,3,3))return _v;const p=a.map(x=>w(n(ev(x))));for(const v of p)if(I(v))return v;const[y,m,d]=p;if(y<1900||y>9999)return _n;const s=(Date.UTC(y,m-1,d)-P)/864e5;return s>=61&&s<=2958465?s:_n},
YEAR:a=>part(a,0),MONTH:a=>part(a,1),DAY:a=>part(a,2)};
function side(a,l){if(!cn(a,1,2))return _v;const v=t(ev(a[0]));if(I(v))return v;const s=a[1]?w(n(ev(a[1]))):1;if(I(s))return s;if(s<0)return _v;return l?v.slice(0,s):s===0?'':v.slice(-s)}
function part(a,k){if(!cn(a,1,1))return _v;let v=n(ev(a[0]));if(I(v))return v;v=Math.floor(v);if(v<61||v>2958465)return _n;return+new Date(P+v*864e5).toISOString().slice(0,10).split('-')[k]}
function ev(q){switch(q.k){
case'l':return q.v;
case'f':return V(q.c,q.r);
case'g':return _v;
case'm':return _m;
case'u':{const v=ev(q.a);if(q.op==='+')return v;const x=n(v);return I(x)?x:x===0?0:-x}
case'p':{const x=n(ev(q.a));return I(x)?x:x/100}
case'c':return Object.hasOwn(Z,q.n)?Z[q.n](q.a):_m;
case'b':{const o=q.op,a=ev(q.a),b=ev(q.b);if(o=='&'){const s=t(a);if(I(s))return s;const p=t(b);return I(p)?p:s+p}if('=<>>=<=>='.includes(o)){if(I(a))return a;if(I(b))return b;const p=Y2(a,b);return o=='='?p===0:o=='<>'?p!==0:o=='<'?p<0:o=='>'?p>0:o=='<='?p<=0:p>=0}const x=n(a);if(I(x))return x;const y=n(b);if(I(y))return y;if(o==='+')return z(x+y);if(o==='-')return z(x-y);if(o==='*')return z(x*y);if(o==='/')return y===0?_d:z(x/y);if(x===0&&y===0)return _n;if(x===0&&y<0)return _d;return z(Math.pow(x,y))}}}
return{v:V}}
const Y=v=>I(v)?v.e:v===null?'0':typeof v=='boolean'?v?'TRUE':'FALSE':typeof v=='string'?JSON.stringify(v):''+(v||0);
const{MAKEFUN_INPUT_DIR:g='/input',MAKEFUN_OUTPUT_DIR:h='/output'}=process.env;
for(const i of f.readdirSync(g).sort()){const p=g+'/'+i+'/workbook.txt';if(!f.existsSync(p))continue;const e=f.readFileSync(p,'utf8').split('\n').filter(l=>l).map(l=>{const b=l.indexOf('\t'),s=l.slice(0,b),q=O(s);return{f:s,c:q.c,r:q.r,x:l.slice(b+1)}}),s=S(e),o=h+'/'+i,l=e.filter(x=>x.x[0]=='=').map(x=>x.f+'\t'+Y(s.v(x.c,x.r)));f.mkdirSync(o,{recursive:!0});f.writeFileSync(o+'/values.txt',l.join('\n')+(l[0]?'\n':''))}
