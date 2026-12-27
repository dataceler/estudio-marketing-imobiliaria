/* anuncios.js: os números dos anúncios da imobiliária no Meta Ads e no Google Ads, num lugar só. Só leitura.
   Carrega depois de automacao.js e antes de acoes.js; quem monta faz Object.assign(A,AAD).
   Não existe chave nossa: cada imobiliária liga a própria conta. As chaves ficam no cofre do programa local, que é quem
   fala com a Meta e com o Google (rotas /anuncios/...): esta página nunca as lê. Os números das duas plataformas ficam em abas
   separadas, sem somar um com o outro: cada uma conta resultado de um jeito. */
S.ads={aba:'meta',periodo:'30',criadas:[],meta:{conta:'',nome:'',dados:null,quando:0,erro:''},google:{conta:'',login:'',nome:'',dados:null,quando:0,erro:''}};
const AD={rodando:'',contas:null,graf:[],rt:0};                                   // estado de tela
const AD_PER={7:'Últimos 7 dias',14:'Últimos 14 dias',30:'Últimos 30 dias',mes:'Este mês',passado:'Mês passado'},AD_NOME={meta:'Meta Ads',google:'Google Ads'};
const AD_EST={ACTIVE:'Ativa',ENABLED:'Ativa',PAUSED:'Pausada',CAMPAIGN_PAUSED:'Pausada',ADSET_PAUSED:'Pausada',ARCHIVED:'Arquivada',DELETED:'Apagada',REMOVED:'Removida',IN_PROCESS:'Em análise',PENDING_REVIEW:'Em análise',WITH_ISSUES:'Com problema',DISAPPROVED:'Reprovado'};
const AD_DOC_META='https://developers.facebook.com/docs/marketing-api/get-started/authentication',AD_DOC_GOOGLE='https://developers.google.com/google-ads/api/docs/api-policy/access-levels',AD_CONSOLE='https://console.cloud.google.com/google/ads-apis/overview';
function adDatas(p){const h=new Date(),iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 if(p==='mes')return {de:iso(new Date(h.getFullYear(),h.getMonth(),1)),ate:iso(h)};if(p==='passado')return {de:iso(new Date(h.getFullYear(),h.getMonth()-1,1)),ate:iso(new Date(h.getFullYear(),h.getMonth(),0))};
 const a=new Date(h);a.setDate(a.getDate()-((+p||30)-1));return {de:iso(a),ate:iso(h)}}
async function adPede(rota,dados){let r;try{r=await pedeComCofre('/anuncios/'+rota,dados)}catch{throw Error('O programa do sistema não respondeu.')}
 const j=r.j;if(!r.ok)throw Object.assign(Error(j.erro||'O programa do sistema não respondeu.'),{tipo:j.tipo});return j}
const adLigado=k=>temChave(k==='meta'?'ads.meta.chave':'ads.g.renova')&&!!S.ads[k].conta,adNa=()=>rota()[0]==='anuncios';
async function adAtualiza(k,forca){const c=S.ads[k];if(!adLigado(k)||AD.rodando||!temPonte())return;const {de,ate}=adDatas(S.ads.periodo),d=c.dados;
 if(!forca&&d&&d.de===de&&d.ate===ate&&Date.now()-c.quando<6e5)return;       // os números mudam devagar e as plataformas limitam as consultas: dez minutos de folga
 if(!forca&&c.erro&&c.tentou===de+ate&&Date.now()-c.falhou<6e4)return;       // depois de um erro, não fica tentando sozinho
 AD.rodando=k;if(adNa())render();try{c.dados=await adPede(k+'/numeros',{conta:c.conta,login:c.login||'',de,ate});c.quando=Date.now();c.erro='';c.nome=c.dados.conta.nome||c.nome}
 catch(e){c.erro=e.message;c.tentou=de+ate;c.falhou=Date.now();if(e.tipo==='chave')c.vencida=true}finally{AD.rodando='';agendaSalva();if(adNa())render()}}
function adInicia(){const P={aba:'meta',periodo:'30',criadas:[],meta:{conta:'',nome:'',dados:null,quando:0,erro:''},google:{conta:'',login:'',nome:'',dados:null,quando:0,erro:''}};S.ads={...P,...(S.ads||{})};for(const k of ['meta','google'])S.ads[k]={...P[k],...(S.ads[k]||{})}}

