/* Segurança da tela. Carrega depois de ia.js e antes de guarda.js.
   1. Senha que protege de verdade: ao criar a primeira senha, sorteia uma chave (AES-GCM de 256 bits) que cifra os dados deste aparelho.
      Cada pessoa guarda uma cópia dessa chave fechada com a própria senha (PBKDF2, 600 mil voltas). Sem uma senha válida não há como ler: nem nós abrimos.
   2. Chaves de acesso (IA, Instagram, anúncios) ficam no programa local, que é quem fala com a Anthropic, a OpenAI, a Meta e o Google. A página não as lê.
   3. Papel: o que é do marketing não roda para o corretor, venha de que botão vier.
   4. Tela que trava sozinha depois de um tempo parada: guarda, esquece tudo e volta para a entrada. Com a automação ligada ela só esconde, para continuar respondendo. */
const B6={faz:u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},le:t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0))};
const TXT={faz:t=>new TextEncoder().encode(t),le:u=>new TextDecoder().decode(u)}, sorte=n=>crypto.getRandomValues(new Uint8Array(n)), VOLTAS=600000;
let DK=null,DKr=null;   // a chave dos dados, só na memória, enquanto alguém está dentro
const poeDK=async r=>{DK=r?await crypto.subtle.importKey('raw',r,'AES-GCM',false,['encrypt','decrypt']):null;DKr=r};
const cifra=async(k,d)=>{const iv=sorte(12),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,d)),o=new Uint8Array(12+c.length);o.set(iv);o.set(c,12);return o};
const decifra=async(k,u)=>new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.subarray(0,12)},k,u.subarray(12)));
const daSenha=async(senha,sal,voltas)=>crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:TXT.faz(sal),iterations:voltas},await crypto.subtle.importKey('raw',TXT.faz(senha.normalize('NFKC')),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const comSenha=()=>[S.dono,...S.equipe].filter(p=>p&&p.senha), cifrado=()=>{const L=comSenha();return !!DK&&L.length>0&&L.every(p=>p.emb)};
async function poeSenha(o,senha){if(!DKr)await poeDK(S.dkt?B6.le(S.dkt):sorte(32));o.sal=hex(sorte(16));o.voltas=VOLTAS;o.emb=B6.faz(await cifra(await daSenha(senha,o.sal,VOLTAS),DKr));o.senha='cofre';if(cifrado())delete S.dkt;else S.dkt=B6.faz(DKr)}
// devolve a chave dos dados se a senha abre; null se não abre. Senha criada antes desta versão (só um resumo) é conferida e trocada pelo modo novo.
async function abreSenha(o,senha){if(!o||!o.senha)return null;if(o.emb)try{return await decifra(await daSenha(senha,o.sal,o.voltas),B6.le(o.emb))}catch{return null}
 const k=await crypto.subtle.importKey('raw',TXT.faz(senha),'PBKDF2',false,['deriveBits']),r=hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:TXT.faz(o.sal),iterations:120000},k,256));if(r!==o.senha)return null;await poeSenha(o,senha);return DKr}
const FRACAS=/^(.)\1+$|^(?:0?123456789?0?|87654321|senha\d*|imobiliaria\d*|abcd1234|qwerty\d*|password\d*)$/i;
const senhaRuim=s=>s.length<8?'Use pelo menos 8 letras ou números.':FRACAS.test(s)?'Essa senha é fácil de adivinhar. Escolha outra.':'';
/* erros seguidos: a partir do quinto, espera cada vez mais */
const ERR={pega:()=>{try{return JSON.parse(LS.pega('erros'))}catch{return {n:0,ate:0}}},errou:()=>{const n=(ERR.pega().n||0)+1;LS.poe('erros',JSON.stringify({n,ate:n<5?0:Date.now()+Math.min(900,30*2**(n-5))*1000}))},zera:()=>LS.poe('erros',''),falta:()=>Math.ceil(((ERR.pega().ate||0)-Date.now())/1000)};

/* Chaves de acesso: quem guarda e usa é o programa local (servidor.mjs). Esta página manda a chave uma vez, quando a pessoa cola, e depois só sabe que ela existe.
   Fora do aplicativo, o navegador guarda em mkt.cofre um pacote cifrado que só o programa local abre. */
