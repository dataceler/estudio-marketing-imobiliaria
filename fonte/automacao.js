/* automacao.js: "comenta e recebe". Quem comenta a palavra-chave num post recebe a resposta no comentário e a mensagem no direct.
   Carrega depois de instagram.js e antes de acoes.js; quem monta faz Object.assign(A,AAU).
   Não existe servidor nosso para a Meta avisar de cada comentário, então esta tela confere os comentários de minuto em minuto,
   enquanto o estúdio está aberto, e decide aqui mesmo. O programa local só lê e envia (rotas /instagram/posts, comentarios e responde).
   As regras (como a palavra casa, uma vez por pessoa, prazo de 6 dias, direct antes da resposta pública) seguem o que a Meta aceita e o que evita mensagem repetida. */
IC.balao='M4 5h16v11H10l-5 4v-4H4z';IC.grafico='M4 20h16M7 20v-7M12 20V5M17 20v-10';
S.auto={lista:[],exec:[],feitos:{},cont:{},recebeu:{},nunca:'',teste:'',prox:1,ult:0,erro:'',espera:0,recusas:0,posts:[]};
const AU={ed:null,aba:'construtor',rodando:false,sim:null,pv:0,palavra:''};          // estado de tela, não é guardado
const AU_PRAZO=6*864e5,AU_LOTE=5,AU_CADA=60000,AU_DM_BYTES=1000,AU_PUB_MAX=2200,AU_EXEC=400;
const AU_ST={rascunho:['ne','Rascunho'],teste:['al','Em teste'],ligada:['ok','Ligada'],pausada:['al','Pausada']};
const AU_EX={fila:['ne','Na fila'],aguardando:['ne','Esperando a automação religar'],executando:['ne','Enviando'],enviada:['ok','Enviada'],nao_enviada:['ne','Não enviada'],falhou:['er','Falhou'],incerto:['al','Confira no Instagram se saiu']};
const AU_MOTIVO={nao_contatar:'a pessoa está na lista de quem nunca recebe',ja_recebeu:'a pessoa já recebeu desta automação',prazo:'passaram 6 dias do comentário',desligada:'a automação foi desligada antes'};
const auBytes=t=>new TextEncoder().encode(t).length,auArroba=u=>String(u||'').trim().toLowerCase().replace(/^@+/,''),auHora=t=>new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const auNunca=()=>S.auto.nunca.split(/[\s,;]+/).map(auArroba).filter(Boolean),auDe=id=>S.auto.lista.find(a=>a.id===+id),auPost=id=>S.auto.posts.find(p=>p.id===id);
const auLigada=()=>S.eu<0&&S.auto.lista.some(a=>a.st==='ligada'||a.st==='teste');        // o aplicativo pergunta isto antes de fechar a janela