/* --- números e gráfico --- */
const adMoeda=(v,m)=>{try{return new Intl.NumberFormat('pt-BR',{style:'currency',currency:m||'BRL'}).format(v)}catch{return 'R$ '+v.toFixed(2)}},adInt=v=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:v%1?1:0}).format(v),adPct=v=>new Intl.NumberFormat('pt-BR',{style:'percent',minimumFractionDigits:2,maximumFractionDigits:2}).format(v);
const adCurto=v=>new Intl.NumberFormat('pt-BR',{notation:'compact',maximumFractionDigits:1}).format(v),adDia=d=>esc(String(d).slice(8)+'/'+String(d).slice(5,7)),adRes=(x,k)=>k==='meta'?(x.conversas||0)+(x.leads||0):x.conversoes||0;
const adSoma=L=>L.reduce((t,x)=>({gasto:t.gasto+x.gasto,impressoes:t.impressoes+x.impressoes,cliques:t.cliques+x.cliques,conversas:t.conversas+(x.conversas||0),leads:t.leads+(x.leads||0),conversoes:t.conversoes+(x.conversoes||0)}),{gasto:0,impressoes:0,cliques:0,conversas:0,leads:0,conversoes:0});
const adPasso=max=>{if(max<=0)return 1;const b=max/4,p=10**Math.floor(Math.log10(b)),m=b/p;return (m<=1?1:m<=2?2:m<=5?5:10)*p};
// colunas de uma série só, uma por dia: base reta, topo arredondado, grade discreta e o valor ao passar o mouse ou focar.
// O desenho é feito depois que a tela existe, na largura real do quadro, para a letra do eixo não encolher nem esticar.
function adGrafico(dias,valor,nome,fmt){if(!dias.length)return '<p class="sub">Sem números neste período.</p>';const V=dias.map(valor),n=AD.graf.push({dias,V,nome,fmt})-1;setTimeout(adDesenha,0);
 return `<div class="adgraf" data-adg="${n}"><svg role="group" aria-label="${esc(nome)} por dia"></svg><div class="adtip" hidden></div></div>
 <details class="adtabv"><summary>Ver os números por dia</summary><div class="rolar"><table class="adtab"><thead><tr><th class="e">Dia</th><th>${esc(nome)}</th></tr></thead><tbody>${dias.map((d,i)=>`<tr><td>${adDia(d.dia)}</td><td class="num">${esc(fmt(V[i]))}</td></tr>`).join('')}</tbody></table></div></details>`}
function adDesenha(){for(const q of document.querySelectorAll('.adgraf[data-adg]')){const G=AD.graf[+q.dataset.adg],W=Math.round(q.clientWidth);if(!G||W<120)continue;
  const {dias,V,fmt}=G,H=200,ml=46,mr=6,mt=10,mb=24,pw=W-ml-mr,ph=H-mt-mb,max=Math.max(...V,0),passo=adPasso(max),topo=Math.max(passo,passo*Math.ceil(max/passo)),n=dias.length,fx=pw/n,bw=Math.max(2,Math.min(24,Math.round(fx*.62))),y=v=>mt+ph-v/topo*ph,cada=Math.ceil(n/Math.max(2,Math.floor(pw/64)));let g='';
  for(let t=0;t<=topo+passo/2;t+=passo)g+=`<line x1="${ml}" x2="${W-mr}" y1="${y(t)}" y2="${y(t)}" class="adgr"/><text x="${ml-8}" y="${y(t)+4}" text-anchor="end" class="adtx">${adCurto(t)}</text>`;
  dias.forEach((d,i)=>{const v=V[i],x=ml+i*fx+(fx-bw)/2,h=Math.max(v>0?2:0,ph-(y(v)-mt)),r=Math.min(4,bw/2,h),b=mt+ph;
   if(h>0)g+=`<path class="adbar" d="M${x},${b}V${b-h+r}a${r},${r} 0 0 1 ${r},${-r}h${bw-2*r}a${r},${r} 0 0 1 ${r},${r}V${b}z"/>`;
   if(i%cada===0)g+=`<text x="${ml+i*fx+fx/2}" y="${H-6}" text-anchor="middle" class="adtx">${adDia(d.dia)}</text>`;
   g+=`<rect class="adhit" x="${ml+i*fx}" y="${mt}" width="${fx}" height="${ph}" tabindex="0" role="img" aria-label="${esc(adDia(d.dia)+': '+fmt(v))}" data-adt="${esc(fmt(v))}" data-add="${adDia(d.dia)}"/>`});
  const sv=q.querySelector('svg');sv.setAttribute('viewBox',`0 0 ${W} ${H}`);sv.setAttribute('width',W);sv.setAttribute('height',H);sv.innerHTML=g}}
