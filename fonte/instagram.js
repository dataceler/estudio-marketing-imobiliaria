/* Conexão e publicação no Instagram, na conta da própria pessoa. Carrega depois de saida.js e antes de acoes.js; quem monta faz Object.assign(A,AIG).
   Não existe servidor nosso: a pessoa cria um aplicativo na Meta para a conta dela, gera a chave de acesso no painel e cola aqui.
   A chave fica no cofre do programa local, que é quem fala com a Meta (rotas /instagram/...). Esta página só a vê no instante em que a pessoa cola.
   Vídeo sai como Reels pelo envio direto do arquivo. Imagem não sai: a Meta só aceita imagem que já esteja num endereço público da internet.
   Documentação: developers.facebook.com/documentation/instagram-platform/content-publishing */
const IG_DOC='https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started',IG_PAINEL='https://developers.facebook.com/apps';
const IG_MAX_MB=24;                                                          // limite do envio pelo programa local
const IG_ESPERAS=window.IG_ESPERAS_TESTE||[4,6,10,20,30,60,60,60,50];        // segundos entre as conferências: 5 minutos no total, o teto que a Meta recomenda
const IG_TIPOS_ENVIO=['unificado','facebook'];                               // chaves com envio direto de vídeo documentado; a do login só do Instagram não tem (não confirmado com conta real)
const IG={teste:null,ocupado:false,pend:null};                               // estado de tela; a chave não mora aqui
const IG_CAMPOS=['chave','tipo','conta','usuario','desde','vencida'];
const igCon=()=>temChave('ig.chave')?{tipo:LS.pega('ig.tipo'),conta:LS.pega('ig.conta'),usuario:LS.pega('ig.usuario'),desde:LS.pega('ig.desde'),vencida:!!LS.pega('ig.vencida')}:null;
const igErro=(m,tipo='')=>Object.assign(Error(m),{tipo});
async function igPede(rota,dados={}){let r;try{r=await pedeComCofre('/instagram/'+rota,dados)}catch{throw igErro('O programa do sistema não respondeu. Abra o sistema pelo atalho "abrir" de novo.','ponte')}
 const j=r.j;if(!r.ok){if(j.tipo==='chave'&&!dados.chave&&temChave('ig.chave'))LS.poe('ig.vencida','1');throw igErro(j.erro||'O programa do sistema não respondeu.',j.tipo)}return j}
const igBase64=b=>new Promise((ok,er)=>{const r=new FileReader();r.onload=()=>{const t=String(r.result);ok(t.slice(t.indexOf(',')+1))};r.onerror=()=>er(Error('Não deu para ler o vídeo neste aparelho.'));r.readAsDataURL(b)});
const igData=d=>/^\d{4}-\d\d-\d\d$/.test(d)?d.split('-').reverse().join('/'):'';
const igTemIA=p=>!!(p.f&&Array.isArray(p.f.fotos)&&p.f.fotos.some(f=>f&&(f.ia||f.c||(f.ci&&f.ci.length))))||!!(p.vid&&p.vid.mov==='ia');
async function igGuarda(tipo,c){await chaves({acao:'aceita',mais:{'ig.tipo':tipo,'ig.conta':c.id,'ig.usuario':c.usuario,'ig.desde':new Date().toISOString().slice(0,10)}});LS.poe('ig.vencida','');IG.teste=null;IG.pend=null;if(J.open)J.close();avisa(`Instagram conectado em @${c.usuario}.`);render()}

/* por que esta peça não sai direto daqui; '' quando sai */
function igMotivo(p){const c=igCon();return p.fmt!=='video'?'imagem':!temPonte()?'ponte':!c?'conexao':c.vencida?'vencida':!IG_TIPOS_ENVIO.includes(c.tipo)?'tipo':typeof filmeReal==='function'&&!filmeReal(p)?'video':''}
const IG_PORQUE={imagem:'A Meta só aceita imagem publicada por aplicativo quando ela já está num endereço público da internet, e este sistema guarda tudo só no seu computador.',
 ponte:'A publicação direta passa pelo programa do sistema, que só funciona quando o sistema é aberto pelo atalho "abrir" neste computador.',
 conexao:'O Instagram ainda não está conectado a este sistema.',vencida:'A chave do Instagram venceu ou foi cancelada, e a Meta parou de aceitar.',
 tipo:'A chave conectada é a do login só do Instagram, e a Meta só aceita vídeo enviado do computador com a chave do login unificado ou do Facebook.',
 video:'Este vídeo ainda não é gravado neste aparelho.'};
