/* パソコンに置いて使う版。保存先はこのブラウザの中と、選んだホルダー */
{const open=new Promise((o,n)=>{const r=indexedDB.open('ts-multiboard',1);r.onupgradeneeded=()=>{r.result.createObjectStore('docs');r.result.createObjectStore('files');r.result.createObjectStore('kv')};r.onsuccess=()=>o(r.result);r.onerror=()=>n(r.error)});
const tx=async(s,m,f)=>{const d=await open;return new Promise((o,n)=>{const t=d.transaction(s,m),q=f(t.objectStore(s));t.oncomplete=()=>o(q&&q.result);t.onerror=t.onabort=()=>n(t.error)})};
const mem=new Map,subs=new Set,ready=(async()=>{const d=await open;await new Promise((o,n)=>{const c=d.transaction('docs').objectStore('docs').openCursor();c.onsuccess=()=>{const x=c.result;if(x){mem.set(x.key,x.value);x.continue()}else o()};c.onerror=()=>n(c.error)})})();
const bc=new BroadcastChannel('ts-multiboard');bc.onmessage=e=>{const[k,v]=e.data;v?mem.set(k,v):mem.delete(k);subs.forEach(f=>f())};
const write=async(k,v)=>{await ready;v=v&&JSON.parse(JSON.stringify(v));await tx('docs','readwrite',s=>v?s.put(v,k):s.delete(k));v?mem.set(k,v):mem.delete(k);bc.postMessage([k,v]);subs.forEach(f=>f())};
const col=(c,w)=>({where:(f,_,v)=>col(c,[f,v]),onSnapshot(f){let on=true;const g=()=>{if(!on)return;const docs=[...mem].filter(([k,v])=>k.startsWith(c+'/')&&(!w||v[w[0]]==w[1])).map(([k,v])=>({id:k.slice(c.length+1),data:()=>v}));f({metadata:{fromCache:false},docs,size:docs.length})};subs.add(g);ready.then(g);return()=>{on=false;subs.delete(g)}}});
const db={collection:c=>col(c),doc:k=>({set:v=>write(k,v),delete:()=>write(k,null)})};
const id=()=>crypto.getRandomValues(new Uint32Array(3)).join('');
const assets={async upload(b){const i=id();await tx('files','readwrite',s=>s.put(b,i));return{id:i,url:URL.createObjectURL(b)}},delete:i=>tx('files','readwrite',s=>s.delete(i))};
const down={async save({filename,data}){const a=document.createElement('a'),u=URL.createObjectURL(data);a.href=u;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(u),6e4)}};
self.TS={box:location.hash=='#ts',print:()=>new Promise(r=>{addEventListener('afterprint',()=>setTimeout(r,500),{once:true});print()}),url:async i=>{const b=await tx('files','readonly',s=>s.get(i));if(!b)throw Error('ENOENT');return URL.createObjectURL(b)}};
self.claude={use:async k=>k=='db'?db:k=='assets'?assets:k=='downloads'?down:k=='desktop'?{window:1}:null};
navigator.storage?.persist?.().catch(()=>{});
TS.js=n=>new URL(n,document.baseURI).href;TS.json=async n=>(await fetch(n)).json();
TS.phone=matchMedia('(pointer:coarse)').matches;const save0=down.save;
/* スマホでは、できたPDFをそのままLINEやメールに渡せるようにする */
down.save=async({filename,data})=>{const f=new File([data],filename,{type:data.type});if(!TS.phone||!navigator.canShare?.({files:[f]}))return save0({filename,data});
 const d=document.createElement('div');d.id='shr';d.style.cssText='position:fixed;inset:0;z-index:20;background:#0009;display:flex;align-items:flex-end';const p=document.createElement('div');p.style.cssText='background:var(--bg);color:var(--ink);width:100%;padding:20px 16px calc(20px + env(safe-area-inset-bottom,0px));display:grid;gap:10px';const t=document.createElement('p');t.style.cssText='margin:0;font-weight:600;overflow-wrap:anywhere';t.textContent=filename+' ができました';p.append(t);d.append(p);document.body.append(d);
 const b=(x,c,f)=>{const e=document.createElement('button');e.textContent=x;e.style.cssText='min-height:54px;font-size:17px;font-weight:600;white-space:normal;'+c;e.onclick=f;p.append(e)};b('LINE・メールなど、送る先を選ぶ','background:#e3120b;color:#fff;border:0',()=>navigator.share({files:[f],title:filename}).then(()=>d.remove(),()=>{}));b('このスマホに保存する','',()=>{save0({filename,data});d.remove()});b('終わって、次の書類へ','',()=>{d.remove();document.getElementById('nxt').click()});b('閉じる','',()=>d.remove())};
/* LINEの中の画面では保存できないことがあるので、いつものブラウザーで開く */if(/ Line\//.test(navigator.userAgent)&&!/openExternalBrowser/.test(location.search))location.replace('?openExternalBrowser=1');
addEventListener('DOMContentLoaded',()=>{const e=document.getElementById('eb');if(!e)return;const a=document.createElement('a');a.href='tsukaikata.html';a.textContent='使い方を見る';a.style.cssText='display:block;margin-top:14px;padding:10px;color:var(--ink);font-size:17px';e.after(a);const c=document.createElement('p');c.style.cssText='font-size:14px;margin:26px 0 0;line-height:1.6';c.innerHTML='作った会社　<b>株式会社 竹組　TAKEGUMI</b><br>神戸の型枠工事会社です。職人さん・協力会社さん募集中<br><a href="https://www.takegumi.jp/" target="_blank" rel="noopener" style="color:inherit">ホームページ</a>';a.after(c)});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})}