addEventListener('resize',()=>{clearTimeout(AD.rt);AD.rt=setTimeout(adDesenha,120)});
function adPainel(k){AD.graf=[];const c=S.ads[k],d=c.dados,m=d.conta.moeda,t=adSoma(d.dias),res=adRes(t,k),tile=(r,v,n='')=>`<div class="adtile"><span class="nota">${r}</span><b class="num">${v}</b>${n?`<span class="nota">${n}</span>`:''}</div>`,din=v=>adMoeda(v,m),
  col=k==='meta'?[['Conversas',x=>adInt(x.conversas)],['Cadastros',x=>adInt(x.leads)]]:[['Conversões',x=>adInt(x.conversoes)]],
  linha=x=>`<td class="num">${din(x.gasto)}</td><td class="num">${adInt(x.impressoes)}</td><td class="num">${adInt(x.cliques)}</td><td class="num">${x.impressoes?adPct(x.cliques/x.impressoes):'-'}</td><td class="num">${x.cliques?din(x.gasto/x.cliques):'-'}</td>${col.map(q=>`<td class="num">${q[1](x)}</td>`).join('')}<td class="num">${adRes(x,k)?din(x.gasto/adRes(x,k)):'-'}</td>`,
  cab=`<th>Investido</th><th>Impressões</th><th>Cliques</th><th>CTR</th><th>Custo por clique</th>${col.map(q=>`<th>${q[0]}</th>`).join('')}<th>Custo por resultado</th>`;
 return `<section class="vidro"><div class="adtiles">${tile('Investido',din(t.gasto))}${tile('Impressões',adInt(t.impressoes))}${tile('Cliques',adInt(t.cliques),t.impressoes?'CTR de '+adPct(t.cliques/t.impressoes):'')}${tile('Custo por clique',t.cliques?din(t.gasto/t.cliques):'-')}
  ${k==='meta'?tile('Conversas iniciadas',adInt(t.conversas))+tile('Cadastros',adInt(t.leads)):tile('Conversões',adInt(t.conversoes))}${tile('Custo por resultado',res?din(t.gasto/res):'-',k==='meta'?'conversas e cadastros':'conversões')}</div></section>
 <div class="addois"><section class="vidro"><h2>Investido por dia</h2>${adGrafico(d.dias,x=>x.gasto,'Investido',din)}</section><section class="vidro"><h2>${k==='meta'?'Conversas e cadastros por dia':'Conversões por dia'}</h2>${adGrafico(d.dias,x=>adRes(x,k),k==='meta'?'Conversas e cadastros':'Conversões',adInt)}</section></div>
 <section class="vidro"><h2>Campanhas</h2>${d.campanhas.length?`<div class="rolar"><table class="adtab"><thead><tr><th class="e">Campanha</th><th class="e">Situação</th>${cab}<th class="e" aria-label="Ação"></th></tr></thead><tbody>${d.campanhas.map(x=>`<tr><td>${esc(x.nome)}</td><td>${esc(AD_EST[x.estado]||x.estado||'-')}</td>${linha(x)}<td><span class="linha" style="flex-wrap:nowrap">${x.id&&S.eu<0?`<a class="bt" href="#anuncios/ver/${k}/${esc(x.id)}">Ver e editar</a>`:''}${typeof cpBotao==='function'?cpBotao(k,x.id,x.estado,x.nome):''}</span></td></tr>`).join('')}</tbody></table></div>`:'<p class="sub">Nenhuma campanha rodou neste período.</p>'}</section>
 <section class="vidro"><h2>Anúncios</h2>${d.anuncios.length?`<div class="rolar"><table class="adtab"><thead><tr><th class="e">Anúncio</th><th class="e">Campanha</th><th class="e">Situação</th>${cab}</tr></thead><tbody>${d.anuncios.map(x=>`<tr><td><span class="adan">${x.capa?`<img src="${esc(x.capa)}" alt="" width="44" height="44" loading="lazy" referrerpolicy="no-referrer">`:''}<span>${esc(x.nome)}</span></span></td><td>${esc(x.campanha)}</td><td>${esc(AD_EST[x.estado]||x.estado||'-')}</td>${linha(x)}</tr>`).join('')}</tbody></table></div><p class="nota">Os 50 anúncios que mais investiram no período.</p>`:'<p class="sub">Nenhum anúncio rodou neste período.</p>'}</section>`}