function igManual(p,m){abre(`<div class="cor"><h2>Publicar no Instagram</h2><p>${IG_PORQUE[m]}</p><p>${['conexao','vencida','tipo'].includes(m)?'Conecte em Ajustes ou, se preferir, baixe':'Baixe'} a peça ou compartilhe pelo celular, e publique pelo aplicativo do Instagram.</p><div class="linha"><button class="bt p" data-a="baixar" data-id="${p.id}">Baixar</button><button class="bt" data-a="partilha" data-id="${p.id}">Compartilhar pelo celular</button>${['conexao','vencida','tipo'].includes(m)?'<button class="bt" data-a="instaConecta">Conectar o Instagram</button>':''}<button class="bt" data-a="fecha">Fechar</button></div></div>`)}

/* cartão da tela Ajustes */
function instaCartao(){const c=igCon(),t=IG.teste,pt=temPonte();
 return `<section class="vidro"><div class="cab" style="margin:0"><h2>Instagram</h2>${!c?est('ne','Não conectado'):c.vencida?est('er','A chave venceu'):est('ok','Conectado em @'+c.usuario)}</div><p class="sub">Publica o vídeo do imóvel como Reels na sua conta, direto daqui, com a legenda da peça.</p>
 ${c?`<p class="nota">Conta @${esc(c.usuario)}. A chave de acesso fica guardada só neste aparelho${igData(c.desde)?', desde '+igData(c.desde):''}, e segue para a Meta pelo programa do sistema neste computador.</p>
  ${c.vencida?`<p>${est('er','A Meta parou de aceitar esta chave. Gere outra no painel da Meta e conecte de novo.')}</p>`:!IG_TIPOS_ENVIO.includes(c.tipo)?`<p>${est('al','Esta chave é a do login só do Instagram. Para enviar o vídeo do computador, a Meta pede a chave do login unificado ou do Facebook.')}</p>`:''}
  ${t&&!t.rodando?`<p>${est(t.ok?'ok':'er',t.txt)}</p>`:''}<div class="linha">${c.vencida?'<button class="bt p" data-a="instaConecta">Conectar de novo</button>':''}<button class="bt" data-a="instaTesta" ${t&&t.rodando?'disabled':''}>${t&&t.rodando?'Testando':'Testar agora'}</button><button class="bt" data-a="instaSai">Desconectar</button></div>`
 :`${pt?'':`<p>${est('al','Abra o sistema pelo atalho "abrir" neste computador para conectar o Instagram.')}</p>`}<div class="linha"><button class="bt p" data-a="instaConecta">Conectar</button></div>`}
 <p class="nota">Post, story e carrossel continuam saindo por Baixar ou Compartilhar: a Meta só aceita imagem que já esteja num endereço público da internet.</p></section>`}

