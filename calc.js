/* 金額を直す：数字の読み取りと、つながっている数字の計算 */
const NUM=/(?:[¥￥\\]\s?)?[-−▲△]?\s?(?:\d{1,3}(?:[,，]\d{3})+(?![\d])|\d+(?:\.\d+)?)/g,SUF=/^\s?(?:円|枚|本|式|個|台|人工|人|時間|日|㎡|m2|m|%|％)?\s?(?:[（(][^()（）]{1,6}[)）])?/;
const half=s=>s.replace(/[０-９，．]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248));
const toNum=s=>{s=half(String(s)).replace(/[¥￥\\円\s]/g,'').replace(/^[−▲△]/,'-').replace(/,(?=\d{3}(?:[.,]|$))/g,'');return /^-?\d+(?:\.\d+)?$/.test(s)?+s:null};
/* runs: {c:[[字,左,右]],b:下線の高さ,f:文字の大きさ} → 数字の一覧 */
function findNums(runs,ocr){const out=[];for(const r of runs){let s=half(r.c.map(c=>c[0]).join(''));if(ocr)s=s.replace(/\d[.](?=\d{3}(?!\d))/g,m=>m[0]+',');let m;NUM.lastIndex=0;while(m=NUM.exec(s)){let a=m.index;const v=toNum(m[0]);if(v==null)continue;const e=a+m[0].length,u=s.slice(e).match(SUF)[0].trimEnd(),z=e+u.length;while(r.c[a][0].trim()=='')a++;
  const pre=s.slice(0,a).replace(/[|｜\[\]「」_ー—"'\s]/g,''),left=runs.filter(o=>o!=r&&Math.abs(o.b-r.b)<r.f*.6&&o.c[0][1]<r.c[a][1]).sort((p,q)=>p.c[0][1]-q.c[0][1]).map(o=>o.c.map(c=>c[0]).join('')).join(' ');
  out.push({v,s:s.slice(a,e),u,x:r.c[a][1],y:r.c[z-1][2],e:r.c[e-1][2],b:r.b,f:r.f,pre:pre?1:0,l:(left+' '+s.slice(0,a)).normalize('NFKC').trim().slice(-30),...(r.sf?{sf:1}:{}),...(r.bd?{bd:1}:{})})}}
 for(const n of out)for(const k of['x','y','e','b','f'])n[k]=Math.round(n[k]*100)/100;return out}
const ROUND=[Math.floor,Math.round,Math.ceil],fx=v=>Math.round(v*1e6)/1e6;
function column(N,q){return N.filter(n=>n==q||n.x<q.e&&n.e>q.x&&Math.min(n.e,q.e)-Math.max(n.x,q.x)>.3*Math.min(n.e-n.x,q.e-q.x)||Math.abs(n.e-q.e)<q.f).sort((a,b)=>a.b-b.b||a.x-b.x)}
/* i番目の数字が、上の数字から計算されたものか */
function relation(C,i){const n=C[i],v=n.v,tax=/消費税|税額|内税|^税/.test(n.l),tot=/計|総額|請求/.test(n.l);if(!v)return null;
 const isTax=(b,near)=>{for(const[r,d]of[[10,100],[8,100],[10,110],[8,108]]){if(d>100&&!/内/.test(n.l))continue;for(const R of ROUND)if(b&&R(fx(b*r/d))==v&&(tax||near&&d==100&&r==10))return x=>R(fx(x*r/d))}return null};
 if(tax){for(let k=i-1;k>=0;k--){const g=isTax(C[k].v);if(g)return{t:'税',d:[C[k]],g}}}
 let s=0;for(let j=i-1;j>=0;j--){s=fx(s+C[j].v);if(s==v&&(i-j>1&&(v>=100||tot)||i-j==1&&tot&&!tax))return{t:'計',d:C.slice(j,i),g:x=>x}}
 if(tax){let s=0;for(let j=i-1;j>=0;j--){s=fx(s+C[j].v);const g=i-j>1&&isTax(s);if(g)return{t:'税',d:C.slice(j,i),g}}}
 if(tot)for(let a=i-1;a>0;a--)for(let b=a-1;b>=0;b--)if(fx(C[a].v+C[b].v)==v&&/税/.test(C[a].l))return{t:'計',d:[C[b],C[a]],g:x=>x};
 if(!tax&&C[i+1]&&i&&fx(C[i-1].v+v)==C[i+1].v){const g=isTax(C[i-1].v,true);if(g)return{t:'税',d:[C[i-1]],g}}
 return null}
/* q を val にした時に変わる数字。cur は今の値（前に直した分を含む） */
function ripple(N,q,val,cur,others=[]){const now=new Map([[q,val]]),get=n=>now.has(n)?now.get(n):cur(n),out=[],warn=[];const put=(n,v,why,on=true)=>{if(now.has(n))return;v=fx(v);now.set(n,v);out.push({n,v,why,on})};
 const row=N.filter(n=>n!=q&&Math.abs(n.b-q.b)<q.f*.5);let hitRow=false;
 for(const r of row)if(r.x>q.x&&r.v>=1)for(const o of row)if(!hitRow&&o!=r&&o.x<r.x){const R=ROUND.find(R=>R(fx(q.v*o.v))==r.v);if(R&&q.v&&o.v){hitRow=true;put(r,R(fx(val*get(o))),'数量×単価')}}
 if(!hitRow)for(const a of row)for(const b of row)if(a.x<b.x&&b.x<q.x&&a.v>1&&fx(a.v*b.v)==q.v){warn.push('数量×単価の '+q.s+' と合わなくなります。単価のほうを直すと、この金額も変わります');break}
 for(const s of[q,...out.map(o=>o.n)]){const C=column(N,s),at=C.indexOf(s);const own=s==q&&relation(C,at);if(own&&own.t=='計'&&own.d.length>1)warn.push('ここは上の数字の合計です。内訳のほうを直すと、合計は自動で変わります');
  for(let i=at+1;i<C.length;i++){const R=relation(C,i);if(R&&R.d.some(d=>now.has(d)))put(C[i],R.g(fx(R.d.reduce((t,d)=>t+get(d),0))),R.t=='税'?'消費税':'合計')}}
 for(const o of[...(/計|総額|請求/.test(q.l)?[{n:q,v:val}]:[]),...out.filter(o=>o.why!='数量×単価')].filter(o=>Math.abs(o.n.v)>=1000))for(const n of[...N,...others])if(n.v==o.n.v&&!now.has(n))put(n,o.v,'同じ数字',/請求|合計|金額|総|計|支払|税/.test(n.l));
 return{out,warn}}