function adConecta(k){const pt=temPonte(),aviso=pt?'':`<p>${est('al','A conexão funciona pelo aplicativo instalado neste computador: é ele que busca os números.')}</p>`;
 if(k==='meta')return `<section class="vidro"><div class="cab" style="margin:0"><h2>Meta Ads</h2>${est('ne','Não conectado')}</div><p class="sub">Veja quanto os anúncios do Facebook e do Instagram investiram, quantas conversas e cadastros trouxeram e quanto custou cada um.</p>${aviso}<div class="linha"><button class="bt p" data-a="adMeta" ${pt?'':'disabled'}>Conectar o Meta Ads</button></div></section>`;
 return `<section class="vidro"><div class="cab" style="margin:0"><h2>Google Ads</h2>${est('ne','Não conectado')}</div><p class="sub">Veja quanto as campanhas do Google investiram, os cliques e as conversões, por campanha e por dia.</p>${aviso}<div class="linha"><button class="bt p" data-a="adGoogle" ${pt?'':'disabled'}>Conectar o Google Ads</button></div></section>`}
T.anuncios=()=>{if(S.eu>=0)return T.hoje();const k=S.ads.aba==='google'?'google':'meta',c=S.ads[k],on=adLigado(k);if(on)setTimeout(()=>adAtualiza(k,false),0);
 return `<header class="topo"><div><h1>Anúncios</h1><p class="sub">Os números dos seus anúncios, direto da Meta e do Google. Campanha criada aqui nasce pausada: nada gasta antes de você ativar.</p></div>
  <div class="linha">${on?`<label class="campo adper"><span class="so-leitor">Período</span><select data-adper>${Object.entries(AD_PER).map(([v,r])=>`<option value="${v}" ${S.ads.periodo===v?'selected':''}>${r}</option>`).join('')}</select></label><button class="bt" data-a="adAgora" ${AD.rodando?'disabled':''}>${AD.rodando?'Atualizando':'Atualizar'}</button><a class="bt p" href="#anuncios/nova">${ic('criar',18)}Nova campanha</a>`:''}</div></header>
 <div class="abas" role="group" aria-label="Plataforma">${['meta','google'].map(x=>`<button data-a="adAba" data-v="${x}" aria-pressed="${k===x}">${AD_NOME[x]}</button>`).join('')}</div>
 <div class="autela adtela">${!on?adConecta(k):`<section class="vidro"><div class="cab" style="margin:0"><h2>${esc(c.nome||AD_NOME[k])}</h2>${c.erro?est('er','Não atualizou'):est('ok','Conectado')}</div>${c.erro?`<p>${est('er',c.erro)}</p>`:''}
   <p class="nota">Conta ${esc(c.conta)}${c.dados?`, em ${esc(c.dados.conta.moeda)}, no fuso da conta${c.dados.conta.fuso?' ('+esc(c.dados.conta.fuso)+')':''}. De ${adDia(c.dados.de)} a ${adDia(c.dados.ate)}. Atualizado às ${new Date(c.quando).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}`:''}. ${k==='google'?'Os números do Google podem levar algumas horas para fechar.':''}</p>
   <div class="linha">${c.vencida?`<button class="bt p" data-a="${k==='meta'?'adMeta':'adGoogle'}">Conectar de novo</button>`:''}<button class="bt" data-a="adSai" data-v="${k}">Desconectar</button></div></section>
  ${typeof cpCriadas==='function'?cpCriadas(k):''}${c.dados?adPainel(k):AD.rodando?'<section class="vidro"><p class="sub">Buscando os números.</p></section>':''}`}</div>`};