/* botão da peça */
function instaBotao(p){if(!p||p.fmt==='texto'||p.st!=='aprovada')return '';
 if(p.ig&&/^https:\/\/www\.instagram\.com\//.test(p.ig.link||''))return `<a class="bt" href="${esc(p.ig.link)}" target="_blank" rel="noopener">Ver no Instagram</a>`;
 if(p.ig)return '';
 return igMotivo(p)?`<button class="bt" data-a="instaPublica" data-id="${p.id}" data-manual="1">Como publicar no Instagram</button>`:`<button class="bt" data-a="instaPublica" data-id="${p.id}">${ic('enviar',18)}Publicar no Instagram</button>`}

const AIG={
 instaConecta:()=>{if(!temPonte())return abre(`<div class="cor"><h2>Conectar o Instagram</h2><p>A conexão com o Instagram funciona pelo programa do sistema neste computador: é ele que leva o vídeo até a Meta.</p><p>Abra o sistema pelo atalho "abrir" e volte a esta tela. Sem ele, baixe a peça ou compartilhe pelo celular e publique pelo aplicativo do Instagram.</p><div class="linha"><button class="bt p" data-a="fecha">Fechar</button></div></div>`);
  IG.pend=null;abre(`<form class="cor" data-f="instaChave"><h2>Conectar o Instagram</h2><p>Você faz isto uma vez. A Meta, dona do Instagram, pede que cada empresa crie o próprio acesso. É de graça e, para publicar na sua própria conta, não passa por análise da Meta.</p>
  <ol style="margin:0;padding-left:22px;display:grid;gap:10px;line-height:1.45">
  <li>Confira se a sua conta do Instagram é profissional (Empresa ou Criador de conteúdo). Conta pessoal não publica por aplicativo.</li>
  <li>Entre em <a href="${IG_PAINEL}" target="_blank" rel="noopener" style="color:inherit">developers.facebook.com/apps</a> e crie um aplicativo com o caso de uso <b>Gerenciar mensagens e conteúdo no Instagram</b>, ligado ao portfólio empresarial da sua imobiliária.</li>
  <li>No aplicativo, abra Casos de uso, Personalizar e a aba <b>Configuração da API com login unificado</b> (API setup with Unified login). Crie uma configuração e confira se a permissão <b>instagram_content_publish</b> está marcada. Para a automação de comentários, marque também <b>instagram_manage_comments</b> e <b>instagram_manage_messages</b>.</li>
  <li>Em <b>Gerar tokens de acesso</b> (Generate access tokens), adicione a sua conta como testadora do Instagram e aceite o convite no Instagram pelo navegador, em Configurações, Permissões de sites, Apps e sites, Convites para testador.</li>
  <li>Clique em <b>Gerar token</b>, copie a chave na hora, porque ela aparece uma vez só, e cole aqui embaixo.</li></ol>
  <p class="nota"><a href="${IG_DOC}" target="_blank" rel="noopener" style="color:inherit">Ver o passo a passo oficial da Meta</a>. A chave gerada pelo login do Facebook, com a conta ligada a uma Página, também serve.</p>
  <label class="campo">Chave de acesso<input name="chave" type="password" required autocomplete="off" spellcheck="false"></label>
  <p class="nota">A chave fica cifrada neste computador e vai direto para a Meta, pelo programa do sistema. Não passa por nenhum servidor nosso.</p><p class="nota" id="igErro" role="alert"></p>
  <div class="linha"><button class="bt p">Conferir e guardar</button><button class="bt" type="button" data-a="fecha">Cancelar</button></div></form>`)},
 instaEscolhe:d=>{const x=IG.pend,c=x&&x.contas[+d.v];if(!c)return avisa('Cole a chave de novo.');igGuarda(x.tipo,c).catch(e=>avisa(e.message))},
 instaTesta:async()=>{const c=igCon();if(!c||(IG.teste&&IG.teste.rodando))return;const t0=Date.now();IG.teste={rodando:true};render();
  try{const r=await igPede('teste',{tipo:c.tipo,conta:c.conta});if(r.usuario)LS.poe('ig.usuario',r.usuario);LS.poe('ig.vencida','');
   IG.teste={ok:true,txt:`Respondeu em ${Math.round((Date.now()-t0)/100)/10} s: conta @${r.usuario||c.usuario}${r.usadas!=null?`, com ${r.usadas}${r.total?' de '+r.total:''} publicações por aplicativo nas últimas 24 horas`:''}.`}}
  catch(e){IG.teste={ok:false,txt:e.message}}render()},
 instaSai:()=>{IG_CAMPOS.forEach(k=>LS.poe('ig.'+k,''));if(S.auto)Object.assign(S.auto,{exec:[],recebeu:{},feitos:{},cont:{},posts:[]});IG.teste=null;IG.pend=null;avisa('Instagram desconectado. A chave e a lista de quem recebeu mensagem foram apagadas deste aparelho.');render()},
 /* abre a confirmação (ou explica por que não dá e oferece o caminho manual) */
 instaPublica:d=>{const p=pc(+d.id);if(!p)return avisa('Não encontrei esta peça. Atualize a página e tente de novo.');if(p.fmt==='texto'||p.st!=='aprovada')return avisa('Só peça aprovada vai para o Instagram.');
  const m=igMotivo(p);if(m)return igManual(p,m);if(typeof velha==='function'&&velha(p))return avisa('Esta peça está com dado antigo do imóvel. Refaça a peça antes de publicar.');if(IG.ocupado)return avisa('Já tem uma publicação em andamento. Espere terminar.');
  abre(`<div class="cor"><h2>Publicar no Instagram</h2><p>O vídeo vai ao ar agora, como Reels, em <b>@${esc(igCon().usuario)}</b>, com a legenda abaixo. Depois de publicado, só dá para apagar pelo aplicativo do Instagram.</p><p class="nota" style="white-space:pre-line;max-height:132px;overflow:auto">${esc(p.texto)}</p>${igTemIA(p)?'<p class="nota">Este imóvel tem foto com móveis ou decoração feitos por IA: a publicação sai com o aviso de conteúdo feito por IA do Instagram.</p>':''}<p id="igAnd" role="status"></p><div class="linha"><button class="bt p" data-a="instaVai" data-id="${p.id}">Publicar agora</button><button class="bt" data-a="fecha">Cancelar</button></div></div>`)},
 /* publica: abre a publicação na Meta, envia o arquivo, espera o Instagram preparar e põe no ar */
 instaVai:async(d,b)=>{const p=pc(+d.id),c=igCon();if(!p||!c||igMotivo(p))return avisa('Não deu para começar a publicação. Feche esta janela e tente de novo.');if(IG.ocupado)return avisa('Já tem uma publicação em andamento. Espere terminar.');IG.ocupado=true;
  let msg='',etapa='';const linha=()=>document.getElementById('igAnd'),diz=m=>{msg=m;avisa(m);const l=linha();if(l)l.innerHTML=`<span class="est ne"><span class="gira"></span><span>${esc(m)}</span></span>`},bate=setInterval(()=>msg&&avisa(msg),2500);if(b)b.disabled=true;
  try{if((p.texto||'').length>2200)throw Error('A legenda passou de 2.200 letras, o limite do Instagram. Encurte o texto da peça e tente de novo.');
   diz('Preparando o vídeo.');const v=await filmePeca(p),mb=v&&v.blob?Math.round(v.blob.size/104857.6)/10:0;
   if(!v||!v.blob||!/mp4/i.test((v.ext||'')+v.blob.type))throw Error('Este navegador gravou o vídeo num formato que o Instagram não aceita. Abra o sistema no Chrome ou no Safari atualizados e monte o vídeo de novo.');
   if(v.blob.size>IG_MAX_MB*1048576)throw Error(`O vídeo ficou com ${String(mb).replace('.',',')} MB e o envio daqui vai até ${IG_MAX_MB} MB. Baixe o arquivo e publique pelo aplicativo do Instagram.`);
   diz('Abrindo a publicação no Instagram.');const {id}=await igPede('cria',{tipo:c.tipo,conta:c.conta,legenda:p.texto||'',ia:igTemIA(p),capaMs:Math.round((v.capaSeg||0)*1000)});
   diz(`Enviando o vídeo, ${String(mb).replace('.',',')} MB.`);await igPede('envia',{id,video:await igBase64(v.blob)});
   diz('O Instagram está preparando o vídeo. Costuma levar menos de um minuto.');let pronto=false;
   for(const s of IG_ESPERAS){await new Promise(r=>setTimeout(r,s*1000));const e=await igPede('estado',{tipo:c.tipo,id});if(e.erro)throw Error(e.erro);if(e.estado==='FINISHED'){pronto=true;break}}
   if(!pronto)throw Error('O Instagram demorou mais de 5 minutos para preparar o vídeo. Tente publicar de novo daqui a pouco.');
   diz('Publicando.');etapa='publica';const r=await igPede('publica',{tipo:c.tipo,conta:c.conta,id});
   clearInterval(bate);msg='';p.pub=p.foi=true;p.tirada=false;p.ig={midia:r.midia,link:r.link||'',em:Date.now()};conta(p.im,FMT[p.fmt][0]+' publicado no Instagram');
   if(J.open&&linha())abre(`<div class="cor"><h2>Publicado no Instagram</h2><p>O vídeo está no ar em <b>@${esc(c.usuario)}</b>.${/^https:\/\/www\.instagram\.com\//.test(r.link||'')?` <a href="${esc(r.link)}" target="_blank" rel="noopener" style="color:inherit">Ver no Instagram</a>`:''}</p><p class="nota">A peça foi marcada como no ar e entra no relatório do proprietário.</p><div class="linha"><button class="bt p" data-a="fecha">Fechar</button></div></div>`);
   render();avisa(`Publicado no Instagram, em @${c.usuario}.`)}
  catch(e){clearInterval(bate);msg='';const t=etapa==='publica'&&['rede','ponte','temporario'].includes(e.tipo)?'Não deu para confirmar se o vídeo foi ao ar. Confira no aplicativo do Instagram antes de tentar de novo.':e.message||'Não deu para publicar.';
   const l=linha();if(l)l.innerHTML=est('er',t);if(b&&document.contains(b)){b.disabled=false;b.textContent='Tentar de novo'}avisa(t);if(e.tipo==='chave')render()}
  finally{clearInterval(bate);IG.ocupado=false}}
};
/* a chave colada: confere na Meta de quem ela é e só então guarda */
document.addEventListener('submit',async e=>{const f=e.target;if(!f||!f.dataset||f.dataset.f!=='instaChave')return;e.preventDefault();const ch=f.chave.value.trim(),b=f.querySelector('button'),er=f.querySelector('#igErro');b.disabled=true;b.textContent='Conferindo';er.textContent='';
 try{f.chave.value='';const r=await igPede('conta',{chave:ch});if(!r.contas||!r.contas.length)throw Error('Não achei conta do Instagram ligada a esta chave.');
  if(r.contas.length>1){IG.pend={tipo:r.tipo,contas:r.contas};return abre(`<div class="cor"><h2>Qual conta?</h2><p>Esta chave alcança mais de uma conta do Instagram. Escolha em qual o sistema publica.</p><div class="linha">${r.contas.map((c,n)=>`<button class="bt" data-a="instaEscolhe" data-v="${n}">@${esc(c.usuario)}</button>`).join('')}</div><div class="linha"><button class="bt" data-a="fecha">Cancelar</button></div></div>`)}
  await igGuarda(r.tipo,r.contas[0])}
 catch(x){er.textContent=x.message;b.disabled=false;b.textContent='Conferir e guardar';f.chave.focus()}},true);
document.addEventListener('close',e=>{if(e.target&&e.target.id==='janela'&&IG.pend){IG.pend=null;chaves({acao:'solta'}).catch(()=>{})}},true);
