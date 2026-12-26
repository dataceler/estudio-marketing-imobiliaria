/* filme.js: grava no navegador o vídeo vertical do imóvel a partir das fotos ("passeio pelas fotos").
   Sem servidor, sem IA e sem biblioteca: canvas 2D + MediaRecorder em tempo real, música por WebAudio.
   Reproduz a aparência do passeio.py, com duas diferenças pedidas pela zona segura do Instagram: o rótulo não
   desliza com a foto e o cartão final cabe entre y = 180 e y = 833. Não usa nenhuma global do aplicativo.

   filmeSuporta()  -> boolean
   fazFilme({fotos:[{src,amb}],dur,capa,ficha:{titulo,linha,bairro,preco,fone,corretor,imob,creci,cor},logo,musica,aviso,sinal,progresso})
     -> Promise<{blob,mime,ext,segundos,capa,capaSeg,usadas,som,quadros,codec}>   (capa: posição da foto que vira a capa; sem ela, a primeira)
   Fotos em data: ou blob: (ou no mesmo endereço da página). Em file://, foto por caminho relativo suja o canvas e a gravação é recusada. */
const {filmeSuporta,fazFilme}=(()=>{
const W=720,H=1280,FPS=30,X=.5,MIN=1.2,MAX=6.5;           // quadro, transição, piso e teto de tempo por foto (s)
const SEG={t:180,b:833,l:80,r:640};                        // zona segura do Instagram em 720x1280
const NAVY='11,27,54',FF='-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
const fonte=(peso,t)=>`${peso} ${t}px ${FF}`,ease=u=>u*u*(3-2*u),lim=(v,a,b)=>Math.min(b,Math.max(a,v));
const tela=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const espera=ms=>new Promise(r=>setTimeout(r,ms));
const cancelado=()=>new DOMException('Gravação cancelada.','AbortError');

const filmeSuporta=()=>!!(window.MediaRecorder&&window.HTMLCanvasElement&&HTMLCanvasElement.prototype.captureStream);

// MP4 (H.264 + AAC) quando o navegador grava; senão WebM
function formato(som){
  const a=som?',mp4a.40.2':'',o=som?',opus':'';
  return [`video/mp4;codecs="avc1.640028${a}"`,`video/mp4;codecs="avc1.42E028${a}"`,`video/mp4;codecs="avc1.42E01F${a}"`,'video/mp4',
    `video/webm;codecs="vp9${o}"`,`video/webm;codecs="vp8${o}"`,'video/webm'].find(m=>MediaRecorder.isTypeSupported(m))||'';
}

// relógio que não depende da aba estar visível: um Worker bate o tempo; sem Worker, setInterval
function relogio(ms,f){
  let vivo=true,w=null,iv=null,u=null;
  const tique=()=>{vivo&&f()},reserva=()=>{if(vivo&&!iv)iv=setInterval(tique,ms)};
  try{
    u=URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`],{type:'text/javascript'}));
    w=new Worker(u);w.onmessage=tique;w.onerror=()=>{w.terminate();w=null;reserva()};
  }catch(e){reserva()}
  return ()=>{vivo=false;w&&w.terminate();iv&&clearInterval(iv);u&&URL.revokeObjectURL(u)};
}

// abre a foto e, se for muito maior que o quadro, reduz uma vez para não pesar a cada quadro
function abre(src,nome){
  return new Promise((ok,erro)=>{
    const im=new Image();
    try{if(/^https?:/i.test(src)&&new URL(src,location.href).origin!==location.origin)im.crossOrigin='anonymous'}catch(e){}
    im.onerror=()=>erro(new Error(`Não deu para abrir a foto${nome?' de '+nome:''}.`));
    im.onload=()=>{
      const iw=im.naturalWidth,ih=im.naturalHeight,b=Math.min(iw/W,ih/H);
      if(!iw||!ih)return im.onerror();
      if(b<=1.6)return ok({im,iw,ih});
      const k=1.3/b,c=tela(Math.round(iw*k),Math.round(ih*k)),x=c.getContext('2d');
      x.imageSmoothingQuality='high';x.drawImage(im,0,0,c.width,c.height);ok({im:c,iw:c.width,ih:c.height});
    };
    im.src=src;
  });
}

// fachada sobe, o último ambiente avança, os demais alternam direita e esquerda
function movimentos(ambs){
  let k=0;
  return ambs.map((a,i)=>/fachada|frente|pr[eé]dio|externa/i.test(a||'')?'sobe':i===ambs.length-1?'avanca':k++%2?'esq':'dir');
}

// recorte 9:16 que anda dentro da foto no instante u (0 a 1); nunca sai da imagem, qualquer proporção
function recorte(f,u,D){
  const {iw,ih,mov}=f,z=mov==='sobe'?1.22-.06*u:mov==='avanca'?1+.22*u:1+.10*u,b=Math.min(iw/W,ih/H),w=W*b/z,h=H*b/z,sx=iw-w,sy=ih-h;
  let cx=iw/2,cy=ih/2;
  if(mov==='sobe')cy=ih-h/2-sy*u;
  else if(mov==='avanca'){cx=iw*.44;cy=ih*.52}
  else{                                                    // anda no eixo que tem mais sobra, com velocidade limitada
    const hor=sx/w>=sy/h,S=hor?sx:sy,L=Math.min(.84*S,.4*D*(hor?w:h)),p=.5+(mov==='dir'?1:-1)*(u-.5)*L/(S||1);
    if(hor)cx=w/2+S*p;else cy=h/2+S*p;
  }
  return [lim(cx-w/2,0,sx),lim(cy-h/2,0,sy),w,h];
}

function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
// maior tamanho de fonte (entre t e min) em que o texto cabe na largura; se nem assim, corta com reticências
function cabe(x,txt,peso,t,min,larg){
  x.font=fonte(peso,t);while(x.measureText(txt).width>larg&&t>min)x.font=fonte(peso,--t);
  while(x.measureText(txt).width>larg&&txt.length>2)txt=txt.slice(0,-2).trimEnd()+'…';
  return [txt,t];
}
function luz(cor){
  let h=String(cor||'').replace('#','');if(h.length===3)h=h.replace(/./g,'$&$&');
  const n=parseInt(h,16);return isNaN(n)?0:(.299*(n>>16&255)+.587*(n>>8&255)+.114*(n&255))/255;
}

// rótulo do ambiente em pílula e, em peça separada, a linha da imobiliária com CRECI; faixas de 150 px desenhadas em y = 690
function rotulo(amb,linha){
  const c=tela(W,150),x=c.getContext('2d'),larg=SEG.r-SEG.l;x.textBaseline='middle';
  if(amb){
    const [t]=cabe(x,amb,600,40,24,larg-56),tw=x.measureText(t).width,x0=(W-tw)/2-28;
    x.fillStyle=`rgba(${NAVY},.67)`;rr(x,x0,10,tw+56,72,36);x.fill();x.fillStyle='#fff';x.fillText(t,x0+28,47);
  }
  if(linha){
    const [t]=cabe(x,linha,500,22,16,larg);
    x.textAlign='center';x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=6;x.shadowOffsetY=1;x.fillStyle='rgba(255,255,255,.94)';x.fillText(t,W/2,117);
  }
  return c;
}

// aviso fixo e pequeno no alto da zona segura; faixa de 44 px desenhada em y = 180
function faixa(txt){
  const c=tela(W,44),x=c.getContext('2d'),[t]=cabe(x,txt,500,19,14,SEG.r-SEG.l-36),tw=x.measureText(t).width;
  x.fillStyle=`rgba(${NAVY},.5)`;rr(x,(W-tw)/2-18,4,tw+36,34,17);x.fill();
  x.fillStyle='rgba(255,255,255,.95)';x.textBaseline='middle';x.textAlign='center';x.fillText(t,W/2,22);
  return c;
}

// cartão final: última foto desfocada sob véu marinho, tudo dentro da zona segura
function cartao(base,fi,logo,topo){
  const c=tela(W,H),x=c.getContext('2d'),b=Math.min(base.iw/W,base.ih/H),w=W*b,h=H*b,px=(base.iw-w)/2,py=(base.ih-h)/2;
  x.imageSmoothingQuality='high';
  if('filter' in x){x.filter='blur(18px)';x.drawImage(base.im,px,py,w,h,-40,-40,W+80,H+80);x.filter='none'}
  else{const p=tela(45,80),q=tela(180,320);p.getContext('2d').drawImage(base.im,px,py,w,h,0,0,45,80);q.getContext('2d').drawImage(p,0,0,180,320);x.drawImage(q,0,0,W,H)}
  x.fillStyle=`rgba(${NAVY},.72)`;x.fillRect(0,0,W,H);

  const MW=SEG.r-SEG.l,cor=fi.cor||'#0E7C74',claro=luz(cor)>.62,naCor=claro?`rgb(${NAVY})`:'#fff',it=[];   // it: [altura, folga depois, desenha(y)]
  x.textBaseline='middle';
  if(logo){                                                // logo sobre placa branca, para aparecer em qualquer fundo
    const lw=logo.naturalWidth||logo.width,lh=logo.naturalHeight||logo.height,k=Math.min(200/lw,56/lh),dw=lw*k,dh=lh*k;
    it.push([76,26,y=>{x.fillStyle='#fff';rr(x,0,y,dw+24,76,16);x.fill();x.drawImage(logo,12,y+(76-dh)/2,dw,dh)}]);
  }else if(fi.imob){                                       // sem logo: iniciais num quadrado da cor
    const ini=fi.imob.split(/\s+/).filter(p=>p.length>2||/^[A-ZÀ-Ý]/.test(p)).slice(0,2).map(p=>p[0].toUpperCase()).join('');
    it.push([76,26,y=>{x.fillStyle=cor;rr(x,0,y,76,76,18);x.fill();x.fillStyle=naCor;x.font=fonte(700,32);x.textAlign='center';x.fillText(ini,38,y+39);x.textAlign='left'}]);
  }
  if(fi.titulo){                                           // até duas linhas; respeita \n e quebra sozinho
    const quebra=t=>{x.font=fonte(700,t);const ls=[];for(const par of String(fi.titulo).split('\n')){let l='';for(const p of par.trim().split(/\s+/)){const n=l?l+' '+p:p;if(l&&x.measureText(n).width>MW){ls.push(l);l=p}else l=n}l&&ls.push(l)}return ls};
    let t=58,ls;for(;;t-=4){ls=quebra(t);if(ls.length<=2||t<=42)break}
    ls=ls.slice(0,3);const alt=Math.round(t*1.16);
    it.push([ls.length*alt,12,y=>{x.fillStyle='#fff';ls.forEach((l,k)=>{const [s]=cabe(x,l,700,t,t,MW);x.fillText(s,0,y+alt*(k+.5))})}]);
  }
  const txt=(s,peso,t,min,alt,folga,cor2)=>s&&it.push([alt,folga,y=>{const [v]=cabe(x,s,peso,t,min,MW);x.fillStyle=cor2;x.fillText(v,0,y+alt/2)}]);
  txt(fi.bairro,500,28,20,38,2,'rgba(255,255,255,.9)');
  txt(fi.linha,500,24,17,34,0,'rgba(255,255,255,.8)');
  if(it.length)it[it.length-1][1]=24;
  if(fi.preco)it.push([92,18,y=>{const [s]=cabe(x,fi.preco,700,54,34,MW-52),tw=x.measureText(s).width;x.fillStyle='rgba(255,255,255,.98)';rr(x,0,y,tw+52,92,20);x.fill();x.fillStyle=claro?`rgb(${NAVY})`:cor;x.fillText(s,26,y+47)}]);
  if(fi.fone){const z=/whats/i.test(fi.fone)?fi.fone:'WhatsApp '+fi.fone;it.push([64,24,y=>{const [s]=cabe(x,z,600,29,20,MW-52),tw=x.measureText(s).width;x.fillStyle=cor;rr(x,0,y,tw+52,64,32);x.fill();x.fillStyle=naCor;x.fillText(s,26,y+33)}])}
  txt(fi.corretor,500,22,16,32,0,'rgba(255,255,255,.92)');
  txt([fi.imob,fi.creci].filter(Boolean).join(' · '),500,22,16,32,0,'rgba(255,255,255,.92)');
  if(!it.length)return c;
  it[it.length-1][1]=0;
  const total=it.reduce((s,i)=>s+i[0]+i[1],0),livre=SEG.b-topo,k=Math.min(1,livre/total);   // se não couber, encolhe o bloco inteiro
  x.translate(SEG.l,topo+(livre-total*k)/2);x.scale(k,k);
  let y=0;for(const [alt,folga,des] of it){des(y);y+=alt+folga}
  return c;
}

async function fazFilme(o){
  o=o||{};
  const sinal=o.sinal,fim=[],prog=f=>{try{o.progresso&&o.progresso(lim(f,0,1))}catch(e){}};
  const vivo=()=>{if(sinal&&sinal.aborted)throw cancelado()};
  if(!filmeSuporta())throw new Error('Este navegador não grava vídeo.');
  if(!o.fotos||o.fotos.length<2)throw new Error('O passeio precisa de pelo menos duas fotos.');
  vivo();
  const AC=window.AudioContext||window.webkitAudioContext;let ac=null;
  if(o.musica&&AC)try{ac=new AC();fim.push(()=>ac.close().catch(()=>{}))}catch(e){ac=null}   // criado já, ainda dentro do clique
  try{
    // 1. tempos: cada foto dura passo + X; a transição de X segundos é dividida com a seguinte
    const pedido=+o.dur||15,FIM=pedido>=25?3.2:2.7;
    let n=o.fotos.length,passo=(pedido-FIM)/n;
    if(passo<MIN){n=Math.max(2,Math.floor((pedido-FIM)/MIN));passo=(pedido-FIM)/n}        // fotos demais: entram as primeiras
    passo=Math.min(passo,MAX);                                                             // fotos de menos: o vídeo sai mais curto
    const D=passo+X,tc=n*passo,T=tc+FIM,usa=o.fotos.slice(0,n);

    // 2. fotos, logo e música
    let feitos=0;prog(0);
    const fs=await Promise.all(usa.map(async f=>{const r=await abre(f.src,f.amb);prog(.1*++feitos/(n+1));return r}));
    vivo();
    let logo=null;if(o.logo)try{logo=(await abre(o.logo)).im}catch(e){}
    let buf=null;
    if(ac)try{                                             // música que não abre não derruba o vídeo: sai sem som (som:false)
      buf=await ac.decodeAudioData(await (await fetch(o.musica,sinal?{signal:sinal}:{})).arrayBuffer());
      if(ac.state!=='running')await Promise.race([ac.resume(),espera(600)]);
      if(ac.state!=='running')buf=null;
    }catch(e){buf=null}
    vivo();prog(.1);

    // 3. peças desenhadas uma vez: rótulos, aviso e cartão final
    const fi=o.ficha||{},assin=[fi.imob,fi.creci].filter(Boolean).join(' · '),mv=movimentos(usa.map(f=>f.amb));
    fs.forEach((f,i)=>{f.mov=mv[i];f.rot=rotulo(usa[i].amb)});
    const ass=assin?rotulo('',assin):null,av=o.aviso?faixa(o.aviso):null,fimC=cartao(fs[n-1],fi,logo,av?228:SEG.t);
    const cv=tela(W,H),ctx=cv.getContext('2d',{alpha:false});ctx.imageSmoothingQuality='high';
    const foto=(i,t,dx)=>{
      const f=fs[i],u=lim((t-i*passo)/D,0,1),[x,y,w,h]=recorte(f,u,D);
      ctx.drawImage(f.im,x,y,w,h,dx,0,W,H);
    };
    // o rótulo não desliza com a foto (sairia da zona segura): some na 1ª metade da transição e o novo entra na 2ª
    const nome=(i,t)=>{
      const a=lim(Math.min(i?(t-i*passo-X/2)/(X/2):t/.35,((i+1)*passo+X/2-t)/(X/2)),0,1);
      if(a>0){ctx.globalAlpha=a;ctx.drawImage(fs[i].rot,0,690);ctx.globalAlpha=1}
    };
    const quadro=t=>{
      const i=Math.min(n-1,Math.floor(t/passo)),l=t-i*passo;
      if(i>0&&l<X){const dx=Math.round(ease(l/X)*W);foto(i-1,t,-dx);foto(i,t,W-dx)}       // a foto nova empurra a anterior
      else foto(i,t,0);
      if(i>0)nome(i-1,t);nome(i,t);
      if(ass){ctx.globalAlpha=Math.min(1,t/.35);ctx.drawImage(ass,0,690);ctx.globalAlpha=1}   // imobiliária e CRECI ficam o tempo todo
      if(t>=tc){ctx.globalAlpha=ease(Math.min(1,(t-tc)/.5));ctx.drawImage(fimC,0,0);ctx.globalAlpha=1}
      if(av)ctx.drawImage(av,0,SEG.t);
    };
    let capa;const ic=Number.isInteger(o.capa)&&o.capa>0&&o.capa<n?o.capa:0,capaSeg=ic?ic*passo+X+Math.min(.9,(passo-X)/3):Math.min(.9,D/3);
    try{quadro(capaSeg);capa=await new Promise((ok,erro)=>cv.toBlob(b=>b?ok(b):erro(new Error('capa')),'image/jpeg',.86))}
    catch(e){throw new Error('Não deu para ler as fotos. Envie as fotos de novo pelo aplicativo.')}
    vivo();

    // 4. gravação em tempo real: o quadro é pedido à mão (requestFrame) a cada batida do relógio
    quadro(0);
    const st=cv.captureStream(0),tv=st.getVideoTracks()[0],pede=()=>tv.requestFrame?tv.requestFrame():st.requestFrame&&st.requestFrame();
    fim.push(()=>st.getTracks().forEach(t=>t.stop()));
    let src=null,g=null;
    if(buf){
      const d=ac.createMediaStreamDestination();src=ac.createBufferSource();g=ac.createGain();
      src.buffer=buf;src.loop=true;src.connect(g);g.connect(d);st.addTrack(d.stream.getAudioTracks()[0]);
    }
    const mime=formato(!!buf),partes=[];
    const rec=new MediaRecorder(st,{...(mime?{mimeType:mime}:{}),videoBitsPerSecond:5e6,audioBitsPerSecond:128e3});
    rec.ondataavailable=e=>e.data&&e.data.size&&partes.push(e.data);
    let quadros=0;
    await new Promise((ok,erro)=>{
      let para=()=>{},fechando=false;
      const aborta=()=>{para();try{rec.state!=='inactive'&&rec.stop()}catch(e){}erro(cancelado())};
      if(sinal){sinal.addEventListener('abort',aborta,{once:true});fim.push(()=>sinal.removeEventListener('abort',aborta))}
      fim.push(()=>para());
      rec.onerror=e=>{para();erro(e.error||new Error('A gravação falhou.'))};
      rec.onstop=ok;
      rec.start();
      const t0=performance.now();
      if(src){                                             // fade de entrada e de saída; a música volta ao início se for curta
        const a=ac.currentTime;g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(.9,a+.4);
        g.gain.setValueAtTime(.9,a+Math.max(.4,T-1.6));g.gain.linearRampToValueAtTime(0,a+T);
        src.start(a);fim.push(()=>{try{src.stop()}catch(e){}});
      }
      pede();quadros++;
      para=relogio(1000/FPS,()=>{
        const t=(performance.now()-t0)/1000;
        if(t<T){quadro(t);pede();quadros++;prog(.1+.9*t/T);return}
        if(!fechando){fechando=true;quadro(T);pede();quadros++;return}                     // último quadro, e uma batida para ele entrar
        para();rec.stop();
      });
    });
    prog(1);
    const codec=rec.mimeType||mime||'video/webm',curto=codec.split(';')[0];
    return {blob:new Blob(partes,{type:curto}),mime:curto,ext:/mp4/.test(curto)?'mp4':'webm',segundos:Math.round(T*100)/100,capa,capaSeg:Math.round(capaSeg*1000)/1000,usadas:n,som:!!buf,quadros,codec};
  }finally{fim.reverse().forEach(f=>{try{f()}catch(e){}})}
}
return {filmeSuporta,fazFilme};
})();