/* --- conectar --- */
const adForm=(t,corpo)=>abre(`<form class="cor" data-f="${t}">${corpo}<p class="nota" id="adErro" role="alert"></p></form>`),adDiz=t=>{const e=$('#adErro');if(e)e.textContent=t};
function adEscolhe(k,contas,guarda){AD.contas={k,contas,guarda};abre(`<div class="cor"><h2>Qual conta de anúncios?</h2><div class="plista">${contas.map((c,i)=>`<div class="pl"><span class="pt"><b>${esc(c.nome||'Conta '+c.id)}</b><span class="nota">${esc(c.id)}${c.moeda?' · '+esc(c.moeda):''}${c.ativa===false?' · desativada':''}</span></span><span class="linha"><button class="bt p" data-a="adConta" data-v="${i}">Usar</button></span></div>`).join('')}</div><div class="linha"><button class="bt" data-a="fecha">Cancelar</button></div></div>`)}
function adGuarda(k,c){Object.assign(S.ads[k],{conta:c.id,login:c.login||'',nome:c.nome||'',dados:null,quando:0,erro:'',vencida:false});S.ads.aba=k;AD.contas=null;if(J.open)J.close();agendaSalva();avisa(AD_NOME[k]+' conectado.');render()}
const AAD={
 adAba:d=>{S.ads.aba=d.v;render()},adAgora:()=>adAtualiza(S.ads.aba==='google'?'google':'meta',true),
 adConta:async d=>{const x=AD.contas,c=x&&x.contas[+d.v];if(!c)return;try{await x.guarda()}catch(e){return avisa(e.message)}adGuarda(x.k,c)},
 adSai:d=>{const k=d.v==='google'?'google':'meta';for(const n of k==='meta'?['ads.meta.chave']:['ads.g.id','ads.g.segredo','ads.g.renova'])LS.poe(n,'');Object.assign(S.ads[k],{conta:'',login:'',nome:'',dados:null,quando:0,erro:'',vencida:false});agendaSalva();avisa(AD_NOME[k]+' desconectado deste aparelho.');render()},
 adMeta:()=>adForm('adMeta',`<h2>Conectar o Meta Ads</h2><p>Você faz isto uma vez. A Meta pede que cada empresa use o próprio acesso para ler os próprios anúncios. É de graça e, para a sua própria conta, não passa por análise da Meta.</p>
  <ol style="margin:0;padding-left:22px;display:grid;gap:10px;line-height:1.45"><li>Em <a href="https://developers.facebook.com/apps" target="_blank" rel="noopener" style="color:inherit">developers.facebook.com/apps</a>, crie um aplicativo ligado ao portfólio empresarial da imobiliária, com o caso de uso de anúncios (API de Marketing).</li>
  <li>Gere uma chave de acesso com a permissão <b>ads_read</b>. Para criar campanha por aqui, marque também <b>ads_management</b>, <b>pages_show_list</b> e <b>pages_read_engagement</b>, e publique o aplicativo (modo ao vivo). A chave de usuário do sistema, criada nas configurações do portfólio empresarial, não vence; a chave gerada no Explorador da Graph API vale por um tempo e depois precisa ser trocada.</li>
  <li>Confira se quem gerou a chave tem acesso à conta de anúncios, e cole a chave aqui embaixo.</li></ol>
  <p class="nota"><a href="${AD_DOC_META}" target="_blank" rel="noopener" style="color:inherit">Ver o passo a passo oficial da Meta</a>. A chave do Instagram gerada pelo login só do Instagram não lê anúncios: esta é outra chave.</p>
  <label class="campo">Chave de acesso<input name="chave" type="password" required autocomplete="off" spellcheck="false"></label>
  <label class="campo">Número da conta de anúncios, se você souber<input name="conta" inputmode="numeric" autocomplete="off" placeholder="Fica no Gerenciador de Anúncios"></label>
  <p class="nota">A chave fica cifrada neste computador e vai direto para a Meta, pelo programa do sistema neste computador. Não passa por nenhum servidor nosso.</p>
  <div class="linha"><button class="bt p">Conferir e guardar</button><button class="bt" type="button" data-a="fecha">Cancelar</button></div>`),
 adGoogle:()=>adForm('adGoogle',`<h2>Conectar o Google Ads</h2><p>Você faz isto uma vez. O Google pede que cada anunciante use o próprio projeto para ler a própria conta. É de graça, mas um dos passos depende de aprovação do Google.</p>
  <ol style="margin:0;padding-left:22px;display:grid;gap:10px;line-height:1.45"><li>Entre no <a href="https://console.cloud.google.com/auth/overview" target="_blank" rel="noopener" style="color:inherit">console do Google Cloud</a> com a conta que já acessa o seu Google Ads, crie um projeto e, nele, um cliente do tipo <b>App para computador</b> (Desktop app). Copie o ID do cliente e a chave secreta.</li>
  <li>Ative a <b>Google Ads API</b> no projeto.</li>
  <li>Na <a href="${AD_CONSOLE}" target="_blank" rel="noopener" style="color:inherit">página da Google Ads API</a>, peça para subir o nível de acesso para <b>Explorer</b>. Sem ele o projeto só lê conta de teste. A resposta do Google costuma ser automática, mas o prazo é dele.</li>
  <li>Se o projeto estiver em modo de teste, inclua o seu próprio e-mail como usuário de teste na tela de consentimento.</li>
  <li>Cole os dois dados aqui e clique em Entrar com o Google. A página de entrada abre no seu navegador, e o Google pode pedir a chave de acesso do seu aparelho (passkey).</li></ol>
  <p class="nota"><a href="${AD_DOC_GOOGLE}" target="_blank" rel="noopener" style="color:inherit">Ver os níveis de acesso na documentação do Google</a>.</p>
  <label class="campo">ID do cliente<input name="id" required autocomplete="off" spellcheck="false" placeholder="termina em .apps.googleusercontent.com" value="${esc(LS.pega('ads.g.id'))}"></label>
  <label class="campo">Chave secreta do cliente<input name="segredo" type="password" required autocomplete="off" spellcheck="false"></label>
  <p class="nota">Os dois dados e a autorização ficam cifrados neste computador e vão direto para o Google, pelo programa do sistema neste computador. Não passam por nenhum servidor nosso.</p>
  <div class="linha"><button class="bt p">Entrar com o Google</button><button class="bt" type="button" data-a="fecha">Cancelar</button></div>`)};