const doPrograma=async(rota,o)=>{if(!temPonte())return null;try{const r=await posta(rota,o);return r.ok?await r.json():null}catch{return null}};
let cFila=Promise.resolve(),cItens=null,cPend=0;
const naFila=f=>{const p=cFila.then(f);cFila=p.catch(()=>{});return p};
const cofreAntigas=()=>{const m={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('mkt.')&&(SECRETO(k.slice(4))||DAFICHA(k.slice(4))))m[k.slice(4)]=localStorage.getItem(k)}return m};
function cofreSabe(r){if(!r)return;if(r.cofre)COFRE.id=r.cofre;COFRE.app=!!r.app;if('texto' in r)try{r.texto?localStorage.setItem('mkt.cofre',r.texto):localStorage.removeItem('mkt.cofre')}catch{}if(!cPend&&r.tem){COFRE.tem=new Set(r.tem);COFRE.fim=r.fim||{};COFRE.ficha=r.ficha||{}}}
const sessaoId=()=>cifrado()?SS.pega()?.id:undefined;
async function abreCofre(){let antigas={},texto='';try{antigas=cofreAntigas();texto=localStorage.getItem('mkt.cofre')||''}catch{}
 const r=await doPrograma('/chaves',{acao:'abre',sessao:sessaoId(),texto,antigas});if(!r)return false;COFRE.on=true;cofreSabe(r);
 if(r.ruim)avisa('As chaves guardadas não puderam ser abertas neste computador. Conecte de novo o que estiver desligado, em Ajustes.');else for(const k of Object.keys(antigas))localStorage.removeItem('mkt.'+k);return true}
const cofreAbre=()=>naFila(abreCofre);
// o programa local foi reaberto com a tela no ar: apresenta-se de novo, uma vez
async function cofreVolta(){if(cifrado()&&DKr)await sessaoPoe(S.eu);return abreCofre()}
async function pedeChaves(o,vez=0){let r;try{r=await posta('/chaves',{...o,cofre:COFRE.id,sessao:sessaoId()})}catch{throw Error('O programa do sistema não respondeu.')}const j=await r.json().catch(()=>({}));if(r.status===409&&j.tipo==='cofre'&&!vez&&await cofreVolta())return pedeChaves(o,1);if(!r.ok)throw Error(j.erro||'O programa do sistema não respondeu.');cofreSabe(j);return j}
const chaves=o=>temPonte()?naFila(()=>pedeChaves(o)):Promise.reject(Error('Abra o estúdio pelo aplicativo ou pelo atalho "abrir".'));
// guardar ou apagar um item: o que foi mudado no mesmo instante vai num pedido só
function cofrePoe(k,v){if(SECRETO(k)){v?COFRE.tem.add(k):COFRE.tem.delete(k)}else v?COFRE.ficha[k]=v:delete COFRE.ficha[k];if(!temPonte())return;if(cItens){cItens[k]=v;return}const L=cItens={[k]:v};cPend++;
 naFila(async()=>{if(cItens===L)cItens=null;cPend--;try{await pedeChaves({acao:'poe',itens:L})}catch{avisa('Não deu para guardar a conexão neste computador. Tente de novo.')}})}
// pedido que precisa de uma chave: vai só o número do cofre aberto; a chave quem põe é o programa local
async function pedeComCofre(rota,o,vez=0){await cFila;const r=await posta(rota,{...o,cofre:COFRE.id}),j=await r.json().catch(()=>({}));if(r.status===409&&j.tipo==='cofre'&&!vez&&await naFila(cofreVolta))return pedeComCofre(rota,o,1);return {ok:r.ok,j}}
const cofreFecha=()=>COFRE.id&&temPonte()?doPrograma('/chaves',{acao:'fecha',cofre:COFRE.id}).then(()=>{COFRE.id=''}):Promise.resolve();
addEventListener('pagehide',()=>{if(COFRE.id&&temPonte())try{fetch('/chaves',{method:'POST',keepalive:true,headers:{'content-type':'application/json'},body:JSON.stringify({acao:'fecha',cofre:COFRE.id})})}catch{}});

