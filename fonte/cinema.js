/* Vídeo de verdade das peças: gravado neste aparelho com filme.js, para qualquer imóvel e qualquer ordem.
   Usa as fotos como estão na ficha (tratadas, se foram). Carrega antes de acoes.js. */
const FILMES=new Map();let filmeN=0,filmeAgora=null;
const filmeReal=p=>!!p&&p.fmt==='video'&&ehPasseio(p)&&p.vid.mov!=='ia'&&typeof filmeSuporta==='function'&&filmeSuporta()&&trechos(p).length>=2;
const filmeChave=p=>{const m=S.marca,a=ass(p.quem),f=p.f;return JSON.stringify([trechos(p).map(x=>{const s=srcDe(x);return [s.length,s.slice(-48),x.amb]}),p.titulo,p.vid.dur,p.vid.capa??-1,p.vid.mus,(S.trilha||'').slice(-24),p.mom,f.preco,f.neg,f.bairro,f.tipo,fatos(f),a.nome,a.fone,m.nome,m.creci,m.cor,(m.logo||'').slice(-48)])};
async function filmesGuarda(){if(S.tranca)return;try{const c=cifrado(),L=[...FILMES].filter(([,v])=>v.st==='pronto').slice(-4),m=TXT.faz(JSON.stringify(L.map(([k,v])=>[k,{ext:v.ext,capaSeg:v.capaSeg||0,t:v.blob.type,ct:v.capaB?.type||''}]))),r={c:c?1:0,m:new Blob([c?await cifra(DK,m):m]),B:[]};
 for(const [,v] of L)r.B.push([c?await fechaB(v.blob):v.blob,!v.capaB?null:c?await fechaB(v.capaB):v.capaB]);await dbOp('readwrite',s=>s.put(r,'filmes'))}catch{}}
async function filmesLe(){const r=await dbOp('readonly',s=>s.get('filmes'));if(!r||!r.m)return r||[];if(r.c&&!DK)return [];const u=new Uint8Array(await r.m.arrayBuffer()),M=JSON.parse(TXT.le(r.c?await decifra(DK,u):u)),b=async(x,t)=>!x?null:r.c?abreB(x,t):x;
 return Promise.all(M.map(async([k,v],n)=>[k,{...v,blob:await b(r.B[n][0],v.t),capaB:await b(r.B[n][1],v.ct)}]))}
async function filmesVoltam(){try{const L=await filmesLe();L.forEach(([k,v])=>{const e={st:'pronto',id:++filmeN,k,blob:v.blob,ext:v.ext,capaB:v.capaB,capaSeg:v.capaSeg||0,url:_criaURL(v.blob),capa:v.capaB?_criaURL(v.capaB):''};e.pr=Promise.resolve(e);FILMES.set(k,e)})}catch{}}
function filmeDe(p){const k=filmeChave(p);let e=FILMES.get(k);if(e)return e;
 if(filmeAgora&&filmeAgora.st==='montando'){filmeAgora.ctl.abort();FILMES.delete(filmeAgora.k)} // um vídeo por vez: pedir outro cancela o anterior
 e={st:'montando',pct:0,id:++filmeN,k,ctl:new AbortController(),dur:+p.vid.dur||15,novo:true};FILMES.set(k,e);filmeAgora=e;
 const m=S.marca,a=ass(p.quem),f=p.f,off=['reservado','fechado'].includes(p.mom),fs=trechos(p);
 const o={fotos:[],dur:e.dur,capa:Math.max(0,caminho(f.fotos,p.vid.ord).indexOf(p.vid.capa)),ficha:{titulo:p.titulo,linha:[f.tipo,...fatos(f)].join(' · '),bairro:f.bairro,preco:off?selo(p):preco(f),fone:a.fone,corretor:a!==m?a.nome:'',imob:m.nome,creci:m.creci,cor:m.cor},logo:m.logo||null,musica:p.vid.mus==='sem'||!S.trilha?null:S.trilha,aviso:null,sinal:e.ctl.signal,
  progresso:x=>{e.pct=x;document.querySelectorAll(`[data-filme="${e.id}"]`).forEach(n=>n.textContent=filmeFrase(e))}};
 // no vídeo o nome e o CRECI já vão na tela: a foto entra tratada, sem marca d'água colada; foto sem nome de ambiente vai sem rótulo
 e.pr=(async()=>{for(const x of fs)o.fotos.push({amb:semNome(x.amb)?'':x.amb,src:x.mk&&x.o?(x.tr?_criaURL(await ferBlob(x,{est:x.tr})):x.o):srcDe(x)});const r=await fazFilme(o);
  Object.assign(e,{st:'pronto',blob:r.blob,ext:r.ext,capaSeg:r.capaSeg||0,capaB:r.capa||null,url:_criaURL(r.blob),capa:r.capa?_criaURL(r.capa):''});
  if(r.usadas<fs.length)avisa(`O vídeo usou as ${r.usadas} primeiras fotos. Para entrar mais, escolha 30 segundos.`);else if(r.segundos<e.dur-3)avisa(`O vídeo ficou com ${Math.round(r.segundos)} segundos, porque são poucas fotos.`);filmesGuarda();return e})();
 e.pr.catch(x=>{if(x&&x.name==='AbortError')return;e.st='erro';e.erro=x&&x.message||''}).finally(()=>{if(document.querySelector(`[data-filme="${e.id}"]`))render()});
 if(FILMES.size>6){const [k0,v0]=FILMES.entries().next().value;if(v0.st!=='montando'){if(v0.url)URL.revokeObjectURL(v0.url);FILMES.delete(k0)}}return e}
const filmeFrase=e=>`Montando o vídeo, ${Math.round(e.pct*100)}%. Leva uns ${e.dur} segundos.`;
const filmePeca=async p=>{if(!filmeReal(p))throw Error('Este vídeo ainda não é gravado neste aparelho.');const e=await filmeDe(p).pr;return {blob:e.blob,ext:e.ext,capaSeg:e.capaSeg||0}};
/* o que a arte do vídeo mostra: o vídeo pronto, o andamento, ou nada (aí vale a arte parada com o botão de tocar) */
function filmeArte(p,st){if(!filmeReal(p))return '';const e=FILMES.get(filmeChave(p)),x=trechos(p)[0];if(!e)return '';
 if(e.st==='pronto'){const auto=e.novo?'autoplay':'';e.novo=false;return `<div class="arte v" ${st}><video src="${e.url}" ${e.capa?`poster="${e.capa}"`:''} controls playsinline loop ${auto} aria-label="Vídeo do imóvel"></video></div>`}
 return `<div class="arte v" ${st}><img class="f" src="${esc(srcDe(x))}" alt=""><div class="fm" role="status">${e.st==='erro'?`<span>Não deu para montar o vídeo${e.erro?': '+esc(e.erro):'.'} <button class="lk" data-a="filmeDeNovo">Tentar de novo</button></span>`:`<span class="gira"></span><span data-filme="${e.id}">${filmeFrase(e)}</span>`}</div></div>`}
const pvVideo=()=>({...pvPeca(),fmt:'video',ver:1,vid:S.criar.vid});
const filmeDaTela=()=>rota()[0]==='revisar'?pc(S.rev):rota()[0]==='video'?pvVideo():null;
