/* Saídas de verdade das peças: PNG da arte, ZIP e compartilhar pelo celular.
   Carrega depois de ferramentas.js e antes de acoes.js. Quem monta faz Object.assign(A,AS).
   Sem biblioteca: a arte (HTML + CSS) vira imagem por SVG foreignObject, com o CSS da arte e as fotos embutidos. */
const {pecaArquivos,podeCompartilhar,AS}=(()=>{
 /* largura e altura do arquivo, e a largura em que a arte é montada antes de ser ampliada.
    A fonte do sistema muda o espaçamento das letras conforme o tamanho. Montar em 360 ou 270 px (perto da prévia de Para revisar) e ampliar 3 ou 4 vezes
    mantém no PNG a mesma quebra de linha que a pessoa aprovou na tela. Texto e formas são ampliados como vetor e a foto entra na resolução dela.
    A ampliação é um transform CSS na própria arte: o Safari ignora a escala do viewBox dentro do foreignObject. */
 const TAM={post:[1080,1350,360],carrossel:[1080,1350,360],story:[1080,1920,270],video:[1080,1920,270]};
 const kebab=t=>String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 const nomeBase=p=>`${kebab(p.f.cod||'imovel-'+p.im)}-${kebab(FMT[p.fmt][0])}`;
 const txt=t=>new Blob(['\ufeff'+String(t).replace(/\r?\n/g,'\r\n')],{type:'text/plain;charset=utf-8'});
 const espera=ms=>new Promise(r=>setTimeout(r,ms));
 const erro=(tipo,e)=>Object.assign(new Error(tipo),{tipo,causa:e});

 /* ---------- fotos: tudo vira data URI, porque blob: não carrega dentro do foreignObject ---------- */
 const fotosProntas=new Map();
 const carrega=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(erro('foto'));i.src=src});
 const le=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(erro('foto'));r.readAsDataURL(b)});
 async function reduz(src){const i=await carrega(src),k=Math.min(1,2160/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');
  c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.92)}
 async function dataURI(src){
  if(!src)return src;if(src.startsWith('data:')&&src.length<2.5e6)return src;if(fotosProntas.has(src))return fotosProntas.get(src);
  let u;
  try{if(src.startsWith('data:'))u=await reduz(src);
   else{const b=await(await fetch(src)).blob(),o=URL.createObjectURL(b);try{u=b.size>1.8e6&&!/svg/.test(b.type)?await reduz(o):await le(b)}finally{URL.revokeObjectURL(o)}}}
  catch(e){try{u=await reduz(src)}catch(e2){throw erro('foto',e2)}}
  if(fotosProntas.size>24)fotosProntas.delete(fotosProntas.keys().next().value);
  fotosProntas.set(src,u);return u}

 /* ---------- CSS da arte: só as regras da folha que pegam em algum elemento da arte montada sozinha.
    Assim entram .arte, utilitários como .num e os ajustes gerais, e ficam de fora o tema e o lugar onde a arte aparece na tela. ---------- */
 const PSEUDO=/::?(before|after|marker|placeholder|selection|first-letter|first-line)\b/g;
 function cssDaArte(raiz){
  const pega=s=>{try{return s.split(',').some(x=>{x=x.replace(PSEUDO,'').trim();return x&&raiz.querySelector(x)})}catch{return false}};
  const anda=rs=>{let o='';for(const r of rs){
   if(r.selectorText!==undefined&&r.style){if(pega(r.selectorText))o+=r.cssText+'\n'}
   else if(r.constructor.name==='CSSFontFaceRule'){if(/data:/.test(r.cssText))o+=r.cssText+'\n'}
   else if(r.media&&r.cssRules){if(!/print/.test(r.media.mediaText)&&matchMedia(r.media.mediaText).matches)o+=anda(r.cssRules)}
   else if(r.cssRules&&!/Keyframes/.test(r.constructor.name)){const d=anda(r.cssRules);if(d)o+=`${r.cssText.slice(0,r.cssText.indexOf('{'))}{\n${d}}\n`}}return o};
  let o='';for(const f of document.styleSheets){try{o+=anda(f.cssRules)}catch{}}
  return o}

 /* ---------- HTML da arte -> PNG no tamanho final ---------- */
 const prontas=new Map(), XML_RUIM=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, PX='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
 const SAFARI=/AppleWebKit/i.test(navigator.userAgent)&&!/Chrome|Chromium|Edg\/|Android/i.test(navigator.userAgent); /* Safari e todo navegador do iPhone */
 const chave=(s,w,h)=>{let a=2166136261;for(let i=0;i<s.length;i++)a=Math.imul(a^s.charCodeAt(i),16777619);return `${w}x${h}:${s.length}:${a>>>0}`};
 const svgDe=(no,w,h)=>{let xml=new XMLSerializer().serializeToString(no).replace(XML_RUIM,'');if(xml.toWellFormed)xml=xml.toWellFormed();
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><foreignObject x="0" y="0" width="${w}" height="${h}">${xml}</foreignObject></svg>`)};
 async function png(html,w,h,lw=w){
  const z=w/lw,lh=h/z,k=chave(html,w,h)+':'+lw;if(prontas.has(k))return prontas.get(k);
  const mold=document.createElement('div');mold.innerHTML=html;const a=mold.firstElementChild;if(!a)throw erro('render');
  a.querySelectorAll('.tocar,button,video,script').forEach(x=>x.remove());
  const fotos=$$('img',a);await Promise.all(fotos.map(async i=>{i.setAttribute('src',await dataURI(i.getAttribute('src')));i.removeAttribute('loading')}));
  a.style.cssText+=`;width:${lw}px;height:${lh}px;aspect-ratio:auto;border-radius:0;margin:0;transform:scale(${z});transform-origin:0 0`;
  const raiz=document.createElement('div'),st=document.createElement('style'),cs=getComputedStyle(document.body);
  raiz.style.cssText=`width:${w}px;height:${h}px;overflow:hidden;margin:0;font-size:${cs.fontSize};line-height:${cs.lineHeight};font-weight:${cs.fontWeight};color:#111;-webkit-font-smoothing:antialiased`;
  raiz.style.fontFamily=cs.fontFamily;raiz.append(a);
  /* onde cada foto cai na arte, para conferir depois se ela foi mesmo pintada */
  const fora=document.createElement('div');fora.style.cssText='position:fixed;left:-30000px;top:0;visibility:hidden;pointer-events:none';fora.append(raiz);document.body.append(fora);
  const r=a.getBoundingClientRect(),zonas=fotos.map(i=>{const q=i.getBoundingClientRect();return [q.left-r.left,q.top-r.top,q.width,q.height]}).filter(q=>q[2]>8&&q[3]>8);fora.removeChild(raiz);document.body.removeChild(fora);
  const css=cssDaArte(raiz),vars=[...new Set(css.match(/var\(\s*--[\w-]+/g)||[])].map(v=>v.replace(/var\(\s*/,'')).filter(v=>v!=='--m'),r0=getComputedStyle(document.documentElement);
  vars.forEach(v=>{const x=r0.getPropertyValue(v);if(x)raiz.style.setProperty(v,x)});
  st.textContent=css+'*{animation:none!important;transition:none!important}';raiz.prepend(st);
  const url=svgDe(raiz,w,h),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
  const pinta=async u=>{const i=await carrega(u);if(i.decode)await i.decode().catch(()=>{});x.clearRect(0,0,w,h);x.drawImage(i,0,0,w,h)};
  /* a conferência lê uma cópia reduzida, para a tela principal continuar igual à do aplicativo */
  const mini=document.createElement('canvas'),mw=mini.width=Math.ceil(w/8),mh=mini.height=Math.ceil(h/8),mx=mini.getContext('2d',{willReadFrequently:true});
  const amostra=()=>{mx.clearRect(0,0,mw,mh);mx.drawImage(c,0,0,mw,mh);const d=mx.getImageData(0,0,mw,mh).data;
   return zonas.map(([zx,zy,zw,zh])=>{const o=[];for(let m=0;m<5;m++)for(let n=0;n<5;n++){const q=4*(Math.min(mh-1,Math.max(0,Math.round((zy+zh*(.12+.19*n))/8)))*mw+Math.min(mw-1,Math.max(0,Math.round((zx+zw*(.12+.19*m))/8))));o.push(d[q],d[q+1],d[q+2],d[q+3])}return o})};
  const pintou=(A,B)=>A.every((z,q)=>{let d=0;for(let i=0;i<z.length;i+=4){if(z[i+3]<250)return false;if(Math.abs(z[i]-B[q][i])+Math.abs(z[i+1]-B[q][i+1])+Math.abs(z[i+2]-B[q][i+2])+Math.abs(z[i+3]-B[q][i+3])>18)d++}return d>1});
  let b;
  try{
   /* O Safari costuma pintar o foreignObject antes de as fotos ficarem prontas, e aí o lugar da foto sai transparente.
      Por isso a arte é pintada uma vez sem fotos e depois repintada até cada foto aparecer, opaca, no lugar dela (ou até o limite de tentativas). */
   if(zonas.length){const vazio=raiz.cloneNode(true);$$('img',vazio).forEach(i=>i.setAttribute('src',PX));await pinta(svgDe(vazio,w,h));const base=amostra();
    for(let n=SAFARI?16:3;n--;){await pinta(url);if(pintou(amostra(),base))break;if(n)await espera(SAFARI?150:60)}}
   else await pinta(url);
   b=await new Promise((ok,no)=>{try{c.toBlob(v=>v?ok(v):no(erro('render')),'image/png')}catch(e){no(erro('render',e))}})}
  catch(e){throw e&&e.tipo?e:erro('render',e)}
  if(prontas.size>14)prontas.delete(prontas.keys().next().value);
  prontas.set(k,b);return b}

 /* ---------- uma peça -> arquivos ---------- */
 async function pecaArquivos(p,o={}){const base=o.base||nomeBase(p),passo=o.passo||(()=>{});
  if(p.fmt==='texto')return [{nome:base+'.txt',blob:txt(`${p.titulo}\n\n${p.texto}`)}];
  if(p.fmt==='video'){if(typeof filmePeca!=='function')return [];passo(1,1);let v;try{v=await filmePeca(p)}catch(e){throw erro('video',e)}if(!v||!v.blob)throw erro('video');
   const ext=String(v.ext||(/mp4/.test(v.blob.type)?'mp4':'webm')).replace(/^\./,'').toLowerCase();return [{nome:`${base}.${ext}`,blob:v.blob}]}
  const [w,h,lw]=TAM[p.fmt]||TAM.post;
  if(p.fmt==='carrossel'){const n=p.f.fotos.length+1,L=[];for(let s=0;s<n;s++){passo(s+1,n);L.push({nome:`${base}-${s+1}.png`,blob:await png(arte(p,{s}),w,h,lw)})}return L}
  passo(1,1);return [{nome:base+'.png',blob:await png(arte(p),w,h,lw)}]}

 /* ---------- ZIP sem compressão (store), com CRC32 ---------- */
 const TAB=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
 const crc32=u=>{let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=TAB[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
 async function zipar(arqs){const enc=new TextEncoder(),partes=[],central=[],d=new Date(),hora=d.getHours()<<11|d.getMinutes()<<5|d.getSeconds()>>1,dia=Math.max(0,d.getFullYear()-1980)<<9|(d.getMonth()+1)<<5|d.getDate();let pos=0;
  const cab=(tam,campos)=>{const v=new DataView(new ArrayBuffer(tam));let o=0;for(const [n,x] of campos){n===4?v.setUint32(o,x,true):v.setUint16(o,x,true);o+=n}return new Uint8Array(v.buffer)};
  for(const a of arqs){const nome=enc.encode(a.nome),dados=new Uint8Array(await a.blob.arrayBuffer()),crc=crc32(dados),t=dados.length,
    comum=[[2,20],[2,0x0800],[2,0],[2,hora],[2,dia],[4,crc],[4,t],[4,t],[2,nome.length],[2,0]];
   partes.push(cab(30,[[4,0x04034b50],...comum]),nome,dados);
   central.push(cab(46,[[4,0x02014b50],[2,20],...comum,[2,0],[2,0],[2,0],[4,0],[4,pos]]),nome);pos+=30+nome.length+t}
  const tc=central.reduce((s,x)=>s+x.length,0);
  return new Blob([...partes,...central,cab(22,[[4,0x06054b50],[2,0],[2,0],[2,arqs.length],[2,arqs.length],[4,tc],[4,pos],[2,0]])],{type:'application/zip'})}

 /* ---------- baixar, compartilhar, avisos ---------- */
 function baixa(blob,nome){const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=nome;a.rel='noopener';a.style.display='none';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
 const podeCompartilhar=()=>{try{return !!(navigator.share&&navigator.canShare&&navigator.canShare({files:[new File([new Blob(['x'],{type:'image/png'})],'peca.png',{type:'image/png'})]}))}catch{return false}};
 const noCelular=()=>{try{return matchMedia('(pointer:coarse)').matches}catch{return false}}; /* no computador, Compartilhar copia a legenda e baixa o arquivo */
 const ARTIGO={post:'o post',story:'o story',carrossel:'o carrossel',video:'o vídeo',texto:'o texto de portal'};
 const SEM_VIDEO='O vídeo ainda não sai por aqui.';
 const claro=e=>({foto:'Não consegui ler uma das fotos desta peça. Troque a foto e tente de novo.',render:'Este navegador não conseguiu montar a imagem. Tente pelo Chrome, no computador ou no celular.',video:(e&&e.causa&&e.causa.message)||'Não consegui gravar o vídeo desta vez. Tente de novo.'}[e&&e.tipo]||'Não deu para preparar o arquivo. Tente de novo.');
 const progresso=p=>(k,n)=>p.fmt==='carrossel'?`Preparando o carrossel: card ${k} de ${n}…`:p.fmt==='video'?'Gravando o vídeo. Pode levar um minuto…':`Preparando ${ARTIGO[p.fmt]}…`;
 let ocupado=false,guardado=null;
 async function tarefa(b,f){
  if(ocupado)return avisa('Ainda estou preparando o arquivo anterior. Só um instante.');
  ocupado=true;let msg='';const diz=m=>{if(m!==msg){msg=m;avisa(m)}},t=setInterval(()=>msg&&avisa(msg),2500);if(b&&b.setAttribute)b.setAttribute('aria-busy','true');
  try{const fim=await f(diz);clearInterval(t);if(fim)avisa(fim);else{const a=$('#aviso');if(a)a.classList.remove('on')}}
  catch(e){clearInterval(t);console.error('saida.js',e,e&&e.causa);avisa(claro(e))}
  finally{clearInterval(t);ocupado=false;if(b&&b.removeAttribute)b.removeAttribute('aria-busy')}}
 const achaPeca=(d,b)=>{const id=d&&d.id!=null?d.id:b&&b.closest&&((b.parentElement&&b.parentElement.querySelector('[data-id]'))||(b.closest('.im')&&b.closest('.im').querySelector('[data-a=verPeca][data-id]'))||{dataset:{}}).dataset.id;return id!=null?pc(+id):null};
 const antiga=p=>{try{return typeof velha==='function'&&!!velha(p)}catch{return false}};
 const copiaQuieto=t=>{try{return navigator.clipboard.writeText(t).then(()=>true,()=>false)}catch{return Promise.resolve(false)}};
 const tenta=async(p,o)=>{try{return await pecaArquivos(p,o)}catch(e){if(p.fmt!=='video')throw e;console.error('saida.js',e,e&&e.causa);return Object.assign([],{motivo:claro(e)})}};
 const embala=async(p,arqs)=>arqs.length===1?arqs[0]:{nome:nomeBase(p)+'.zip',blob:await zipar([...arqs,{nome:'legenda.txt',blob:txt(p.texto)}])};

 const AS={
  /* Baixar: uma peça. O botão do cartão não traz data-id, então a peça vem do vizinho com data-id. */
  baixar:(d,b)=>tarefa(b,async diz=>{const p=achaPeca(d,b);if(!p)return 'Não encontrei esta peça. Atualize a página e tente de novo.';
   const pg=progresso(p);diz(pg(1,1));const arqs=await tenta(p,{passo:(k,n)=>diz(pg(k,n))});
   if(!arqs.length)return arqs.motivo||`${SEM_VIDEO} Copie a legenda e baixe as imagens deste imóvel.`;
   const a=await embala(p,arqs);baixa(a.blob,a.nome);
   return arqs.length===1?`Pronto: 1 arquivo baixado, ${a.nome}.`:`Pronto: ${arqs.length} cards e a legenda em ${a.nome}.`}),

  /* Baixar tudo: as peças aprovadas do imóvel num ZIP, com legendas.txt. Peça com dado antigo fica de fora, como no cartão, que só mostra Refazer. */
  baixarTudo:(d,b)=>tarefa(b,async diz=>{const id=+d.id,T=doIm(id,'aprovada'),P=T.filter(p=>!antiga(p)),ant=T.length-P.length,i=im(id);if(!T.length)return 'Este imóvel ainda não tem peça aprovada.';
   if(!P.length)return `${ant===1?'A peça deste imóvel está':'As peças deste imóvel estão'} com dado antigo. Refaça antes de baixar.`;
   const cod=kebab((i&&i.cod)||P[0].f.cod||'imovel-'+id),arqs=[],leg=[],vez={};let semVideo=0,falhou=0;
   for(let n=0;n<P.length;n++){const p=P[n],b0=nomeBase(p),q=vez[b0]=(vez[b0]||0)+1,base=q>1?`${b0}-${q<27?String.fromCharCode(96+q):q}`:b0,pg=progresso(p),onde=`Peça ${n+1} de ${P.length}. `;
    diz(onde+pg(1,1));let L=[];
    try{L=await tenta(p,{base,passo:(k,t)=>diz(onde+pg(k,t))})}catch(e){console.error('saida.js',e,e&&e.causa);falhou++;continue}
    if(!L.length){semVideo++;continue}
    arqs.push(...L);if(p.fmt!=='texto')leg.push(`${FMT[p.fmt][0].toUpperCase()} (${L.length>1?`${L[0].nome} a ${L[L.length-1].nome}`:L[0].nome})\n\n${p.texto}`)}
   if(!arqs.length)return falhou?claro():`${SEM_VIDEO} Não há outra peça aprovada para baixar.`;
   if(leg.length)arqs.push({nome:'legendas.txt',blob:txt(`${i?`${i.cod}: ${curto(i)}`:cod}\nLegendas das peças de rede social\n\n${leg.join('\n\n----------------------------------------\n\n')}\n`)});
   diz('Juntando os arquivos…');const nome=`${cod}-pecas.zip`;baixa(await zipar(arqs),nome);
   return `Pronto: ${pl(arqs.length,'arquivo','arquivos')} em ${nome}.${semVideo?' '+SEM_VIDEO:''}${falhou?` ${pl(falhou,'peça não saiu','peças não saíram')}: tente de novo.`:''}${ant?` ${pl(ant,'peça com dado antigo ficou','peças com dado antigo ficaram')} de fora: refaça antes.`:''}`}),

  /* Compartilhar: no celular (toque) manda os arquivos com a legenda pela folha do sistema; no computador, ou sem canShare, copia a legenda e baixa o arquivo. */
  partilha:(d,b)=>tarefa(b,async diz=>{const p=achaPeca(d,b);if(!p)return 'Não encontrei esta peça. Atualize a página e tente de novo.';
   const manda=podeCompartilhar()&&noCelular(),copiou=copiaQuieto(p.texto),pg=progresso(p);diz(pg(1,1));
   const sinal=`${p.id}|${p.ver}|${p.titulo}|${p.texto}`,arqs=guardado&&guardado.sinal===sinal&&guardado.ate>Date.now()?guardado.arqs:await tenta(p,{passo:(k,n)=>diz(pg(k,n))});guardado=null;
   if(manda&&arqs.length){const files=arqs.map(a=>new File([a.blob],a.nome,{type:a.blob.type||'application/octet-stream'}));
    if(navigator.canShare({files})){try{await navigator.share({files,text:p.texto});return `Pronto: ${pl(files.length,'arquivo enviado','arquivos enviados')} para compartilhar.${await copiou?' A legenda também está copiada.':''}`}
     catch(e){if(e&&e.name==='AbortError')return '';if(e&&e.name==='NotAllowedError'){guardado={sinal,arqs,ate:Date.now()+180000};return 'Arquivo pronto. Toque em Compartilhar de novo.'}}}}
   const ok=await copiou;
   if(!arqs.length){const m=`Legenda copiada. ${arqs.motivo||SEM_VIDEO}`;if(ok)return m;await copiar(p.texto,m);return ''}
   const a=await embala(p,arqs),fim=`Legenda copiada e ${a.nome} baixado. Agora é postar e colar a legenda.`;baixa(a.blob,a.nome);
   if(ok)return fim;await copiar(p.texto,fim);return ''})};
 return {pecaArquivos,podeCompartilhar,AS}})();