/* --- a palavra-chave: minúsculas, sem acento, sem pontuação e sem emoji. "Agênte!", "AGENTE" e "🔥agente🔥" viram "agente" --- */
const auNorm=t=>String(t||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[‘’ʼ]/g,"'").replace(/[^\p{L}\p{N}'-]+/gu,' ').split(' ').map(p=>p.replace(/^['-]+|['-]+$/g,'')).filter(Boolean);
// devolve a palavra que casou, como foi cadastrada, ou ''. "quero o AGENTE!" casa com agente; "reagente" não.
function auCasa(texto,a){const c=auNorm(texto);if(!c.length)return '';const tudo=c.join(' ');
 for(const p of a.palavras){const al=auNorm(p);if(!al.length)continue;if(a.modo==='exato'?tudo===al.join(' '):c.some((_,i)=>al.every((w,k)=>c[i+k]===w)))return p}return ''}

/* --- o que sai --- */
const auSlug=t=>auNorm(t).join('-').slice(0,60)||'automacao';
// o link do direct ganha a origem, para o site da imobiliária saber de onde veio a visita; link de WhatsApp fica como está
function auLink(a,midia){let u;try{u=new URL(a.link.trim())}catch{return ''}if(u.protocol!=='https:')return '';
 if(!/(^|\.)(wa\.me|whatsapp\.com)$/.test(u.hostname)&&!u.searchParams.has('utm_source')){u.searchParams.set('utm_source','instagram');u.searchParams.set('utm_medium','comenta_e_recebe');u.searchParams.set('utm_campaign',auSlug(a.nome));if(midia)u.searchParams.set('utm_content',midia)}return u.toString()}
function auTextoDM(a,midia){const l=auLink(a,midia),t=a.dm.trim();return /\{\{\s*link\s*\}\}/i.test(t)?t.replace(/\{\{\s*link\s*\}\}/gi,l):l?t+'\n'+l:t}
// o que impede de ligar. Lista vazia: pode ligar.
function auProblemas(a){const P=[],n=a.palavras.map(p=>auNorm(p).join(' ')),dm=a.dm.trim(),pub=a.pub.map(v=>v.trim()).filter(Boolean);
 if(!a.nome.trim())P.push('Dê um nome à automação.');
 if(!n.length)P.push('Cadastre pelo menos uma palavra-chave.');
 if(n.some(p=>!p))P.push('Há palavra-chave só com símbolo ou emoji: ela nunca casaria.');
 if(new Set(n).size<n.length)P.push('Há palavras-chave repetidas (caixa, acento e pontuação não contam).');
 if(!dm)P.push('Escreva a mensagem do direct.');
 if(a.link.trim()&&!auLink(a,''))P.push('O link precisa começar com https://.');
 if(/\{\{\s*link\s*\}\}/i.test(dm)&&!a.link.trim())P.push('A mensagem usa {{link}}, mas o link está vazio.');
 const sobra=dm.replace(/\{\{\s*link\s*\}\}/gi,'');if(/\{\{|\}\}|<<\s*pendente/i.test(sobra))P.push('A mensagem do direct tem marcação que não vai ser trocada. A única que existe é {{link}}.');
 if(dm&&auBytes(auTextoDM(a,'17900000000000000'))>AU_DM_BYTES)P.push('A mensagem do direct passou do tamanho que o Instagram aceita. Encurte o texto.');
 if(new Set(pub).size<pub.length)P.push('Há respostas públicas iguais.');
 if(pub.some(v=>v.length>AU_PUB_MAX))P.push('Uma resposta pública passou de 2.200 letras.');
 if(pub.some(v=>/\{\{|\}\}|https?:\/\//i.test(v)))P.push('A resposta pública vai para todo mundo que lê o post: tire a marcação e o link. O link vai só no direct.');
 // resposta pública com a palavra-chave faria a automação responder a si mesma
 const outras=S.auto.lista.filter(o=>o.id!==a.id&&o.st!=='rascunho'&&(!o.post||!a.post||o.post===a.post));
 if(pub.some(v=>auCasa(v,a)||outras.some(o=>auCasa(v,o))))P.push('A resposta pública contém uma palavra-chave. Troque o texto, senão a automação responderia a ela mesma.');
 if(outras.some(o=>o.palavras.some(p=>n.includes(auNorm(p).join(' ')))))P.push('Outra automação ativa já usa uma destas palavras no mesmo post.');
 return P}

/* --- a decisão: o que um comentário gera nesta automação. null = nada; senão o estado da resposta ---
   Cada condição vem com o rótulo, para o simulador mostrar todas. */
function auCondicoes(c,a,x){const L=[],p=(r,ok,motivo)=>L.push({r,ok,motivo:motivo||''}),eu=auArroba(x.eu);
 p('Não é comentário da sua própria conta',!(eu&&auArroba(c.autor)===eu)&&!(x.conta&&c.autorId===x.conta));
 p('É no post desta automação',!a.post||a.post===c.midia);
 p('Não é resposta a outro comentário, ou as respostas valem',a.respostas||!c.pai);
 p('Tem a palavra-chave',!!auCasa(c.texto,a));
 if(a.st==='teste')p('É da conta de teste',!!auArroba(x.teste)&&auArroba(c.autor)===auArroba(x.teste));
 else if(a.desde)p('Foi feito depois de ligar',c.quando>=a.desde);
 p('Não está na lista de quem nunca recebe',!x.nunca.includes(auArroba(c.autor)),'nao_contatar');
 if(a.umaVez&&a.st!=='teste')p('Ainda não recebeu desta automação',!x.recebeu,'ja_recebeu');
 p('Está dentro do prazo de 6 dias',x.agora-c.quando<=AU_PRAZO,'prazo');return L}
function auDecide(c,a,x){if(!['ligada','teste','pausada'].includes(a.st))return null;const b=auCondicoes(c,a,x).find(k=>!k.ok);
 if(b)return b.motivo?{st:'nao_enviada',motivo:b.motivo}:null;return {st:a.st==='pausada'?'aguardando':'fila',motivo:''}}
const auQuem=c=>auArroba(c.autor)||'id:'+(c.autorId||c.cid||c.id);   // comentário que vem sem nome de usuário não conta como se fosse sempre a mesma pessoa
const auContexto=(c,a)=>{const ig=igCon()||{};return {eu:ig.usuario,conta:ig.conta,teste:S.auto.teste,nunca:auNunca(),recebeu:!!S.auto.recebeu[a.id+'|'+auQuem(c)],agora:Date.now()}};

/* --- a rotina: confere os comentários, decide e envia. Uma de cada vez. --- */
const auNaHora=a=>S.auto.exec.filter(x=>x.a===a.id&&x.st==='enviada'&&Date.now()-x.feito<36e5).length;
function auPoda(){const E=S.auto.exec;if(E.length>AU_EXEC){const vivos=E.filter(x=>['fila','aguardando','executando','incerto'].includes(x.st)),resto=E.filter(x=>!vivos.includes(x)).slice(-(AU_EXEC-vivos.length));S.auto.exec=[...vivos,...resto].sort((x,y)=>x.criada-y.criada)}
 const velho=Date.now()-180*864e5;S.auto.exec=S.auto.exec.filter(x=>x.criada>velho);for(const k in S.auto.recebeu)if(S.auto.recebeu[k]<velho)delete S.auto.recebeu[k];   // dado de quem comentou fica no máximo seis meses
 const corte=Date.now()-12*864e5;for(const k in S.auto.feitos)if(S.auto.feitos[k]<corte)delete S.auto.feitos[k]}
async function auEnvia(x,a,c){x.st='executando';x.feito=Date.now();await salva();     // guardado antes de enviar: se o estúdio fechar no meio, a resposta vira "confira no Instagram"
 const n=a.pub.filter(v=>v.trim()).length,v=n?a.prox%n:-1,pub=n?a.pub.filter(t=>t.trim())[v].trim():'';let r;
 try{r=await igPede('responde',{tipo:c.tipo,conta:c.conta,comentario:x.cid,dm:auTextoDM(a,x.midia),publico:pub})}
 catch(e){if(e.tipo==='pedido'){x.st='falhou';x.erro=e.message}else{x.st='incerto';x.erro='Não deu para saber se a mensagem saiu.'}return ''}
 const d=r.dm||{};
 if(d.ok){x.st='enviada';x.var=v;x.pub=!pub?'':r.publico?.ok?'ok':(r.publico?.erro||'A resposta pública não saiu.');a.prox=(a.prox||0)+1;if(!x.teste)S.auto.recebeu[a.id+'|'+auQuem(x)]=Date.now();S.auto.recusas=0;S.auto.semPerm=0;return 'ok'}
 if(d.classe==='limite'){x.st='fila';S.auto.recusas=(S.auto.recusas||0)+1;S.auto.espera=Date.now()+[55,55,55,115,175,295][Math.min(5,S.auto.recusas-1)]*1000;return 'limite'}
 x.erro=(d.erro||'Não deu para enviar.')+(d.classe==='permissao'?' Se a chave tem as permissões, a Meta pode estar exigindo a análise do aplicativo (acesso avançado) para mandar mensagem a quem não tem papel nele.':'');x.st=d.classe==='incerto'?'incerto':d.classe==='prazo'?'nao_enviada':'falhou';if(d.classe==='prazo')x.motivo='prazo';
 if(d.classe==='chave'){LS.poe('ig.vencida','1');return 'chave'}
 if(d.classe==='permissao'&&(S.auto.semPerm=(S.auto.semPerm||0)+1)>=3){for(const o of S.auto.lista)if(o.st==='ligada'||o.st==='teste')o.st='pausada';S.auto.erro='As automações foram pausadas: a Meta recusou três envios seguidos por falta de permissão. Confira a chave do Instagram.';return 'chave'}
 return ''}
async function auPasso(manual){if(AU.rodando||!gPronto||S.tranca||S.eu>=0||!temPonte())return;const c=igCon();if(!c||c.vencida)return;
 const ativas=S.auto.lista.filter(a=>['ligada','teste','pausada'].includes(a.st));if(!manual&&!ativas.some(a=>a.st!=='pausada'))return;
 AU.rodando=true;auPinta();
 try{const {posts}=await igPede('posts',{tipo:c.tipo,conta:c.conta});S.auto.posts=posts;S.auto.erro='';
  if(ativas.length){const todos=ativas.some(a=>!a.post),ids=new Set(ativas.map(a=>a.post).filter(Boolean)),recentes=posts.filter(p=>(todos||ids.has(p.id))&&S.auto.cont[p.id]!==p.comentarios),
    fora=[...ids].filter(id=>!posts.some(p=>p.id===id)),alvo=[...recentes.map(p=>p.id),...fora].slice(0,15);     // post escolhido que já saiu da lista dos recentes é conferido sempre
   if(alvo.length){const {comentarios,lidos}=await igPede('comentarios',{tipo:c.tipo,conta:c.conta,midias:alvo,desde:Date.now()-7*864e5});
    for(const k of comentarios.sort((x,y)=>x.quando-y.quando)){if(S.auto.feitos[k.id])continue;
     for(const a of ativas){const d=auDecide(k,a,auContexto(k,a));if(!d)continue;S.auto.feitos[k.id]=k.quando;     // uma resposta por comentário, em qualquer automação
      S.auto.exec.push({id:S.auto.prox++,a:a.id,cid:k.id,midia:k.midia,autor:k.autor,autorId:k.autorId||'',texto:k.texto.slice(0,300),quando:k.quando,criada:Date.now(),feito:0,st:d.st,motivo:d.motivo,teste:a.st==='teste',erro:'',pub:''});break}}
    for(const p of posts)if(lidos.includes(p.id))S.auto.cont[p.id]=p.comentarios}}
  // a fila: do comentário mais antigo para o mais novo, até cinco por vez, dentro do máximo por hora de cada automação
  if(Date.now()>=S.auto.espera){let n=0;for(const x of S.auto.exec.filter(x=>x.st==='fila').sort((p,q)=>p.quando-q.quando)){if(n>=AU_LOTE)break;const a=auDe(x.a);
    if(!a||!['ligada','teste'].includes(a.st))continue;if(Date.now()-x.quando>AU_PRAZO){x.st='nao_enviada';x.motivo='prazo';continue}if(auNaHora(a)>=a.freio)continue;
    if(a.umaVez&&!x.teste&&S.auto.recebeu[a.id+'|'+auQuem(x)]){x.st='nao_enviada';x.motivo='ja_recebeu';continue}
    n++;const r=await auEnvia(x,a,c);if(r==='limite'||r==='chave')break}}}
 catch(e){S.auto.erro=e.message||'Não deu para conferir os comentários.'}
 finally{AU.rodando=false;S.auto.ult=Date.now();auPoda();agendaSalva();auPinta()}}
function auInicia(){const P={lista:[],exec:[],feitos:{},cont:{},recebeu:{},nunca:'',teste:'',prox:1,ult:0,erro:'',espera:0,recusas:0,posts:[]};S.auto={...P,...(S.auto||{})};
 for(const x of S.auto.exec)if(x.st==='executando'){x.st='incerto';x.erro='O estúdio fechou no meio do envio.'}       // nunca repete sozinho: a pessoa confere e marca
 setInterval(()=>auPasso(false),AU_CADA);setTimeout(()=>auPasso(false),4000)}

/* --- telas --- */
const auNa=()=>rota()[0]==='automacao',auPinta=()=>{if(auNa()&&!J.open&&!document.activeElement?.matches?.('input,textarea,select'))render()};
const auSete=a=>{const L=S.auto.exec.filter(x=>x.a===a.id&&!x.teste&&Date.now()-x.criada<7*864e5),q=s=>L.filter(x=>x.st===s).length;return `${pl(L.length,'comentário','comentários')} com a palavra · ${pl(q('enviada'),'mensagem enviada','mensagens enviadas')}${q('falhou')+q('incerto')?' · '+pl(q('falhou')+q('incerto'),'para conferir','para conferir'):''}`};
const auOnde=a=>{if(!a.post)return 'Qualquer post da conta';const p=auPost(a.post);return p?'Post de '+new Date(p.quando).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+(p.legenda?': '+p.legenda.slice(0,40):''):'Um post escolhido'};
function auConexao(){const c=igCon();if(!temPonte())return `<section class="vidro"><p>${est('al','A automação funciona pelo aplicativo instalado neste computador: é ele que lê os comentários e manda as respostas.')}</p></section>`;
 if(!c)return `<section class="vidro"><div class="cab" style="margin:0"><h2>Instagram</h2>${est('ne','Não conectado')}</div><p class="sub">Conecte a conta do Instagram da imobiliária. A chave precisa, além da permissão de publicar, das permissões de comentários e de mensagens: instagram_manage_comments e instagram_manage_messages, ou, no login só do Instagram, instagram_business_manage_comments e instagram_business_manage_messages.</p><div class="linha"><button class="bt p" data-a="instaConecta">Conectar o Instagram</button></div></section>`;
 return `<section class="vidro"><div class="cab" style="margin:0"><h2>Como está agora</h2>${c.vencida?est('er','A chave do Instagram venceu'):auLigada()?est('ok','Respondendo em @'+c.usuario):est('ne','Nenhuma automação ligada')}</div>
  ${S.auto.erro?`<p>${est('er',S.auto.erro)}</p>`:''}${S.auto.espera>Date.now()?`<p>${est('al','A Meta pediu uma pausa. Os envios voltam às '+new Date(S.auto.espera).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'.')}</p>`:''}
  <p class="nota">O estúdio confere os comentários de minuto em minuto enquanto está aberto neste computador. Comentário feito com ele fechado é respondido quando você abrir de novo, em até 6 dias. ${S.auto.ult?'Última conferência: '+auHora(S.auto.ult)+'.':''}</p>
  <div class="linha">${c.vencida?'<button class="bt p" data-a="instaConecta">Conectar de novo</button>':''}<button class="bt" data-a="auAgora" ${AU.rodando?'disabled':''}>${AU.rodando?'Conferindo':'Conferir agora'}</button></div></section>`}
function auLinhaExec(x,comNome){const a=auDe(x.a),[t,r]=AU_EX[x.st]||AU_EX.falhou;
 return `<div class="pl auex"><span class="pt"><b>@${esc(x.autor||'sem nome')} <span class="nota num">${auHora(x.quando)}</span></b><span>${esc(x.texto)}</span><span class="nota">${comNome&&a?esc(a.nome)+' · ':''}${x.teste?'teste · ':''}${est(t,r+(x.st==='nao_enviada'&&x.motivo?': '+(AU_MOTIVO[x.motivo]||x.motivo):''))}${x.erro&&x.st!=='enviada'?' '+esc(x.erro):''}${x.st==='enviada'&&x.pub&&x.pub!=='ok'?' A resposta no comentário não saiu: '+esc(x.pub):''}</span></span>
  ${x.st==='incerto'?`<span class="linha"><button class="bt" data-a="auMarca" data-id="${esc(x.id)}" data-v="enviada">Foi enviada</button><button class="bt" data-a="auMarca" data-id="${esc(x.id)}" data-v="nao">Não foi enviada</button></span>`:''}</div>`}
T.automacao=id=>{if(S.eu>=0)return T.hoje();if(id)return auEditor(id);AU.ed=null;const L=S.auto.lista,E=[...S.auto.exec].sort((x,y)=>y.criada-x.criada).slice(0,30);
 return `<header class="topo"><div><h1>Automação de comentários</h1><p class="sub">Quem comenta a palavra-chave num post recebe a resposta no comentário e a mensagem no direct, uma vez por pessoa.</p></div><div class="linha"><a class="bt p" href="#automacao/nova">${ic('criar',18)}Nova automação</a></div></header>
 <div class="autela">${auConexao()}
 <section class="vidro"><h2>Automações</h2>${L.length?`<div class="plista">${L.map(a=>`<div class="pl"><a class="pl-b" href="#automacao/${a.id}"><span class="pt"><b>${esc(a.nome||'Sem nome')}</b><span class="nota">${esc(a.palavras.join(', ')||'sem palavra')} · ${esc(auOnde(a))}</span><span class="nota">${est(...AU_ST[a.st])} · Últimos 7 dias: ${auSete(a)}</span></span></a>
   <span class="linha">${a.st==='ligada'||a.st==='teste'?`<button class="bt" data-a="auPausa" data-id="${a.id}">Pausar</button>`:a.st==='pausada'?`<button class="bt" data-a="auLiga" data-id="${a.id}">Religar</button>`:''}<a class="bt" href="#automacao/${a.id}">Abrir</a></span></div>`).join('')}</div>`
  :`<div class="vazio"><b>Nenhuma automação ainda</b><span class="sub">Escolha a palavra, a mensagem do direct e a resposta no comentário. O estúdio responde por você.</span><a class="bt p" href="#automacao/nova">Criar a primeira</a></div>`}</section>
 <section class="vidro"><h2>Últimas respostas</h2>${E.length?`<div class="plista">${E.map(x=>auLinhaExec(x,true)).join('')}</div>`:'<p class="sub">Cada comentário com a palavra-chave aparece aqui, com o que foi enviado.</p>'}</section>
 <section class="vidro"><h2>Quem nunca recebe</h2><p class="sub">A sua própria conta nunca recebe. Liste aqui outras contas que a automação deve ignorar, como a de corretores e parceiros.</p>
  <label class="campo">Contas, uma por linha<textarea data-auto="nunca" rows="3" placeholder="@corretor.exemplo">${esc(S.auto.nunca)}</textarea></label>
  <label class="campo" style="margin-top:12px">Conta de teste<input data-auto="teste" value="${esc(S.auto.teste)}" placeholder="@sua.conta.pessoal" autocomplete="off"></label><p class="nota">Com a automação em teste, só o comentário desta conta é respondido. Use uma conta diferente da conta da imobiliária.</p></section></div>`};

function auNova(){return {id:0,nome:'',post:'',palavras:[],modo:'inteira',respostas:true,umaVez:true,freio:60,dm:'Oi! Que bom que você se interessou. Aqui está o que você pediu: {{link}}\nEsta é uma mensagem automática. Para falar com uma pessoa, é só responder por aqui.',link:'',pub:['Te mandei no direct!'],st:'rascunho',desde:0,prox:0,criada:Date.now()}}
const auCampos=a=>JSON.stringify([a.nome,a.post,a.palavras,a.modo,a.respostas,a.umaVez,a.freio,a.dm,a.link,a.pub]),auMudou=()=>{const o=auDe(AU.ed.id);return !o||auCampos(o)!==auCampos(AU.ed)};
function auPrevia(){const a=AU.ed,c=igCon(),pub=a.pub.map(v=>v.trim()).filter(Boolean),v=pub.length?AU.pv%pub.length:0,pal=a.palavras[0]||'palavra',P=auProblemas(a);
 return `<h2>Prévia</h2><p class="nota">No post</p><div class="aubal"><b>@quem.comentou</b><span>${esc(pal.toUpperCase())}</span></div>${pub.length?`<div class="aubal eu"><b>@${esc(c?.usuario||'sua.conta')}</b><span>${esc(pub[v])}</span></div>${pub.length>1?`<div class="linha"><button class="bt" data-a="auVar" type="button">Variação ${v+1} de ${pub.length}</button></div>`:''}`:'<p class="nota">Sem resposta no comentário.</p>'}
 <p class="nota" style="margin-top:14px">No direct, de @${esc(c?.usuario||'sua.conta')}</p><div class="aubal eu dm">${esc(auTextoDM(a,'')).replace(/\n/g,'<br>')||'<i>mensagem vazia</i>'}</div>
 ${P.length?`<div class="aupro">${P.map(p=>`<p>${est('al',p)}</p>`).join('')}</div>`:`<p style="margin-top:14px">${est('ok','Pronta para ligar')}</p>`}`}
function auConstrutor(a){const posts=S.auto.posts,fixo=a.st==='ligada'||a.st==='teste';
 return `<div class="audois"><div class="aucol">
 <section class="vidro"><h2>Geral</h2><div class="campos"><label class="campo g">Nome<input data-au="nome" value="${esc(a.nome)}" placeholder="Ex.: QUERO no Reel do apartamento do Sudoeste" maxlength="120"></label>
  <label class="campo">Máximo de mensagens por hora<input data-au="freio" type="number" min="1" max="200" value="${a.freio}"></label></div><p class="nota">O freio protege a conta: a Meta limita quantas mensagens um aplicativo manda por hora e pausa quem exagera.</p></section>
 <section class="vidro"><h2>Quando</h2><p class="sub">Alguém comenta num post do Instagram.</p>
  <label class="campo">Em qual post<select data-au="post"><option value="">Qualquer post da conta</option>${posts.map(p=>`<option value="${esc(p.id)}" ${a.post===p.id?'selected':''}>${esc(new Date(p.quando).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+' · '+(p.legenda.slice(0,60)||p.tipo||'post'))}</option>`).join('')}${a.post&&!auPost(a.post)?`<option value="${esc(a.post)}" selected>Post escolhido antes</option>`:''}</select></label>
  ${a.post&&auPost(a.post)?.capa?`<img class="aucapa" src="${esc(auPost(a.post).capa)}" alt="" referrerpolicy="no-referrer">`:''}<div class="linha"><button class="bt" type="button" data-a="auPosts" ${AU.rodando?'disabled':''}>${AU.rodando?'Buscando':posts.length?'Atualizar a lista de posts':'Buscar os posts da conta'}</button></div>
  <label class="campo" style="margin-top:14px">Palavras-chave<input data-aupal placeholder="Digite e aperte Enter" maxlength="60" value="${esc(AU.palavra)}" autocomplete="off"></label>
  <div class="aufichas">${a.palavras.map((p,k)=>`<button class="bt" type="button" data-a="auTiraPal" data-k="${k}" aria-label="Tirar ${esc(p)}">${esc(p)} ×</button>`).join('')||'<span class="nota">Nenhuma palavra ainda.</span>'}</div>
  <p class="nota">Enter ou vírgula acrescentam. Caixa, acento e pontuação não contam${a.palavras[0]?': '+esc(a.palavras[0])+' também pega '+esc([a.palavras[0].toLowerCase(),a.palavras[0].toUpperCase()+'!'].join(', ')):''}.</p>
  <div class="chk" role="radiogroup" aria-label="Como a palavra casa"><label><input type="radio" name="aumodo" data-au="modo" value="inteira" ${a.modo!=='exato'?'checked':''}>A palavra em qualquer lugar do comentário</label><label><input type="radio" name="aumodo" data-au="modo" value="exato" ${a.modo==='exato'?'checked':''}>O comentário é só a palavra</label></div></section>
 <section class="vidro"><h2>Se</h2><div class="chk"><label><input type="checkbox" data-au="umaVez" ${a.umaVez?'checked':''}>Uma vez por pessoa</label><p class="nota">Quem já recebeu desta automação não recebe de novo, mesmo comentando em outro post.</p>
  <label><input type="checkbox" data-au="respostas" ${a.respostas?'checked':''}>Vale para respostas a comentários</label></div><p class="nota">Nunca recebem: a conta da própria imobiliária e quem está na lista de quem nunca recebe.</p></section>
 <section class="vidro"><h2>Então</h2><p class="sub">Nesta ordem, uma vez por comentário.</p>
  <h3>1. Mensagem no direct</h3>${visiveis().length?`<label class="campo">Preencher com um imóvel<select data-auim><option value="">Escolher</option>${visiveis().map(i=>`<option value="${i.id}">${esc(i.cod+' · '+curto(i))}</option>`).join('')}</select></label>`:''}
  <label class="campo" style="margin-top:10px">Mensagem<textarea data-au="dm" rows="5" maxlength="900">${esc(a.dm)}</textarea></label>
  <label class="campo" style="margin-top:10px">Link que vai na mensagem<input data-au="link" type="url" value="${esc(a.link)}" placeholder="https://" autocomplete="off"></label><p class="nota">O link entra no lugar de {{link}}, ou no fim da mensagem. Pode ser a página do imóvel ou o seu WhatsApp (https://wa.me/55...). A Meta recomenda dizer que a mensagem é automática e pede que a pessoa tenha como falar com alguém: mantenha esse aviso no texto e responda quem escrever de volta.</p>
  <h3 style="margin-top:18px">2. Resposta no comentário</h3><p class="nota">De 1 a 5 variações, em rodízio. Sem link: a resposta fica à vista de todo mundo que lê o post, e o link vai só no direct. Ela só sai se o direct sair.</p>
  ${a.pub.map((v,k)=>`<label class="campo" style="margin-top:8px">Variação ${k+1}<span class="aulin"><input data-aupub="${k}" value="${esc(v)}" maxlength="300">${a.pub.length>1||v?`<button class="bt" type="button" data-a="auTiraVar" data-k="${k}" aria-label="Tirar a variação ${k+1}">×</button>`:''}</span></label>`).join('')}
  ${a.pub.length<5?'<div class="linha" style="margin-top:10px"><button class="bt" type="button" data-a="auMaisVar">Acrescentar variação</button></div>':''}</section>
 ${fixo?`<p class="nota">Esta automação está ${a.st==='teste'?'em teste':'ligada'}. Se você mudar o que ela envia e salvar, ela é pausada até você conferir e ligar de novo.</p>`:''}</div>
 <aside class="vidro aupv" id="aupv">${auPrevia()}</aside></div>`}
const AU_QUEM={novo:'Uma pessoa que nunca recebeu',recebeu:'Quem já recebeu desta automação',nunca:'Quem está na lista de quem nunca recebe',eu:'A conta da própria imobiliária',teste:'A conta de teste'};
function auSimula(a){const s=AU.sim||(AU.sim={t:(a.palavras[0]||'').toUpperCase(),quem:'novo',quando:0,pai:false}),ig=igCon()||{usuario:'sua.conta',conta:'1'},autor={eu:ig.usuario,teste:auArroba(S.auto.teste)||'conta.de.teste',nunca:'quem.nunca.recebe'}[s.quem]||'pessoa.nova',
  c={id:'1',midia:a.post||'17900000000000000',texto:s.t,autor,autorId:s.quem==='eu'?ig.conta:'9',quando:Date.now()-s.quando,pai:s.pai?'2':''},
  x={eu:ig.usuario,conta:ig.conta,teste:S.auto.teste||'conta.de.teste',nunca:[...auNunca(),'quem.nunca.recebe'],recebeu:s.quem==='recebeu',agora:Date.now()},
  sim={...a,st:a.st==='rascunho'||a.st==='pausada'?'ligada':a.st,desde:0},L=auCondicoes(c,sim,x),b=L.find(k=>!k.ok),pub=a.pub.map(v=>v.trim()).filter(Boolean);
 return `<div class="audois"><section class="vidro"><h2>Simular</h2><p class="sub">Escreva um comentário de mentira e escolha quem comenta. Nada é enviado nem gravado.</p>
  <label class="campo">Comentário<input data-ausim="t" value="${esc(s.t)}" maxlength="300" autocomplete="off"></label>
  <div class="campos" style="margin-top:10px"><label class="campo">Quem comenta<select data-ausim="quem">${Object.entries(AU_QUEM).map(([k,v])=>`<option value="${k}" ${s.quem===k?'selected':''}>${v}</option>`).join('')}</select></label>
  <label class="campo">Quando comentou<select data-ausim="quando">${[[0,'Agora'],[5*864e5,'Há 5 dias'],[6.5*864e5,'Há 6 dias e meio']].map(([k,v])=>`<option value="${k}" ${+s.quando===k?'selected':''}>${v}</option>`).join('')}</select></label></div>
  <div class="chk" style="margin-top:8px"><label><input type="checkbox" data-ausim="pai" ${s.pai?'checked':''}>É resposta a outro comentário</label></div></section>
 <aside class="vidro aupv"><h2>${!b?'Sairia a mensagem':b.motivo?'Ficaria como não enviada':'Não geraria resposta'}</h2>${a.st==='teste'?'<p class="nota">Simulado como a automação está agora, em teste: só a conta de teste recebe.</p>':''}
  <div class="aupro">${L.map(k=>`<p>${est(k.ok?'ok':'er',k.r)}</p>`).join('')}</div>${!b?`<p class="nota" style="margin-top:12px">No direct</p><div class="aubal eu dm">${esc(auTextoDM(a,c.midia)).replace(/\n/g,'<br>')}</div>${pub.length?`<p class="nota" style="margin-top:10px">No comentário</p><div class="aubal eu">${esc(pub[(a.prox||0)%pub.length])}</div>`:''}`:''}</aside></div>`}
function auEditor(id){if(!AU.ed||(id==='nova'?AU.ed.id!==0:AU.ed.id!==+id)){const o=id==='nova'?auNova():auDe(id);if(!o)return (AU.ed=null,location.hash='automacao',T.automacao());AU.ed=JSON.parse(JSON.stringify(o));AU.aba='construtor';AU.sim=null;AU.palavra='';AU.pv=0}
 const a=AU.ed,g=auDe(a.id),st=g?g.st:'rascunho',E=g?[...S.auto.exec].filter(x=>x.a===g.id).sort((x,y)=>y.criada-x.criada).slice(0,50):[],fila=E.filter(x=>x.st==='fila').length;
 return `<header class="topo"><div><a class="voltar" href="#automacao">${ic('volta',16)}Automações</a><h1>${esc(a.nome||'Nova automação')}</h1><p class="sub">${est(...AU_ST[st])}</p></div>
  <div class="linha"><button class="bt ${st==='rascunho'||st==='pausada'?'':'p'}" data-a="auSalva">Salvar</button>${g?(st==='rascunho'||st==='pausada'?`<button class="bt" data-a="auTesta" data-id="${g.id}">Testar com a conta de teste</button><button class="bt p" data-a="auLiga" data-id="${g.id}">${st==='pausada'?'Religar':'Ligar'}</button>`:`${st==='teste'?`<button class="bt p" data-a="auLiga" data-id="${g.id}">Ligar para todos</button>`:''}<button class="bt" data-a="auPausa" data-id="${g.id}">Pausar</button>`)+(st!=='rascunho'?`<button class="bt" data-a="auDesliga" data-id="${g.id}">Desligar</button>`:'')+`<button class="bt" data-a="auApaga" data-id="${g.id}">Apagar</button>`:''}</div></header>
 ${g?`<div class="abas" role="group" aria-label="Partes da automação">${[['construtor','Construtor'],['simular','Simular'],['respostas','Respostas']].map(([k,r])=>`<button data-a="auAba" data-v="${k}" aria-pressed="${AU.aba===k}">${r}</button>`).join('')}</div>`:''}
 <div class="autela">${AU.aba==='simular'&&g?auSimula(a):AU.aba==='respostas'&&g?`<section class="vidro"><h2>Respostas</h2>${fila?`<p class="nota">Na fila: ${pl(fila,'comentário','comentários')}. Máximo de ${a.freio} por hora.</p>`:''}${E.length?`<div class="plista">${E.map(x=>auLinhaExec(x,false)).join('')}</div>`:'<div class="vazio"><b>Nenhuma resposta ainda</b><span class="sub">Cada comentário com a palavra-chave aparece aqui, com o que foi enviado.</span></div>'}</section>`:auConstrutor(a)}</div>`}

/* --- ações --- */
function auGrava(){const a=AU.ed;a.nome=a.nome.trim();a.freio=Math.max(1,Math.min(200,Math.round(+a.freio)||60));let g=auDe(a.id);
 if(!g){a.id=S.auto.prox++;S.auto.lista.push(JSON.parse(JSON.stringify(a)));g=auDe(a.id);return g}
 const mudou=auCampos(g)!==auCampos(a),ativa=g.st==='ligada'||g.st==='teste';Object.assign(g,JSON.parse(JSON.stringify(a)),{st:g.st,desde:g.desde,prox:g.prox});
 if(mudou&&ativa){g.st='pausada';avisa('Você mudou o que a automação envia. Ela foi pausada: confira e ligue de novo.')}AU.ed.st=g.st;return g}
function auLigaDe(g,st,retro){const novo=g.st==='rascunho'||(g.st==='teste'&&st==='ligada');g.st=st;if(novo||retro)g.desde=retro?Date.now()-AU_PRAZO:Date.now();S.auto.cont={};S.auto.erro='';
 for(const x of S.auto.exec)if(x.a===g.id&&x.st==='aguardando')x.st='fila';if(AU.ed&&AU.ed.id===g.id)AU.ed.st=st;agendaSalva();render();setTimeout(()=>auPasso(true),300)}
const AAU={
 auAba:d=>{AU.aba=d.v;render()},auVar:()=>{AU.pv++;$('#aupv').innerHTML=auPrevia()},
 auAgora:()=>auPasso(true),auPosts:()=>auPasso(true),
 auTiraPal:d=>{AU.ed.palavras.splice(+d.k,1);render()},auMaisVar:()=>{AU.ed.pub.push('');render();$(`[data-aupub="${AU.ed.pub.length-1}"]`)?.focus()},auTiraVar:d=>{AU.ed.pub.splice(+d.k,1);if(!AU.ed.pub.length)AU.ed.pub.push('');render()},
 auSalva:()=>{if(!AU.ed.nome.trim())return avisa('Dê um nome à automação antes de salvar.');const nova=!AU.ed.id,g=auGrava();agendaSalva();if(nova)location.hash='automacao/'+g.id;else{avisa('Automação salva.');render()}},
 auTesta:d=>{if(auMudou())auGrava();const g=auDe(d.id),P=auProblemas(g);if(P.length)return avisa(P[0]);if(!auArroba(S.auto.teste))return avisa('Cadastre a conta de teste na tela de automações, em Quem nunca recebe.');if(!igCon())return avisa('Conecte o Instagram primeiro.');
  auLigaDe(g,'teste',false);avisa(`Em teste. Comente ${g.palavras[0].toUpperCase()} com @${auArroba(S.auto.teste)} e acompanhe em Respostas.`)},
 auLiga:d=>{if(AU.ed&&AU.ed.id===+d.id&&auMudou())auGrava();const g=auDe(d.id),P=auProblemas(g),c=igCon();if(P.length)return avisa(P[0]);if(!temPonte())return avisa('A automação funciona pelo aplicativo instalado neste computador.');if(!c||c.vencida)return avisa('Conecte o Instagram primeiro.');
  abre(`<form class="cor" data-f="auLiga" data-id="${g.id}"><h2>Ligar "${esc(g.nome)}"?</h2><p>A partir de agora, quem comentar <b>${esc(g.palavras.join(', '))}</b> em <b>${esc(auOnde(g).toLowerCase())}</b> de @${esc(c.usuario)} recebe a mensagem no direct${g.pub.some(v=>v.trim())?' e a resposta no comentário':''}, sem revisão a cada envio. Máximo de ${g.freio} por hora.</p>
  ${g.st==='pausada'?'':'<div class="chk"><label><input type="checkbox" name="retro">Incluir quem já comentou nos últimos 6 dias</label></div>'}
  <p class="nota">Esta automação manda mensagem a pessoas que comentaram, usando o nome de usuário delas. Use em posts em que você pede o comentário, e confira com o seu advogado como registrar esse uso de dados pessoais antes de ligar.</p>
  <div class="chk"><label><input type="checkbox" name="ciente" required>Li e quero ligar</label></div><div class="linha"><button class="bt p">Ligar</button><button class="bt" type="button" data-a="fecha">Cancelar</button></div></form>`)},
 auPausa:d=>{const g=auDe(d.id);if(!g)return;g.st='pausada';if(AU.ed&&AU.ed.id===g.id)AU.ed.st='pausada';agendaSalva();avisa('Pausada. Os comentários que chegarem esperam até você religar, dentro do prazo de 6 dias.');render()},
 auDesliga:d=>{const g=auDe(d.id);if(!g)return;g.st='rascunho';g.desde=0;for(const x of S.auto.exec)if(x.a===g.id&&['fila','aguardando'].includes(x.st)){x.st='nao_enviada';x.motivo='desligada'}if(AU.ed&&AU.ed.id===g.id)AU.ed.st='rascunho';agendaSalva();avisa('Desligada. O que estava esperando foi descartado.');render()},
 auApaga:d=>{const g=auDe(d.id);if(!g)return;abre(`<div class="cor"><h2>Apagar "${esc(g.nome)}"?</h2><p>A automação para de responder e sai da lista. As respostas que ela já mandou continuam no Instagram.</p><div class="linha"><button class="bt p" data-a="auApagaSim" data-id="${g.id}">Apagar</button><button class="bt" data-a="fecha">Cancelar</button></div></div>`)},
 auApagaSim:d=>{S.auto.lista=S.auto.lista.filter(a=>a.id!==+d.id);S.auto.exec=S.auto.exec.filter(x=>x.a!==+d.id);for(const k of Object.keys(S.auto.recebeu))if(k.startsWith(+d.id+'|'))delete S.auto.recebeu[k];AU.ed=null;J.close();agendaSalva();location.hash='automacao';render()},
 auMarca:d=>{const x=S.auto.exec.find(e=>e.id===+d.id);if(!x)return;if(d.v==='enviada'){x.st='enviada';x.erro='';if(!x.teste)S.auto.recebeu[x.a+'|'+auQuem(x)]=Date.now()}else{x.st='nao_enviada';x.motivo='';x.erro='Marcada por você como não enviada.'}agendaSalva();render()}};
document.addEventListener('submit',e=>{const f=e.target;if(f.dataset.f!=='auLiga')return;const g=auDe(f.dataset.id);J.close();if(g){auLigaDe(g,'ligada',!!f.elements.retro?.checked);avisa('Ligada. O estúdio confere os comentários de minuto em minuto enquanto estiver aberto.')}});
document.addEventListener('input',e=>{const t=e.target,d=t.dataset,a=AU.ed;
 if(d.auto){S.auto[d.auto]=t.value;agendaSalva();return}if(!a||!auNa())return;
 if(d.au&&t.type!=='checkbox'&&t.type!=='radio'&&t.tagName!=='SELECT'){a[d.au]=d.au==='freio'?+t.value:t.value}else if(d.aupub!==undefined)a.pub[+d.aupub]=t.value;else if(d.aupal!==undefined){AU.palavra=t.value;if(!t.value.includes(','))return;AAU.auMaisPal()}else if(d.ausim&&t.type!=='checkbox'&&t.tagName!=='SELECT'){AU.sim[d.ausim]=t.value;return auPintaSim()}else return;
 const pv=$('#aupv');if(pv)pv.innerHTML=auPrevia()});
AAU.auMaisPal=()=>{const a=AU.ed,novas=AU.palavra.split(',').map(p=>p.trim().slice(0,60)).filter(Boolean);AU.palavra='';for(const p of novas)if(a.palavras.length<20&&!a.palavras.some(q=>auNorm(q).join(' ')===auNorm(p).join(' ')))a.palavras.push(p);render();$('[data-aupal]')?.focus()};
let auSimT=0;const auPintaSim=()=>{clearTimeout(auSimT);auSimT=setTimeout(()=>{const f=document.activeElement,p=f?.selectionStart;render();const n=$('[data-ausim="t"]');if(f?.dataset?.ausim==='t'&&n){n.focus();try{n.setSelectionRange(p,p)}catch{}}},250)};
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset?.aupal!==undefined){e.preventDefault();if(AU.palavra.trim())AAU.auMaisPal()}});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset,a=AU.ed;if(!a||!auNa())return;
 if(d.au&&(t.type==='checkbox'||t.type==='radio'||t.tagName==='SELECT')){a[d.au]=t.type==='checkbox'?t.checked:t.value;render()}
 else if(d.ausim&&(t.type==='checkbox'||t.tagName==='SELECT')){AU.sim[d.ausim]=t.type==='checkbox'?t.checked:d.ausim==='quando'?+t.value:t.value;render()}
 else if(d.auim!==undefined&&t.value){const i=im(+t.value),f=dig(S.marca.fone);if(i){a.dm=`Oi! Que bom que você se interessou pelo ${curto(i).toLowerCase()}. ${preco(i)}, ${fatos(i).slice(0,3).join(', ')}. Fale comigo por aqui: {{link}}`;if(!a.link.trim()&&f)a.link='https://wa.me/55'+f;if(!a.nome.trim()&&a.palavras[0])a.nome=`${a.palavras[0].toUpperCase()} no ${curto(i).toLowerCase()}`;render()}}});
