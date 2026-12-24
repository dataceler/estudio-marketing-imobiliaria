/* Guarda os dados neste aparelho (IndexedDB), inclusive as fotos enviadas. Carrega antes de acoes.js. */
const BL=new Map(),_criaURL=URL.createObjectURL.bind(URL);
URL.createObjectURL=b=>{const u=_criaURL(b);if(b instanceof Blob&&/^(image|audio)\//.test(b.type))BL.set(u,b);return u};
const GV=6,GK='estado',FORA=['gerando','desf','aberta','pend','sujo','base','tranca'];
const dbOp=(modo,f)=>new Promise((ok,er)=>{const r=indexedDB.open('mkt-imob',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onerror=()=>er(r.error);
 r.onsuccess=()=>{const d=r.result,t=d.transaction('k',modo),q=f(t.objectStore('k'));t.oncomplete=()=>{d.close();ok(q&&q.result)};t.onerror=t.onabort=()=>{d.close();er(t.error)}}});
function blobsDe(o,ac=new Set(),v=new Set()){if(typeof o==='string'){if(o.startsWith('blob:'))ac.add(o)}else if(o&&typeof o==='object'&&!v.has(o)){v.add(o);for(const k in o)blobsDe(o[k],ac,v)}return ac}
let gPronto=false,gT=0,gErro='';
async function salva(){if(!gPronto)return;const e={};for(const k in S)if(!FORA.includes(k))e[k]=S[k];e.fer={...S.fer,ocupado:false,ceu:false,iaq:''};e.ia={...S.ia,teste:{},ponte:null,ver:'',quer:null,medindo:''};
 const vivos=blobsDe(S);for(const u of [...BL.keys()])if(!vivos.has(u))BL.delete(u);const usados=blobsDe(e);
 try{await dbOp('readwrite',s=>s.put({v:GV,quando:Date.now(),estado:e,blobs:[...BL].filter(([u])=>usados.has(u))},GK));gErro=''}catch(x){const antes=gErro;gErro=String(x&&x.message||x);if(!antes)avisa('Não deu para guardar neste aparelho. Pode faltar espaço: baixe o que precisa antes de fechar.')}}
const agendaSalva=()=>{if(!gPronto)return;clearTimeout(gT);gT=setTimeout(salva,700)};
async function restaura(){let r;try{r=await dbOp('readonly',s=>s.get(GK))}catch{return false}if(!r||r.v!==GV||!r.estado)return false;
 try{const mapa=new Map((r.blobs||[]).map(([u,b])=>[u,URL.createObjectURL(b)]));
  (function troca(o,v){if(!o||typeof o!=='object'||v.has(o))return;v.add(o);for(const k in o){const x=o[k];if(typeof x==='string'){if(mapa.has(x))o[k]=mapa.get(x);else if(x.startsWith('blob:')&&k==='src'){if(o.o&&!o.o.startsWith('blob:'))o.src=o.o;else delete o.src;delete o.o;delete o.tr;delete o.mk}}else troca(x,v)}})(r.estado,new Set());
  Object.assign(S,r.estado,{gerando:null,desf:null,aberta:false});return true}catch{return false}}
async function apagaTudo(){clearTimeout(gT);gPronto=false;try{await dbOp('readwrite',s=>{s.delete(GK);s.delete('filmes')})}catch{}}
addEventListener('visibilitychange',()=>{if(document.hidden&&gPronto){clearTimeout(gT);salva()}});