document.addEventListener('submit',async e=>{const f=e.target,t=f.dataset.f;if(t!=='adMeta'&&t!=='adGoogle')return;const d=Object.fromEntries(new FormData(f)),b=f.querySelector('button.p');if(b.disabled)return;b.disabled=true;adDiz('');
 try{if(t==='adMeta'){const chave=d.chave.trim(),conta=d.conta.replace(/\D/g,'');let contas;
   if(conta)contas=[{id:conta,nome:'',moeda:''}];else contas=(await adPede('meta/contas',{chave})).contas;
   if(!contas.length)throw Error('A chave funciona, mas não achei conta de anúncios ligada a ela. Preencha o número da conta e tente de novo.');
   const guarda=()=>conta?chaves({acao:'poe',itens:{'ads.meta.chave':chave}}):chaves({acao:'aceita'});f.chave.value='';if(contas.length===1){await guarda();adGuarda('meta',contas[0])}else adEscolhe('meta',contas,guarda);return}
  const id=d.id.trim(),segredo=d.segredo.trim(),{estado,link}=await adPede('google/entrar',{id,segredo});if(!/^https?:\/\//.test(link))throw Error('Endereço de entrada inválido.');window.open(link,'_blank','noopener');adDiz('Conclua a entrada na aba que acabou de abrir no seu navegador. Esta tela percebe sozinha quando terminar.');
  for(let n=0;n<300;n++){await new Promise(r=>setTimeout(r,window.AD_ESPERA_TESTE||2000));if(!J.open||!f.isConnected)return;const r=await adPede('google/espera',{estado});if(!r.fim)continue;if(r.erro)throw Error(r.erro);
   const guarda=()=>chaves({acao:'aceita'});f.segredo.value='';adDiz('Entrada concluída. Buscando as suas contas.');const {contas}=await adPede('google/contas',{});
   if(!contas.length)throw Error('A entrada deu certo, mas não achei conta do Google Ads nesta conta do Google.');if(contas.length===1){await guarda();adGuarda('google',contas[0])}else adEscolhe('google',contas,guarda);return}
  throw Error('O prazo da entrada acabou. Tente de novo.')}
 catch(x){adDiz(x.message);b.disabled=false}});
document.addEventListener('close',e=>{if(e.target?.id==='janela'&&!e.target.open&&AD.contas){AD.contas=null;chaves({acao:'solta'}).catch(()=>{})}},true);   // a chave de quem desistiu de escolher a conta não fica na memória
document.addEventListener('change',e=>{if(e.target.dataset.adper!==undefined){S.ads.periodo=e.target.value;agendaSalva();render()}});
// o valor de cada coluna aparece ao passar o mouse ou focar com o teclado
const adMostra=e=>{const h=e.target.closest?.('[data-adt]'),g=h?.closest('.adgraf'),t=g?.querySelector('.adtip');for(const o of document.querySelectorAll('.adtip'))if(o!==t)o.hidden=true;if(!t)return;
 const a=g.getBoundingClientRect(),r=h.getBoundingClientRect();t.replaceChildren(Object.assign(document.createElement('b'),{textContent:h.dataset.adt}),Object.assign(document.createElement('span'),{textContent:h.dataset.add}));t.hidden=false;
 t.style.left=Math.max(0,Math.min(a.width-t.offsetWidth,r.left-a.left+r.width/2-t.offsetWidth/2))+'px';t.style.top=Math.max(0,r.top-a.top)+'px'};
document.addEventListener('pointermove',adMostra);document.addEventListener('focusin',adMostra);
