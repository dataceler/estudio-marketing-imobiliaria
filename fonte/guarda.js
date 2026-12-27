/* Guarda os dados neste aparelho (IndexedDB), inclusive as fotos enviadas. Com senha criada, tudo vai cifrado (ver seguranca.js). Carrega antes de acoes.js. */
const BL=new Map(),_criaURL=URL.createObjectURL.bind(URL);
URL.createObjectURL=b=>{const u=_criaURL(b);if(b instanceof Blob&&/^(image|audio)\//.test(b.type))BL.set(u,b);return u};
const GV=6,GK='estado',FORA=['gerando','desf','aberta','pend','sujo','base','tranca'];
const dbOp=(modo,f,banco='mkt-imob')=>new Promise((ok,er)=>{const r=indexedDB.open(banco,1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onerror=()=>er(r.error);
 r.onsuccess=()=>{const d=r.result,t=d.transaction('k',modo),q=f(t.objectStore('k'));t.oncomplete=()=>{d.close();ok(q&&q.result)};t.onerror=t.onabort=()=>{d.close();er(t.error)}}});
function blobsDe(o,ac=new Set(),v=new Set()){if(typeof o==='string'){if(o.startsWith('blob:'))ac.add(o)}else if(o&&typeof o==='object'&&!v.has(o)){v.add(o);for(const k in o)blobsDe(o[k],ac,v)}return ac}
let gPronto=false,gT=0,gErro='';
let gFechado=null,gLer='',gVisto=0,gOutra=false;   // gFechado: o que está guardado e ainda não foi aberto pela senha; gLer: não deu para ler (aí nada é gravado por cima); gVisto: a última gravação que esta janela conhece
const cifB=new WeakMap();   // cada foto é cifrada uma vez só
async function fechaB(b){const k=DK,m=cifB.get(b);if(m&&m.k===k)return m.c;const c=new Blob([await cifra(k,new Uint8Array(await b.arrayBuffer()))]);cifB.set(b,{k,c});return c}
const abreB=async(c,tipo)=>{const b=new Blob([await decifra(DK,new Uint8Array(await c.arrayBuffer()))],{type:tipo});cifB.set(b,{k:DK,c});return b};
// o que a tela de entrada precisa mostrar antes da senha: nome da imobiliária, cor, logo e quem pode entrar
const porta=()=>({nome:S.marca.nome,cor:S.marca.cor,logo:BL.get(S.marca.logo)||null,dono:{...S.dono},eq:S.equipe.map(e=>e.senha?{nome:e.nome,papel:e.papel,sal:e.sal,voltas:e.voltas,emb:e.emb,senha:e.senha}:{nome:'',papel:'corretor'})});
async function gravaJa(){if(!gPronto||trancadaGuarda())return;const e={};for(const k in S)if(!FORA.includes(k))e[k]=S[k];e.fer={...S.fer,ocupado:false,ceu:false,iaq:''};e.ia={...S.ia,teste:{},ponte:null,ver:'',quer:null,medindo:''};
 const vivos=blobsDe(S);for(const u of [...BL.keys()])if(!vivos.has(u))BL.delete(u);const usados=blobsDe(e),L=[...BL].filter(([u])=>usados.has(u));
 // o texto vai sempre num arquivo à parte (Blob), nunca dentro do banco: o banco do navegador guarda por tempo indeterminado o que já foi trocado, e um arquivo trocado é apagado na hora.
 try{const r={v:GV},t=TXT.faz(JSON.stringify(e)),c=cifrado();if(c){r.c=1;r.porta=porta()}r.dados=new Blob([c?await cifra(DK,t):t]);r.blobs=[];for(const [u,b] of L)r.blobs.push([u,b.type,c?await fechaB(b):b]);r.quando=Math.max(Date.now(),gVisto+1);let outra=false;
  await dbOp('readwrite',s=>{const q=s.get(GK);q.onsuccess=()=>{if(q.result&&q.result.quando!==gVisto){outra=true;return}s.put(r,GK)};return q});
  if(outra){gOutra=true;avisa('O estúdio foi mudado em outra janela. Recarregue esta tela para continuar: o que você fizer aqui não será guardado.');return}gVisto=r.quando;gErro=''}
 catch(x){const antes=gErro;gErro=String(x&&x.message||x);if(!antes)avisa('Não deu para guardar neste aparelho. Pode faltar espaço: baixe o que precisa antes de fechar.')}}
const trancadaGuarda=()=>S.tranca||!!gFechado||!!gLer||gOutra;
let gFila=Promise.resolve();const salva=()=>gFila=gFila.then(gravaJa,gravaJa);   // uma gravação por vez, na ordem
const agendaSalva=()=>{if(!gPronto)return;clearTimeout(gT);gT=setTimeout(salva,700)};
function poeEstado(estado,blobs){const mapa=new Map(blobs.map(([u,b])=>[u,URL.createObjectURL(b)]));
 (function troca(o,v){if(!o||typeof o!=='object'||v.has(o))return;v.add(o);for(const k in o){const x=o[k];if(typeof x==='string'){if(mapa.has(x))o[k]=mapa.get(x);else if(x.startsWith('blob:')&&k==='src'){if(o.o&&!o.o.startsWith('blob:'))o.src=o.o;else delete o.src;delete o.o;delete o.tr;delete o.mk}}else troca(x,v)}})(estado,new Set());
 delete estado.lead;delete estado.iniIm;Object.assign(S,estado,{gerando:null,desf:null,aberta:false})}
// 'vazio': nada guardado; 'ok': aberto; 'fechado': cifrado, espera a senha; 'erro': existe e não deu para ler
async function restaura(){let r;try{r=await dbOp('readonly',s=>s.get(GK))}catch(x){gLer=String(x&&x.message||x)||'erro';return 'erro'}if(!r)return 'vazio';gVisto=r.quando||0;if(r.v<GV||!(r.estado||r.dados))return 'vazio';if(r.v>GV){gLer='versao';return 'erro'}
 if(r.c){gFechado=r;const p=r.porta;Object.assign(S.marca,{nome:p.nome,cor:p.cor,logo:p.logo?URL.createObjectURL(p.logo):''});S.dono=p.dono;S.equipe=p.eq;return 'fechado'}
 try{if(r.estado)poeEstado(r.estado,r.blobs||[]);else poeEstado(JSON.parse(await r.dados.text()),r.blobs.map(([u,t,b])=>[u,b]));return 'ok'}catch(x){gLer=String(x&&x.message||x)||'erro';return 'erro'}}
// abre o que estava cifrado, com a chave que a senha revelou
async function abreGuardado(){const r=gFechado;if(!r)return;const e=JSON.parse(TXT.le(await decifra(DK,new Uint8Array(await r.dados.arrayBuffer())))),L=[];for(const [u,t,c] of r.blobs||[])L.push([u,await abreB(c,t)]);poeEstado(e,L);gFechado=null}
const dbSome=banco=>new Promise(ok=>{const r=indexedDB.deleteDatabase(banco);r.onsuccess=()=>ok(true);r.onerror=r.onblocked=()=>ok(false)});
async function apagaTudo(){clearTimeout(gT);gPronto=false;await gFila.catch(()=>{});try{await dbOp('readwrite',s=>{s.delete(GK);s.delete('filmes')});await dbSome('mkt-imob');gVisto=0}catch{}}
addEventListener('visibilitychange',()=>{if(document.hidden&&gPronto){clearTimeout(gT);salva()}});