/* sessão: a chave dos dados fica na memória do programa local, para a pessoa continuar dentro ao recarregar a tela. Aba nova ou estúdio reaberto pedem a senha. */
const SS={pega:()=>{try{const [k,id]=(sessionStorage.getItem('mkt.eu')||'').split('.');return id?{k:+k,id}:null}catch{return null}},poe:v=>{try{v===null?sessionStorage.removeItem('mkt.eu'):sessionStorage.setItem('mkt.eu',v)}catch{}}};
async function sessaoPoe(k){await sessaoTira();const id=B6.faz(sorte(32)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');SS.poe(k+'.'+id);await doPrograma('/sessao',{acao:'poe',id,chave:B6.faz(DKr)})}
async function sessaoTira(){const s=SS.pega();SS.poe(null);if(s)await doPrograma('/sessao',{acao:'tira',id:s.id})}
async function sessaoPega(){const s=SS.pega();if(!s)return null;const r=await doPrograma('/sessao',{acao:'pega',id:s.id});return r?.chave?{k:s.k,chave:B6.le(r.chave)}:null}

/* papel: um ponto só, antes de qualquer botão ou formulário */
const CONEXAO=/^(?:desc|ia(?:Padrao|Assina|Nova|Sai|Limite|Cancela|Baixa|Chave|Testa)|insta(?:Conecta|Escolhe|Testa|Sai))$/, SO_DONO=/^(?:cor|logo|puxaMarca|addPessoa|tiraPessoa|recomeca\w*|apagaExemplos|ini[A-Z]\w*|ad[A-Z]\w*|cp[A-Z]\w*|cd[A-Z]\w*|au[A-Z]\w*)$/;
// corretor só age no imóvel que atende e nas peças dele, venha o número de onde vier
const DE_IMOVEL=/^(?:abreIm|criarDe|addFoto|baixarTudo|apagaIm|apagaImJa|fora|msgProp|novoPreco|parou)$/, DE_PECA=/^(?:abrirRev|selRev|verPeca|copia|baixar|partilha|publicada|restaurar|instaPublica|instaVai)$/;
const alheio=(a,id)=>{if(posso()||id===undefined)return false;if(DE_IMOVEL.test(a))return !visiveis().some(i=>i.id===+id);if(DE_PECA.test(a)){const p=pc(+id);return !p||!vejo(p)}return false};
const F_CONEXAO=/^(?:iaChave|iaNova|instaChave)$/, F_DONO=/^(?:recomeca|ini\w+|ad[A-Z]\w*|cp[A-Z]\w*|cd[A-Z]\w*|auLiga)$/, D_CONEXAO=['iamod','iapad','iaplano','iarev','ialer'], D_DONO=['marca','eq','trava'];
const naoPode=(nome,con,dono)=>(con.test(nome)&&!posso())||(dono.test(nome)&&S.eu>=0);
let travada=false;const trancada=()=>S.tranca||travada, NA_TRANCA=['recomeca','recomecaJa','fecha','tema'];
const barra=(e,t)=>{e.preventDefault();e.stopImmediatePropagation();if(t)avisa(t)}, SO_MKT='Só o marketing da imobiliária pode mudar isto.';
addEventListener('click',e=>{const a=e.target.closest?.('[data-a]')?.dataset.a;if(!a)return;if(trancada()&&!NA_TRANCA.includes(a))return barra(e);if(!trancada()&&naoPode(a,CONEXAO,SO_DONO))return barra(e,SO_MKT);if(!trancada()&&alheio(a,e.target.closest('[data-a]').dataset.id))barra(e,'Este imóvel é de outra pessoa.')},true);
addEventListener('submit',e=>{const f=e.target.dataset?.f||'';if(trancada()&&!['entrar','recomeca'].includes(f))return barra(e);if(!trancada()&&naoPode(f,F_CONEXAO,F_DONO))barra(e,SO_MKT)},true);
for(const ev of ['input','change'])addEventListener(ev,e=>{const d=e.target.dataset||{},t=ev==='change'?SO_MKT:'';if((D_DONO.some(k=>k in d)&&S.eu>=0)||(D_CONEXAO.some(k=>k in d)&&!posso())||('eu' in d&&temSenhas()))barra(e,t)},true);

/* trava por tempo parado */
let mexeu=Date.now();for(const ev of ['pointerdown','pointermove','keydown','wheel','touchstart'])addEventListener(ev,()=>{mexeu=Date.now()},{passive:true,capture:true});
const TEMPOS={5:'5 minutos',15:'15 minutos',30:'30 minutos',60:'1 hora',0:'Nunca'}, tempoTrava=()=>S.trava in TEMPOS?+S.trava:30;
function trava(){if(!temSenhas()||trancada())return;travada=true;if(J.open)J.close();S.aberta=false;render();travaDeVez()}
// esconder a tela não basta: os dados abertos continuariam na memória da página. Assim que nada depende dela, guarda e recarrega; sem a senha não há o que ler.
const emUso=()=>!!(S.gerando||S.fer.ocupado||S.fer.ceu||IG.ocupado||CP.criando||CD.gravando||AU.rodando||auLigada()||[...FILMES.values()].some(e=>e.st==='montando'));
let saindo=false;async function travaDeVez(){if(!travada||saindo||gOutra||emUso())return;clearTimeout(gT);await salva();if(!travada||saindo||gErro||gOutra||emUso())return;saindo=true;await sessaoTira();await cofreFecha();S.tranca=true;location.reload()}
setInterval(()=>{if(travada)return void travaDeVez();const m=tempoTrava();if(m&&Date.now()-mexeu>m*6e4)trava()},15000);
/* o navegador não memoriza o que é digitado aqui (nome e telefone de proprietário, chaves) nem manda para corretor ortográfico de fora */
addEventListener('focusin',e=>{const c=e.target;if(!c.matches?.('input,textarea'))return;if(!c.hasAttribute('autocomplete'))c.setAttribute('autocomplete','off');if('dono' in c.dataset||/^(?:nome|fone|email|donoNome|donoFone)$/.test(c.name||''))c.spellcheck=false},true);
addEventListener('change',e=>{if('trava' in (e.target.dataset||{})){S.trava=+e.target.value;agendaSalva();avisa(S.trava?`A tela trava depois de ${TEMPOS[S.trava]} parada.`:'A tela não trava sozinha.')}});

/* o que estava aberto na tela de uma pessoa não passa para a próxima */
const LIMPO=structuredClone(S.criar);
function limpaPessoal(){Object.assign(S,{conversa:[],agPend:null,aberta:false,desf:null,rev:null,slide:0,criar:structuredClone(LIMPO)});S.criar.im=visiveis()[0]?.id??null;Object.assign(S.fer,{sub:[],im:null,n:0,org:'im'})}

/* textos que saem para a IA: sem telefone, e-mail nem endereço de site que alguém tenha escrito na ficha */
const semContato=t=>String(t??'').replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g,'').replace(/(?:https?:\/\/|www\.)\S+/gi,'').replace(/(?:\+?55\s?)?\(?\b\d{2}\)?\s?9?\s?\d{4}[-\s]?\d{4}\b/g,'').replace(/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g,'');

/* Ajustes: onde ficam os dados e o que sai do computador, em palavras de quem usa */
const privacidade=()=>{const app=COFRE.app,prot=cifrado();return `<section class="vidro" style="max-width:620px;margin-top:20px"><h2>Segurança e privacidade</h2><p class="sub">Tudo fica neste computador. O estúdio não tem servidor: a Dataceler não recebe os seus dados nem consegue ver.</p><div class="plista">
 <div class="pl"><span class="pt"><b>Imóveis, fotos e peças</b><span class="nota">${prot?'Guardados cifrados. Só abrem com a senha de quem usa o estúdio.':'Guardados neste aparelho, sem senha. Crie a senha do marketing para eles ficarem cifrados.'}</span></span>${prot?est('ok','Protegido'):est('al','Sem senha')}</div>
 <div class="pl"><span class="pt"><b>Chaves de acesso</b><span class="nota">${app?'Guardadas no cofre do computador (Chaves do Mac ou proteção do Windows). A tela não tem acesso a elas.':prot?'Guardadas cifradas pela senha do estúdio. A tela não tem acesso a elas.':'Guardadas cifradas neste computador, mas sem senha qualquer pessoa que abrir o estúdio usa as conexões.'}</span></span>${app||prot?est('ok','Protegido'):est('al','Sem senha')}</div>
 ${S.eu<0&&temSenhas()?`<label class="pl"><span class="pt"><b>Travar a tela parada</b><span class="nota">Pede a senha de novo. A automação de comentários continua.</span></span><select data-trava aria-label="Travar a tela parada">${[5,15,30,60,0].map(m=>`<option value="${m}" ${tempoTrava()===m?'selected':''}>${TEMPOS[m]}</option>`).join('')}</select></label>`:''}</div>
 <details><summary>O que sai deste computador</summary><div class="plista"><div class="pl"><span class="pt"><b>Claude (Anthropic) ou ChatGPT (OpenAI)</b><span class="nota">Só a IA que você conectar: tipo, bairro, medidas e descrição do imóvel, e cópias reduzidas das fotos. Preço, código e dados do proprietário não vão. Telefone e e-mail escritos na descrição são tirados antes.</span></span></div>
 <div class="pl"><span class="pt"><b>Instagram e Meta Ads</b><span class="nota">O vídeo ou a imagem que você publica ou anuncia, com o texto, e as respostas da automação que você ligar.</span></span></div><div class="pl"><span class="pt"><b>Google Ads</b><span class="nota">As campanhas que você criar e a consulta dos números.</span></span></div>
 <div class="pl"><span class="pt"><b>WhatsApp</b><span class="nota">A mensagem que você mandar ao proprietário abre no WhatsApp com o telefone dele.</span></span></div></div></details>
 <p class="nota">Fotos com pessoas, placa de carro ou documento à mostra são dado pessoal: tire antes de publicar ou de mandar para a IA.</p></section>`};
