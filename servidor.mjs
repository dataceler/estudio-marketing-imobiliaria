// Programa local do Estúdio de marketing da imobiliária.
// Serve o aplicativo nesta máquina e liga a assinatura da própria pessoa: chama o Claude Code ou o
// Codex ORIGINAL, com a entrada que ela fez no programa oficial. Não lê nem guarda credencial:
// a conta, o plano e o limite usado são perguntados ao próprio programa oficial.
import http from 'node:http'; import {spawn,execFileSync} from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import zlib from 'node:zlib'; import crypto from 'node:crypto'; import {Readable} from 'node:stream';
const PORTA=+(process.env.PORTA||5191), AQUI=import.meta.dirname, HOSTS=[`127.0.0.1:${PORTA}`,`localhost:${PORTA}`], MAX=12e6;
const WIN=process.platform==='win32', EXE=WIN?'.exe':'', APP=process.env.MKT_APP==='1';   // APP: aberto pelo aplicativo instalado, sem terminal
// Pasta do estúdio neste computador: as contas a mais (cada uma na sua pasta), a cópia própria dos programas oficiais e a última leitura de limite.
const DADOS=process.env.MKT_DADOS||path.join(os.homedir(),'.estudio-marketing'), ARQ=path.join(DADOS,'contas.json'), PROGS_DIR=path.join(DADOS,'programas');
const PROPRIO={claude:path.join(PROGS_DIR,'claude','claude'+EXE),chatgpt:path.join(PROGS_DIR,'codex','bin','codex'+EXE)};   // onde fica a cópia do estúdio
// Sem chave de API: só a assinatura. No Windows o programa oficial precisa de mais variáveis do sistema para achar a pasta da pessoa.
const AMB=WIN?['USERPROFILE','HOMEDRIVE','HOMEPATH','USERNAME','APPDATA','LOCALAPPDATA','PROGRAMDATA','ProgramFiles','ProgramFiles(x86)','ProgramW6432','SystemRoot','SystemDrive','windir','ComSpec','PATHEXT','TEMP','TMP','LANG','OS','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS']:['HOME','USER','LOGNAME','LANG','TMPDIR','SHELL'];
const env=Object.fromEntries(AMB.filter(k=>process.env[k]).map(k=>[k,process.env[k]]));
// Aberto pelo ícone (sem terminal), o Mac entrega um PATH curto, sem a pasta onde a pessoa instalou o Claude Code ou o Codex. Pergunta ao terminal dela qual é o PATH de verdade.
function caminhoDoTerminal(){if(WIN||!APP)return '';try{const o=execFileSync(process.env.SHELL||'/bin/zsh',['-ilc','printf "\\n__MKT__%s__MKT__\\n" "$PATH"'],{timeout:4000,encoding:'utf8',stdio:['ignore','pipe','ignore'],env:{...process.env,DISABLE_AUTO_UPDATE:'true'}});return (/__MKT__(.*)__MKT__/.exec(o)||[])[1]||''}catch{return ''}}
env.PATH=[...new Set([path.join(os.homedir(),'.local','bin'),...caminhoDoTerminal().split(path.delimiter),...(process.env.PATH||'').split(path.delimiter),...(APP?(WIN?[path.join(process.env.APPDATA||os.homedir(),'npm')]:['/opt/homebrew/bin','/usr/local/bin']):[path.dirname(process.execPath)])])].filter(Boolean).join(path.delimiter);
// Onde está cada programa oficial: a cópia do estúdio vem primeiro; depois, o que a pessoa instalou. Sempre o arquivo do programa, nunca um comando montado em texto.
const ARQUI=process.arch==='arm64'?'arm64':'x64', TRIPLO=WIN?(ARQUI==='arm64'?'aarch64':'x86_64')+'-pc-windows-msvc':'';
const ehArq=f=>{try{return fs.statSync(f).isFile()}catch{return false}};
// No Windows, quem instalou pelo npm tem só um atalho .cmd. O estúdio não roda atalho: procura o programa de verdade que o atalho chama.
function atrasDoAtalho(nome,pastaDoAtalho){const r=path.join(pastaDoAtalho,'node_modules'),a=path.join(r,'@anthropic-ai'),o=path.join(r,'@openai');
 const L=nome==='claude'?[path.join(a,'claude-code','node_modules','@anthropic-ai','claude-code-win32-'+ARQUI,'claude.exe'),path.join(a,'claude-code-win32-'+ARQUI,'claude.exe'),path.join(a,'claude-code','bin','claude.exe')]
  :[path.join(o,'codex','node_modules','@openai','codex-win32-'+ARQUI,'vendor',TRIPLO,'bin','codex.exe'),path.join(o,'codex-win32-'+ARQUI,'vendor',TRIPLO,'bin','codex.exe')];
 return L.find(f=>{try{return fs.statSync(f).size>1e6}catch{return false}})||''}
const achados=new Map();
function onde(nome){const m=achados.get(nome);if(m&&Date.now()-m.t<20000)return m.f;let f='';const pr=PROPRIO[nome==='codex'?'chatgpt':nome];
 if(pr&&ehArq(pr))f=pr;else for(const d of env.PATH.split(path.delimiter)){if(ehArq(path.join(d,nome+EXE))){f=path.join(d,nome+EXE);break}if(WIN&&ehArq(path.join(d,nome+'.cmd'))&&(f=atrasDoAtalho(nome,d)))break}
 achados.set(nome,{t:Date.now(),f});return f}
const vivos=new Set(), mata=p=>{try{if(WIN&&p.pid)spawn('taskkill',['/pid',String(p.pid),'/T','/F'],{stdio:'ignore',windowsHide:true}).on('error',()=>{});else p.kill('SIGTERM')}catch{}};
// Abre um programa oficial pelo arquivo dele. Devolve null se ele não está neste computador.
function abre(nome,args,o){const f=onde(nome);if(!f)return null;const p=spawn(f,args,{windowsHide:true,...o});vivos.add(p);const sai=()=>vivos.delete(p);p.on('close',sai);p.on('error',sai);return p}
// As fotos de um pedido passam por uma pasta temporária só desta conta do computador, apagada no fim do pedido. Se o estúdio fechar no meio, ela é apagada ao fechar ou na próxima abertura.
const TEMP='mkt-estudio-', temps=new Set(), vazio=()=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),TEMP));temps.add(d);return d}, some=d=>{temps.delete(d);try{fs.rmSync(d,{recursive:true,force:true})}catch{}};
try{for(const n of fs.readdirSync(os.tmpdir()))if(n.startsWith(TEMP)){const d=path.join(os.tmpdir(),n);if(Date.now()-fs.statSync(d).mtimeMs>9e5)some(d)}}catch{}
if(!WIN)try{fs.chmodSync(DADOS,0o700)}catch{}
function rodar(cmd,args,{entrada='',cwd=os.homedir(),limite=180000,amb=env}={}){return new Promise(ok=>{let p;try{p=abre(cmd,args,{env:amb,cwd})}catch(x){return ok({c:-1,o:'',e:String(x.message)})}if(!p)return ok({c:-1,o:'',e:'O programa oficial não está neste computador.'});let o='',e='';const t=setTimeout(()=>mata(p),limite);
 p.stdout.on('data',d=>o+=d);p.stderr.on('data',d=>e+=d);p.on('error',x=>{clearTimeout(t);ok({c:-1,o,e:String(x.message)})});p.on('close',c=>{clearTimeout(t);ok({c,o,e})});p.stdin.on('error',()=>{});p.stdin.end(entrada)})}

/* Conexão pela assinatura, no molde de um gerenciador de provedores: o programa oficial é baixado por um clique,
   a entrada acontece no navegador da pessoa e esta tela só acompanha. Nenhuma senha ou chave passa por aqui.
   Várias contas por IA: a "computador" é a que já está aberta no programa oficial; cada conta a mais ganha a sua
   pasta de configuração (CLAUDE_CONFIG_DIR ou CODEX_HOME), e é o programa oficial que guarda a entrada lá dentro. */
const PROG={claude:'claude',chatgpt:'codex'}, IASOK=['claude','chatgpt'], PACOTE={claude:'@anthropic-ai/claude-code',chatgpt:'@openai/codex'}, MAX_CONTAS=9, PERTO=+(process.env.MKT_PERTO||95);   // PERTO: a partir de quantos por cento a conta é poupada no rodízio (o roteiro de teste com conta real baixa esse número)
const anda={login:null,baixa:{},aviso:{}};   // login: {ia,id,ch,p,link,nova}; baixa[ia]: {p} enquanto baixa, {erro} se falhou
let reg={claude:[],chatgpt:[],limites:{}};try{const r=JSON.parse(fs.readFileSync(ARQ,'utf8'));for(const k of IASOK)if(Array.isArray(r[k]))reg[k]=r[k].filter(c=>c&&/^c\d{1,4}$/.test(c.id)).map(c=>({id:c.id}));if(r.limites&&typeof r.limites==='object')reg.limites=r.limites}catch{}
const grava=()=>{try{fs.mkdirSync(DADOS,{recursive:true,mode:0o700});fs.writeFileSync(ARQ,JSON.stringify(reg),{mode:0o600})}catch{}};
const pasta=(ia,id)=>path.join(DADOS,'contas',ia,id), ids=ia=>['computador',...reg[ia].map(c=>c.id)], idOk=(ia,id)=>ids(ia).includes(id);
const ambDe=(ia,id)=>id==='computador'?env:{...env,[ia==='claude'?'CLAUDE_CONFIG_DIR':'CODEX_HOME']:pasta(ia,id)};
const guarda=(ia,id,lim)=>{reg.limites[ia+'/'+id]=lim;grava()}, parada={};   // parada[conta]: até quando ela ficou sem limite
let verMem=null,verT=0;
async function versoes(){if(verMem&&Date.now()-verT<60000)return verMem;const [a,b]=await Promise.all([rodar('claude',['--version'],{limite:8000}),rodar('codex',['--version'],{limite:8000})]),v=r=>r.c===0?(/\d+\.\d+\.\d+/.exec(r.o)||[''])[0]:'';verT=Date.now();return verMem={claude:v(a),chatgpt:v(b)}}
// O Codex tem um modo de conversa por linhas (app-server), ainda marcado como experimental: é por ele que vêm o e-mail, o plano e o limite usado.
function codexApp(id,passos,limite=15000){return new Promise(ok=>{let p,feito=false;const fim=v=>{if(feito)return;feito=true;clearTimeout(t);if(p)mata(p);ok(v)},t=setTimeout(()=>fim(null),limite);
 try{p=abre('codex',['app-server'],{env:ambDe('chatgpt',id),stdio:['pipe','pipe','ignore']})}catch{}if(!p)return fim(null);let buf='',n=0;const esp=new Map();p.on('error',()=>fim(null));p.on('close',()=>fim(null));p.stdin.on('error',()=>{});
 p.stdout.on('data',d=>{buf+=d;let i;while((i=buf.indexOf('\n'))>=0){let m=null;try{m=JSON.parse(buf.slice(0,i))}catch{}buf=buf.slice(i+1);if(m&&m.id!=null&&esp.has(m.id)){esp.get(m.id)(m);esp.delete(m.id)}}});
 const pede=(method,params)=>new Promise(r=>{const i=++n;esp.set(i,m=>r(m.error?null:m.result));p.stdin.write(JSON.stringify({jsonrpc:'2.0',id:i,method,params})+'\n')});
 (async()=>{if(!await pede('initialize',{clientInfo:{name:'estudio-marketing',title:'Estúdio de marketing',version:'1.0.0'}}))return fim(null);p.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'initialized'})+'\n');fim(await passos(pede))})().catch(()=>fim(null))})}
const janela=(pct,volta)=>typeof pct==='number'&&isFinite(pct)?{pct:Math.max(0,Math.min(100,Math.round(pct))),volta:(+volta||0)*1000}:null;
const codexInfo=id=>codexApp(id,async pede=>{const a=await pede('account/read',{refreshToken:false}),c=a?.account,r=c?.type==='chatgpt'?await pede('account/rateLimits/read'):null,L=r?.rateLimits;
 return {conta:c?.type==='chatgpt'&&typeof c.email==='string'?c.email.slice(0,120):null,plano:c?.type==='chatgpt'&&typeof c.planType==='string'?c.planType.slice(0,40):null,limite:L?{curto:janela(L.primary?.usedPercent,L.primary?.resetsAt),semana:janela(L.secondary?.usedPercent,L.secondary?.resetsAt),cheio:!!L.rateLimitReachedType,visto:Date.now()}:null}});
// O Claude Code avisa o limite a cada pedido, num evento do fluxo de saída.
const limClaude=i=>{const u=i.unifiedWindows||{},f=w=>w?janela(w.utilization*100,w.resetsAt):null;return {curto:f(u.five_hour)||(i.rateLimitType==='five_hour'&&typeof i.utilization==='number'?janela(i.utilization*100,i.resetsAt):null),semana:f(u.seven_day),cheio:i.status==='rejected',visto:Date.now()}};
function fluxoClaude(o,id){let j=null,lim=null;for(const l of o.split('\n')){try{const x=JSON.parse(l);if(x.type==='result')j=x;else if(x.type==='rate_limit_event'&&x.rate_limit_info)lim=x.rate_limit_info}catch{}}if(lim)guarda('claude',id,limClaude(lim));return {j,lim}}
const infoMem=new Map();   // conta -> {t,v}: o que o programa oficial disse dela
async function infoConta(ia,id,fresco){const ch=ia+'/'+id,m=infoMem.get(ch),ent=anda.login?.ch===ch&&!anda.login.fim,ttl=ent?1500:ia==='claude'?5000:30000;if(!fresco&&m&&Date.now()-m.t<ttl)return m.v;const amb=ambDe(ia,id);let v;
 if(ia==='claude'){const a=await rodar('claude',['auth','status','--json'],{limite:15000,amb});let c={};try{c=JSON.parse(a.o)}catch{}const l=!!c.loggedIn&&c.authMethod==='claude.ai';v={instalado:a.c!==-1,logada:l,conta:l&&typeof c.email==='string'?c.email.slice(0,120):null,plano:l&&typeof c.subscriptionType==='string'?c.subscriptionType.slice(0,40):null}}
 else{const a=await rodar('codex',['login','status'],{limite:15000,amb}),l=/using ChatGPT/i.test(a.o+a.e);v={instalado:a.c!==-1,logada:l,conta:null,plano:null};if(l&&!ent){const i=await codexInfo(id);if(i){v.conta=i.conta;v.plano=i.plano;if(i.limite)guarda(ia,id,i.limite)}}}
 infoMem.set(ch,{t:Date.now(),v});return v}
async function estado(fresco){const [v,...R]=await Promise.all([versoes(),...IASOK.map(ia=>Promise.all(ids(ia).map(id=>infoConta(ia,id,fresco))))]),o={};
 IASOK.forEach((ia,n)=>{const vs=R[n],cs=ids(ia).map((id,k)=>{const ch=ia+'/'+id,x=vs[k];return {id,conta:x.conta,plano:x.plano,logada:x.logada,entrando:anda.login?.ch===ch,limite:x.logada?reg.limites[ch]||null:null,parada:parada[ch]>Date.now()?parada[ch]:null}}).filter(c=>c.logada||c.entrando||c.id!=='computador'),pri=cs.find(c=>c.logada),av=anda.aviso[ia]||null;delete anda.aviso[ia];
  o[ia]={instalado:vs[0].instalado,versao:v[ia],origem:onde(PROG[ia]).startsWith(PROGS_DIR+path.sep)?'estudio':'computador',contas:cs,assinatura:!!pri,plano:pri?.plano||null,conta:pri?.conta||null,entrando:anda.login?.ia===ia,link:anda.login?.ia===ia?anda.login.link:null,baixando:!!anda.baixa[ia]?.p,baixaPct:anda.baixa[ia]?.p?anda.baixa[ia].pct||0:null,erroBaixa:anda.baixa[ia]?.erro||null,aviso:av}});return o}
const tira=(ia,id)=>{reg[ia]=reg[ia].filter(c=>c.id!==id);delete reg.limites[ia+'/'+id];delete parada[ia+'/'+id];grava();infoMem.delete(ia+'/'+id);try{fs.rmSync(pasta(ia,id),{recursive:true,force:true})}catch{}};
async function sai(ia,id){if(id==='computador')return;await rodar(PROG[ia],ia==='claude'?['auth','logout']:['logout'],{limite:15000,amb:ambDe(ia,id)});tira(ia,id)}   // a conta deste computador é da pessoa: o estúdio nunca sai dela
const fimLogin=()=>{const L=anda.login;if(!L)return;anda.login=null;infoMem.delete(L.ch);mata(L.p);if(L.nova)tira(L.ia,L.id)};
const LINK=/https:\/\/(?:claude\.ai|claude\.com|platform\.claude\.com|auth\.openai\.com|chatgpt\.com)\/[^\s"'<>\x1b]+/;
// MKT_ACEITA_REPETIDA só existe para o roteiro de teste com conta real (testes/cr6.py), que entra duas vezes com a mesma conta.
async function confere(L){const v=await infoConta(L.ia,L.id,true);if(L.id==='computador')return;if(!v.logada){if(L.nova)tira(L.ia,L.id);return}
 if(v.conta&&!process.env.MKT_ACEITA_REPETIDA)for(const o of ids(L.ia))if(o!==L.id){const x=await infoConta(L.ia,o);if(x.logada&&x.conta===v.conta){await sai(L.ia,L.id);anda.aviso[L.ia]='Essa conta já estava na lista. Para adicionar outra, saia dela no navegador e entre com a outra.';return}}}
function entrar(ia,id,{nova=false,email=''}={}){fimLogin();const ch=ia+'/'+id;if(id!=='computador')fs.mkdirSync(pasta(ia,id),{recursive:true,mode:0o700});infoMem.delete(ch);
 const p=abre(PROG[ia],ia==='claude'?['auth','login','--claudeai',...(email?['--email',email]:[])]:['login'],{env:ambDe(ia,id),stdio:['ignore','pipe','pipe']});if(!p)throw Error('sem programa');const L=anda.login={ia,id,ch,p,link:null,nova};
 const le=d=>{const m=LINK.exec(String(d));if(m&&!L.link&&/redirect_uri=http%3A%2F%2F(?:localhost|127\.0\.0\.1)/i.test(m[0]))L.link=m[0]}; // só o endereço que volta sozinho para este computador
 p.stdout.on('data',le);p.stderr.on('data',le);const fim=async()=>{if(anda.login!==L||L.fim)return;L.fim=true;infoMem.delete(ch);await confere(L).catch(()=>{});if(anda.login===L)anda.login=null};p.on('error',fim);p.on('close',fim);setTimeout(()=>{if(anda.login!==L||L.fim)return;L.fim=true;mata(p);infoMem.delete(ch);confere(L).catch(()=>{}).then(()=>{if(anda.login===L)anda.login=null})},300000).unref()}   // enquanto confere a conta, a tela ainda mostra a entrada em andamento; no fim do prazo, a conta que entrou fica
/* Baixar: cópia própria do programa oficial, dentro da pasta do estúdio. Nada é instalado no resto do computador e não precisa de Node nem de npm.
   O estúdio pergunta ao registro público onde a Anthropic e a OpenAI publicam (registry.npmjs.org) qual é a versão atual para este sistema,
   baixa o pacote, confere a assinatura de conteúdo (sha512) que o registro informa e só então põe o programa no lugar. */
const REGISTRO=(process.env.MKT_REGISTRO||'https://registry.npmjs.org').replace(/\/+$/,''), SIS={darwin:'darwin',win32:'win32',linux:'linux'}[process.platform]+'-'+ARQUI;
const TRIPLO_CODEX={'darwin-arm64':'aarch64-apple-darwin','darwin-x64':'x86_64-apple-darwin','win32-x64':'x86_64-pc-windows-msvc','win32-arm64':'aarch64-pc-windows-msvc','linux-x64':'x86_64-unknown-linux-musl','linux-arm64':'aarch64-unknown-linux-musl'}[SIS];
// No Mac, o programa baixado só vale se a assinatura digital dele for da própria empresa (o código da equipe na Apple). Com registro de teste não há o que conferir.
const EQUIPE={claude:'Q6L2SF6YDW',chatgpt:'2DC432GLL2'}, assinado=(ia,f)=>process.platform!=='darwin'||!!process.env.MKT_REGISTRO||new Promise(ok=>{const p=spawn('/usr/bin/codesign',['--verify','--strict','-R',`=anchor apple generic and certificate leaf[subject.OU] = "${EQUIPE[ia]}"`,f],{stdio:'ignore'});p.on('error',()=>ok(false));p.on('close',c=>ok(c===0))});
const VERSAO_OK=/^\d+\.\d+\.\d+[\w.\-]*$/;
async function doRegistro(cam,sinal){const r=await fetch(REGISTRO+cam,{redirect:'error',signal:sinal,headers:{accept:'application/json'}});if(!r.ok)throw Error('registro '+r.status);return r.json()}
async function pacoteDe(ia,sinal){let m,p;
 if(ia==='claude'){m=await doRegistro('/@anthropic-ai/claude-code/latest',sinal);if(!VERSAO_OK.test(m.version))throw Error('versão');p=await doRegistro(`/@anthropic-ai/claude-code-${SIS}/${m.version}`,sinal)}
 else{m=await doRegistro('/@openai/codex/latest',sinal);const d=/^npm:@openai\/codex@(.+)$/.exec(m.optionalDependencies?.['@openai/codex-'+SIS]||'');if(!d||!VERSAO_OK.test(d[1]))throw Error('sem pacote para este sistema');p=await doRegistro('/@openai/codex/'+d[1],sinal)}
 const url=String(p.dist?.tarball||''),sri=/^sha512-([A-Za-z0-9+/]{86}==)$/.exec(p.dist?.integrity||'');if(!url.startsWith(REGISTRO+'/')||!sri)throw Error('pacote sem assinatura de conteúdo');return {url,sha:sri[1],versao:m.version}}
// Lê um arquivo .tar em fluxo e grava só o que "destino" aceitar. Nunca segue atalho nem sai da pasta.
async function desempacota(fonte,destino){let sobra=Buffer.alloc(0),falta=0,pula=0,fh=null,longo=null,extra={};const pad=n=>(512-n%512)%512,txt=(h,a,n)=>{const f=h.subarray(a,a+n),z=f.indexOf(0);return f.toString('utf8',0,z<0?n:z)};let mem=null,memTipo='';
 try{for await(const d of fonte){sobra=sobra.length?Buffer.concat([sobra,d]):d;
  for(;;){if(falta>0){const n=Math.min(falta,sobra.length);if(!n)break;const c=sobra.subarray(0,n);if(fh)await fh.write(c);else if(mem)mem.push(Buffer.from(c));sobra=sobra.subarray(n);falta-=n;if(falta)break;
     if(fh){await fh.close();fh=null}if(mem){const t=Buffer.concat(mem).toString('utf8');mem=null;if(memTipo==='L')longo=t.replace(/\0+$/,'');else for(const m of t.matchAll(/\d+ ([^=\n]+)=([^\n]*)\n/g))extra[m[1]]=m[2]}continue}
   if(pula>0){const n=Math.min(pula,sobra.length);if(!n)break;sobra=sobra.subarray(n);pula-=n;if(pula)break;continue}
   if(sobra.length<512)break;const h=sobra.subarray(0,512);sobra=sobra.subarray(512);if(h.every(b=>!b))continue;
   const tipo=String.fromCharCode(h[156]||48);let tam=parseInt(txt(h,124,12).trim()||'0',8),nome=txt(h,0,100);if(txt(h,257,5)==='ustar'&&txt(h,345,155))nome=txt(h,345,155)+'/'+nome;const modo=parseInt(txt(h,100,8).trim()||'0',8);
   if(!Number.isFinite(tam)||tam<0)throw Error('pacote corrompido');
   if(tipo==='x'||tipo==='L'){if(tam>1e6)throw Error('pacote corrompido');mem=[];memTipo=tipo;falta=tam;pula=pad(tam);if(!tam){mem=null}continue}
   if(tipo==='g'){pula=tam+pad(tam);continue}
   if(longo){nome=longo;longo=null}if(extra.path){nome=extra.path}if(extra.size)tam=+extra.size;extra={};
   const alvo=tipo==='0'?destino(nome):null;
   if(!alvo){pula=tam+pad(tam);continue}
   fs.mkdirSync(path.dirname(alvo),{recursive:true});fh=await fs.promises.open(alvo,'w',modo&0o111?0o755:0o644);falta=tam;pula=pad(tam);if(!tam){await fh.close();fh=null}}}
  if(falta||fh)throw Error('pacote incompleto')}finally{if(fh)await fh.close().catch(()=>{})}}
// Do pacote, o estúdio guarda só o programa: no Claude Code é um arquivo; no Codex é a pasta do sistema, com as peças que ele procura ao lado.
function destinoDe(ia,raiz){const base=ia==='claude'?'package/':`package/vendor/${TRIPLO_CODEX}/`;return nome=>{if(!nome.startsWith(base))return null;const r=nome.slice(base.length);if(!r||r.split('/').some(x=>!x||x==='.'||x==='..')||/[\\:\0]/.test(r))return null;
  if(ia==='claude'&&r!=='claude'+EXE)return null;return path.join(raiz,...r.split('/'))}}
async function baixa(ia,st,sinal){const nome=ia==='claude'?'claude':'codex',final=path.join(PROGS_DIR,nome),tmp=path.join(PROGS_DIR,'.baixando-'+nome);fs.mkdirSync(PROGS_DIR,{recursive:true,mode:0o700});fs.rmSync(tmp,{recursive:true,force:true});
 try{const {url,sha}=await pacoteDe(ia,sinal),r=await fetch(url,{redirect:'error',signal:sinal});if(!r.ok||!r.body)throw Error('pacote '+r.status);
  const total=+r.headers.get('content-length')||0,h=crypto.createHash('sha512'),gz=zlib.createGunzip({chunkSize:1<<20}),origem=Readable.fromWeb(r.body);let veio=0;
  origem.on('data',d=>{h.update(d);veio+=d.length;if(total)st.pct=Math.min(99,Math.floor(veio*100/total))});origem.on('error',e=>gz.destroy(e));origem.pipe(gz);
  await desempacota(gz,destinoDe(ia,tmp));if(h.digest('base64')!==sha)throw Error('o pacote não confere com a assinatura do registro');
  const prog=path.join(tmp,...(ia==='claude'?['claude'+EXE]:['bin','codex'+EXE]));if(!ehArq(prog))throw Error('o pacote veio sem o programa');if(!await assinado(ia,prog))throw Error('a assinatura digital do programa não é de quem deveria');
  for(let n=0;;n++){try{fs.rmSync(final,{recursive:true,force:true});fs.renameSync(tmp,final);break}catch(x){if(n>4)throw x;await new Promise(r=>setTimeout(r,400))}}}finally{fs.rmSync(tmp,{recursive:true,force:true})}}
function baixar(ia){if(anda.baixa[ia]?.p)return;const proprio=process.env['MKT_BAIXA_'+ia.toUpperCase()],ctl=new AbortController(),st=anda.baixa[ia]={p:ctl,pct:0},t=setTimeout(()=>ctl.abort(),900000);t.unref();   // MKT_BAIXA_*: só os roteiros de teste, que trocam o download por um comando
 const feito=proprio?new Promise(ok=>{const p=spawn('/bin/sh',['-c',proprio],{env,cwd:os.homedir(),stdio:'ignore'});p.on('error',ok);p.on('close',ok);ctl.signal.addEventListener('abort',()=>mata(p))}):baixa(ia,st,ctl.signal).catch(()=>{});
 feito.then(async()=>{clearTimeout(t);verMem=null;infoMem.clear();achados.clear();anda.baixa[ia]={};const e=await estado(true);if(!e[ia].instalado)anda.baixa[ia]={erro:'Não deu para baixar o programa. Confira a internet e tente de novo.'}})}
// grava as imagens (data URI JPEG ou PNG) na pasta temporária e devolve os nomes
const lidas=L=>(Array.isArray(L)?L:[]).slice(0,24).map(u=>{const m=typeof u==='string'&&/^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(u);if(!m)throw Error('Imagem inválida.');return {tipo:m[1],dado:m[2]}});
function imagens(cwd,L){return lidas(L).map((x,k)=>{const n=`foto-${k+1}.${x.tipo==='png'?'png':'jpg'}`;fs.writeFileSync(path.join(cwd,n),Buffer.from(x.dado,'base64'));return n})}
// O Claude Code roda sem nenhuma ferramenta: as fotos vão dentro do pedido, então ele não lê arquivo da máquina.
const MODELOS_PLANO=['opus','sonnet','haiku'], SEM_LIMITE=/usage limit|rate limit|limit reached|out of (?:extra )?usage|hit your limit/i;
const semLimite=(msg,volta)=>{const e=Error(msg);e.limite=true;e.volta=volta||0;return e};
const BASE_CLAUDE=['--output-format','stream-json','--verbose','--tools','','--setting-sources','','--strict-mcp-config','--disable-slash-commands','--no-session-persistence'];
async function claude({sistema,texto,esquema,imgs,modelo},id){const cwd=vazio();try{const L=lidas(imgs),msg={type:'user',message:{role:'user',content:[...L.map(x=>({type:'image',source:{type:'base64',media_type:'image/'+x.tipo,data:x.dado}})),{type:'text',text:texto}]}};
 const r=await rodar('claude',['-p','--input-format','stream-json',...BASE_CLAUDE,'--json-schema',JSON.stringify(esquema),'--system-prompt',sistema,'--model',MODELOS_PLANO.includes(modelo)?modelo:'sonnet'],{entrada:JSON.stringify(msg)+'\n',cwd,amb:ambDe('claude',id)});
 const {j,lim}=fluxoClaude(r.o,id);if(!j)throw Error((r.e||r.o||'sem resposta').slice(0,300));
 if(j.is_error){if(lim?.status==='rejected'||SEM_LIMITE.test(String(j.result)))throw semLimite('Esta conta do Claude chegou no limite do plano.',(lim?.resetsAt||0)*1000);throw Error(String(j.result).slice(0,300))}
 return {saida:j.structured_output??JSON.parse(j.result),modelo:Object.keys(j.modelUsage||{}).join(', ')}}finally{some(cwd)}}
// O Codex é um programa que sabe mexer no computador. O estúdio não precisa disso: desliga a internet, os aplicativos, as extensões e o navegador dele, e, para texto, também o terminal.
// Assim, uma frase escondida numa foto ou numa ficha não consegue fazer a IA abrir arquivo da pessoa.
const SEM=['apps','plugins','hooks','multi_agent','browser_use','browser_use_external','computer_use','in_app_browser','skill_mcp_dependency_install'], CODEX_FECHADO=['-c','web_search="disabled"',...SEM.flatMap(f=>['-c',`features.${f}=false`])], CODEX_SEM_TERMINAL=['shell_tool','unified_exec'].flatMap(f=>['-c',`features.${f}=false`]);
async function chatgpt({sistema,texto,esquema,imgs},id){const cwd=vazio(),ch='chatgpt/'+id;try{const nomes=imagens(cwd,imgs);fs.writeFileSync(path.join(cwd,'e.json'),JSON.stringify(esquema));const s=path.join(cwd,'s.json');
 const r=await rodar('codex',['exec','--skip-git-repo-check','--ephemeral','--ignore-user-config','-s','read-only',...CODEX_FECHADO,...CODEX_SEM_TERMINAL,...nomes.flatMap(n=>['-i',path.join(cwd,n)]),'--output-schema',path.join(cwd,'e.json'),'-o',s,'-'],{entrada:`${sistema}\n\nResponda sem usar ferramentas.\n\n${texto}`,cwd,amb:ambDe('chatgpt',id)});
 if(!fs.existsSync(s)){const t=r.e||r.o;await infoConta('chatgpt',id,true);const L=reg.limites[ch];if(L?.cheio||SEM_LIMITE.test(t))throw semLimite('Esta conta do ChatGPT chegou no limite do plano.',L?.curto?.pct>=PERTO?L.curto.volta:L?.semana?.pct>=PERTO?L.semana.volta:0);throw Error(t.slice(-300))}
 infoConta('chatgpt',id,true).catch(()=>{});   // relê o limite depois do pedido, sem segurar a resposta
 return {saida:JSON.parse(fs.readFileSync(s,'utf8')),modelo:(r.e.match(/^model: (.+)$/m)||[])[1]||'padrão do Codex'}}finally{some(cwd)}}
// Mede o limite agora. No ChatGPT é uma pergunta ao programa; no Claude é um pedido mínimo, porque ele só informa o limite junto de uma resposta.
async function medir(ia,id){const ch=ia+'/'+id;if(ia==='chatgpt'){await infoConta(ia,id,true);return reg.limites[ch]||null}
 const cwd=vazio();try{const r=await rodar('claude',['-p',...BASE_CLAUDE,'--model','haiku','Responda só: ok'],{cwd,limite:60000,amb:ambDe(ia,id)});fluxoClaude(r.o,id);return reg.limites[ch]||null}finally{some(cwd)}}
// Rodízio: com "revezar" ligado, usa a conta escolhida até ela chegar perto do limite; depois a próxima livre; se todas estão no limite, a que volta primeiro.
function ordem(ia,pref,revezar,contas){const p=contas.find(c=>c.id===pref)||contas[0];if(!p)return [];if(!revezar)return [p];
 const livre=c=>!(parada[ia+'/'+c.id]>Date.now())&&!c.limite?.cheio&&Math.max(c.limite?.curto?.pct||0,c.limite?.semana?.pct||0)<PERTO,volta=c=>parada[ia+'/'+c.id]||(c.limite?.semana?.pct>=PERTO?c.limite.semana.volta:c.limite?.curto?.volta)||0,resto=contas.filter(c=>c!==p);
 return [...(livre(p)?[p]:[]),...resto.filter(livre),...[p,...resto].filter(c=>!livre(c)).sort((a,b)=>volta(a)-volta(b))]}
async function pedeIA(ia,b){const cs=(await estado())[ia].contas.filter(c=>c.logada);if(!cs.length){const e=Error('Conecte a sua assinatura primeiro.');e.st=409;throw e}
 const pref=(cs.find(c=>c.id===b.conta)||cs[0]).id,fila=ordem(ia,pref,!!b.revezar,cs);let ult;
 for(const c of fila){try{const r=await(ia==='claude'?claude:chatgpt)({sistema:b.sistema,texto:b.texto,esquema:b.esquema,imgs:b.imagens,modelo:b.modelo},c.id);delete parada[ia+'/'+c.id];return {...r,plano:c.plano,conta:c.id,contaNome:c.conta,trocou:c.id!==pref,limite:reg.limites[ia+'/'+c.id]||null}}
  catch(x){ult=x;if(!x.limite)throw x;parada[ia+'/'+c.id]=x.volta>Date.now()?x.volta:Date.now()+9e5}}
 if(ult.limite){const v=Math.min(...fila.map(c=>parada[ia+'/'+c.id]||Infinity));ult=Error((fila.length>1?'Todas as contas chegaram no limite do plano.':ult.message)+(isFinite(v)?` Volta às ${new Date(v).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}.`:''));ult.st=429}throw ult}
// Pedidos fixos de edição de foto: o navegador manda só o nome do pedido, nunca o texto.
const PED_INI='Edite a foto anexada (foto-1, nesta pasta): ', PED_FIM='Use a sua ferramenta de edição de imagem. Salve o resultado como saida.png nesta pasta. Se você não tiver ferramenta de imagem, responda apenas: SEM FERRAMENTA DE IMAGEM. Não use Python nem filtros de cor para simular.';
const PED_TX={ceu:'troque apenas o céu por um céu azul limpo de dia claro. Não altere o imóvel, as árvores, os móveis, as pessoas nem o enquadramento, e não acrescente nem tire nenhum objeto.',luz:'trate a foto como um fotógrafo de imóveis faria: corrija a exposição, clareie as sombras, recupere as janelas estouradas, acerte o balanço de branco e deixe as cores naturais. Não acrescente, não tire e não mude de lugar nenhum objeto, móvel, parede, piso, janela ou vista, e mantenha o enquadramento.',arruma:'tire apenas a bagunça solta, como roupas, louça, sacolas, fios, lixo, brinquedos e objetos pessoais espalhados. Mantenha exatamente os móveis, os eletrodomésticos, as paredes, o piso, as janelas, a iluminação e o enquadramento. Não acrescente nada.',mobilia:'o ambiente está vazio. Coloque móveis e decoração simples e atuais, na escala certa para o cômodo, como uma ambientação de anúncio. Não altere paredes, piso, teto, portas, janelas, a vista nem o tamanho do cômodo, e mantenha o enquadramento.'};
const PEDIDOS=Object.fromEntries(Object.entries(PED_TX).map(([k,t])=>[k,PED_INI+t+' '+PED_FIM]));
async function imagem({pedido,img},id){const cwd=vazio();try{imagens(cwd,[img]);const r=await rodar('codex',['exec','--skip-git-repo-check','--ephemeral','--ignore-user-config','-s','workspace-write',...CODEX_FECHADO,'-c','sandbox_workspace_write.network_access=false','-i',path.join(cwd,fs.readdirSync(cwd)[0]),'-'],{entrada:PEDIDOS[pedido],cwd,limite:280000,amb:ambDe('chatgpt',id)});
 const s=path.join(cwd,'saida.png');if(!fs.existsSync(s))throw Error(/SEM FERRAMENTA/.test(r.o)?'O seu ChatGPT não tem edição de imagem por aqui.':(r.e||r.o).slice(-200));return 'data:image/png;base64,'+fs.readFileSync(s).toString('base64')}finally{some(cwd)}}
/* ---------- Instagram: publica na conta da própria pessoa, com a chave que ela gerou no painel da Meta ----------
   A chave sai do cofre deste programa a cada pedido: não passa pela página, nem por log, nem por endereço (segue no cabeçalho).
   Os endereços da Meta ficam em constantes; um teste troca por variável de ambiente. Documentação:
   developers.facebook.com/documentation/instagram-platform/content-publishing e .../content-publishing/resumable-uploads */
const IG_GRAFO=(process.env.IG_GRAFO||'https://graph.facebook.com').replace(/\/+$/,''), IG_GRAFO_IG=(process.env.IG_GRAFO_IG||'https://graph.instagram.com').replace(/\/+$/,''),
 IG_ENVIO=(process.env.IG_ENVIO||'https://rupload.facebook.com').replace(/\/+$/,''), IG_VERSAO=process.env.IG_VERSAO||'v27.0';
const IG_MAX_MB=24, IG_MAX_VIDEO=IG_MAX_MB*1024*1024, MAX_IG=34e6;   // o vídeo de 30 s fica perto de 20 MB; 24 MB viram uns 33,6 MB de texto em base64
const IG_TIPOS=['unificado','facebook','instagram'];        // de que login veio a chave
const IG_TIPOS_ENVIO=['unificado','facebook'];              // NÃO CONFIRMADO com conta real: a documentação só lista o envio direto (rupload) para o Facebook Login for Business
const IG_TIPO_CORPO='application/octet-stream';             // NÃO CONFIRMADO: a documentação mostra só o curl com --data-binary, sem dizer o Content-Type
class ErroIG extends Error{constructor(m,tipo='meta',st=502){super(m);this.tipo=tipo;this.st=st}}
// erro da Meta -> frase clara. Códigos: .../instagram-graph-api/reference/error-codes
function igErro(st,e={}){const c=+e.code||0,s=+e.error_subcode||0,m=String(e.message||''),f=(t,tipo)=>new ErroIG(t,tipo);
 if(c===190||c===102||st===401)return f('A chave do Instagram venceu ou foi cancelada. Gere outra no painel da Meta e conecte de novo.','chave');
 if(s===2207042||(c===9&&!s))return f('A conta chegou ao limite de publicações por aplicativo que a Meta aceita em 24 horas. Tente de novo amanhã.','limite');
 if([4,17,32,341,613,80002].includes(c)||st===429)return f('A Meta pediu uma pausa: foram muitos pedidos em pouco tempo. Espere alguns minutos e tente de novo.','pausa');
 if(c===10&&/not business or creator|account type/i.test(m))return f('Esta conta do Instagram é pessoal. Mude para conta profissional (Empresa ou Criador de conteúdo) no aplicativo do Instagram e conecte de novo.','conta');
 if(s===2207050||c===25)return f('A conta do Instagram está com restrição. Abra o aplicativo do Instagram, resolva o aviso que aparecer e tente de novo.','conta');
 if(s===2207051)return f('O Instagram segurou esta publicação por suspeita de spam. Espere algumas horas antes de tentar de novo.','pausa');
 if(s===2207026||c===352)return f('O Instagram recusou o formato do vídeo. Ele aceita MP4 com imagem H.264 e som AAC, de 3 segundos a 15 minutos.','formato');
 if(s===2207010||c===36004)return f('A legenda passou do limite do Instagram: 2.200 letras, 30 hashtags e 20 marcações de perfil.','legenda');
 if(s===2207027||c===9007)return f('O Instagram ainda está preparando o vídeo. Espere um minuto e tente de novo.','espera');
 if(c===10||c===3||c===200||(c>=200&&c<300)||st===403)return f('A chave não tem permissão para publicar. Gere outra com as permissões instagram_basic e instagram_content_publish.','permissao');
 if([2207001,2207003,2207006,2207008,2207020,2207032,2207053].includes(s)||e.is_transient||[1,2,-1,-2].includes(c)||st>=500)return f('O Instagram não concluiu o pedido agora. Tente publicar de novo em instantes.','temporario');
 return f('A Meta respondeu com erro: '+(String(e.error_user_msg||'')||m||'sem detalhe').slice(0,180),'meta')}
async function igGrafo(tipo,chave,metodo,caminho,dados){let url=(tipo==='instagram'?IG_GRAFO_IG:IG_GRAFO)+'/'+IG_VERSAO+caminho,r;const post=metodo==='POST';if(!post&&dados)url+='?'+new URLSearchParams(dados);
 try{r=await fetch(url,{method:metodo,headers:{authorization:'Bearer '+chave,...(post?{'content-type':'application/json'}:{})},body:post?JSON.stringify(dados||{}):undefined,redirect:'error',signal:AbortSignal.timeout(40000)})}
 catch{throw new ErroIG('Sem resposta da Meta. Confira a internet e tente de novo.','rede')}
 const j=await r.json().catch(()=>({}));if(!r.ok||j.error)throw Object.assign(igErro(r.status,j.error),{cru:{st:r.status,c:+j.error?.code||0,s:+j.error?.error_subcode||0}});return j}
const igId=x=>{if(typeof x!=='string'||!/^\d{5,25}$/.test(x))throw new ErroIG('Pedido inválido.','pedido',400);return x};
const igTipo=x=>{if(!IG_TIPOS.includes(x))throw new ErroIG('Pedido inválido.','pedido',400);return x};
// de quem é a chave: tenta os três logins da Meta, na ordem em que o envio de vídeo é documentado
async function igContas({chave}){const er=[];let valida=false;
 try{const j=await igGrafo('unificado',chave,'GET','/me/assigned_instagram_accounts',{fields:'id,username'});valida=true;const L=(j.data||[]).filter(a=>a&&a.id).map(a=>({id:String(a.id),usuario:String(a.username||'')}));if(L.length)return {tipo:'unificado',contas:L}}catch(e){er.push(e)}
 try{const j=await igGrafo('facebook',chave,'GET','/me/accounts',{fields:'name,instagram_business_account{id,username}',limit:'100'});valida=true;const L=(j.data||[]).map(p=>p&&p.instagram_business_account).filter(a=>a&&a.id).map(a=>({id:String(a.id),usuario:String(a.username||'')}));if(L.length)return {tipo:'facebook',contas:L}}catch(e){er.push(e)}
 if(!valida)try{const j=await igGrafo('instagram',chave,'GET','/me',{fields:'user_id,username'}),a=(Array.isArray(j.data)?j.data[0]:j)||{},id=a.user_id||a.id;if(id)return {tipo:'instagram',contas:[{id:String(id),usuario:String(a.username||'')}]}}catch(e){er.push(e)}
 if(valida)throw new ErroIG('A chave funciona, mas não achei conta profissional do Instagram ligada a ela. Confira se a conta é Empresa ou Criador de conteúdo e se ela foi incluída quando a chave foi gerada.','conta',409);
 if(er.length&&er.every(e=>e.tipo==='rede'))throw er[0];
 throw er.find(e=>!['chave','rede','permissao','meta'].includes(e.tipo))||new ErroIG('A Meta não reconheceu esta chave. Confira se ela foi copiada inteira e se ainda está valendo.','chave',401)}
async function igTeste({chave,tipo,conta}){igTipo(tipo);igId(conta);const a=tipo==='instagram'?await igGrafo(tipo,chave,'GET','/me',{fields:'user_id,username'}):await igGrafo(tipo,chave,'GET','/'+conta,{fields:'username'}),u=(Array.isArray(a.data)?a.data[0]:a)||{};
 let usadas=null,total=null;try{const q=(await igGrafo(tipo,chave,'GET','/'+conta+'/content_publishing_limit',{fields:'quota_usage,config'})).data?.[0];if(q&&Number.isFinite(+q.quota_usage)){usadas=+q.quota_usage;total=+q.config?.quota_total||null}}catch{}
 return {usuario:String(u.username||''),usadas,total}}
async function igCria({chave,tipo,conta,legenda,ia,capaMs}){igTipo(tipo);igId(conta);if(!IG_TIPOS_ENVIO.includes(tipo))throw new ErroIG('A Meta só aceita vídeo enviado do computador com a chave do login unificado ou do Facebook. Gere a chave pelo passo a passo de Ajustes.','tipo',400);
 if(typeof legenda!=='string'||legenda.length>2200)throw new ErroIG('A legenda passou do limite do Instagram: 2.200 letras, 30 hashtags e 20 marcações de perfil.','legenda',400);
 const j=await igGrafo(tipo,chave,'POST','/'+conta+'/media',{media_type:'REELS',upload_type:'resumable',caption:legenda,...(Number.isInteger(capaMs)&&capaMs>0&&capaMs<=9e4?{thumb_offset:capaMs}:{}),...(ia===true?{is_ai_generated:true}:{})});
 if(!j.id||!/^\d{5,25}$/.test(String(j.id)))throw new ErroIG('A Meta não abriu a publicação. Tente de novo em instantes.','temporario');return {id:String(j.id)}}
let igEnviando=false;
async function igEnvia({chave,id,video}){igId(id);if(typeof video!=='string'||!/^[A-Za-z0-9+/]+=*$/.test(video))throw new ErroIG('Pedido inválido.','pedido',400);
 if(igEnviando)throw new ErroIG('Já tem um vídeo sendo enviado. Espere terminar.','ocupado',429);igEnviando=true;
 try{let b=Buffer.from(video,'base64');video='';const original=b.length;if(!original||original>IG_MAX_VIDEO)throw new ErroIG(`O vídeo passou de ${IG_MAX_MB} MB, o limite deste envio. Baixe o arquivo e publique pelo aplicativo do Instagram.`,'tamanho',413);
  if(b.toString('latin1',4,8)!=='ftyp')throw new ErroIG('Este navegador gravou o vídeo num formato que o Instagram não aceita. Abra o sistema no Chrome ou no Safari atualizados e monte o vídeo de novo.','formato',415);
  let convertido=false;try{const c=mp4Comum(b);if(c){b=c;convertido=true}}catch{}                    // não deu para remontar: segue o arquivo como o navegador gravou
  let r;try{r=await fetch(`${IG_ENVIO}/ig-api-upload/${IG_VERSAO}/${id}`,{method:'POST',headers:{authorization:'OAuth '+chave,offset:'0',file_size:String(b.length),'content-type':IG_TIPO_CORPO},body:b,redirect:'error',signal:AbortSignal.timeout(180000)})}
  catch{throw new ErroIG('O envio do vídeo para a Meta não terminou. Confira a internet e tente de novo.','rede')}
  const j=await r.json().catch(()=>({}));if(j.error)throw igErro(r.status,j.error);
  if(!r.ok||j.success!==true){const d=j.debug_info||{},m=String(d.message||j.message||'');if(/unauthori[sz]ed|access token|oauth/i.test(m)||r.status===401||r.status===403)throw new ErroIG('A Meta não aceitou esta chave para enviar vídeo. O envio do computador só vale para chave do login unificado ou do Facebook, com permissão de publicar.','permissao');
   throw new ErroIG(d.retriable?'O envio do vídeo para a Meta falhou no meio. Tente publicar de novo.':'A Meta não recebeu o vídeo'+(m?': '+m.replace(/[{}\\"]/g,' ').replace(/\s+/g,' ').trim().slice(0,140):'.'),'envio')}
  return {ok:true,bytes:b.length,original,convertido}}finally{igEnviando=false}}
async function igEstado({chave,tipo,id}){igTipo(tipo);igId(id);const j=await igGrafo(tipo,chave,'GET','/'+id,{fields:'status_code,status'}),e=String(j.status_code||'');
 if(e==='ERROR'){const s=+(String(j.status||'').match(/22070\d\d/)||[0])[0];return {estado:e,erro:s?igErro(400,{error_subcode:s}).message:'O Instagram não conseguiu preparar o vídeo. Monte o vídeo de novo e tente outra vez.'}}
 if(e==='EXPIRED')return {estado:e,erro:'A publicação ficou aberta tempo demais e venceu. Tente publicar de novo.'};
 return {estado:['FINISHED','IN_PROGRESS','PUBLISHED'].includes(e)?e:'IN_PROGRESS'}}
async function igPublica({chave,tipo,conta,id}){igTipo(tipo);igId(conta);igId(id);const j=await igGrafo(tipo,chave,'POST','/'+conta+'/media_publish',{creation_id:id});
 if(!j.id||!/^\d{5,25}$/.test(String(j.id)))throw new ErroIG('O Instagram não confirmou a publicação. Confira no aplicativo antes de tentar de novo.','temporario');
 let link='';try{const p=String((await igGrafo(tipo,chave,'GET','/'+j.id,{fields:'permalink'})).permalink||'');if(/^https:\/\/www\.instagram\.com\/[\w\-./?=&%]+$/.test(p))link=p}catch{}
 return {midia:String(j.id),link}}
/* ---------- Comentários: "comenta e recebe" ----------
   Quem comenta a palavra-chave num post recebe a resposta no comentário e a mensagem no direct. Não há servidor nosso para receber aviso
   da Meta, então a tela consulta de tempos em tempos (rotas posts e comentarios) e decide; este programa só lê e envia o que a tela pedir.
   Documentação: developers.facebook.com/docs/instagram-platform/comment-moderation e .../instagram-platform/private-replies */
const IG_CDN=/^https:\/\/[a-z0-9.-]+\.(?:cdninstagram\.com|fbcdn\.net)\/[^\s"'<>]+$/i, IG_LINK=/^https:\/\/www\.instagram\.com\/[\w\-./?=&%]+$/;
const IG_COM='id,text,timestamp,username,from{id,username},parent_id', IG_DM_BYTES=1000, IG_PUB_MAX=2200, IG_MIDIAS=15, IG_FOLHAS=6;
const igCom=(c,midia,pai)=>({id:String(c.id),midia,texto:String(c.text||'').slice(0,2200),autor:String(c.username||c.from?.username||'').slice(0,60),autorId:String(c.from?.id||''),quando:Date.parse(c.timestamp)||0,pai:String(pai||c.parent_id||'')});
async function igPosts({chave,tipo,conta}){igTipo(tipo);igId(conta);const j=await igGrafo(tipo,chave,'GET','/'+conta+'/media',{fields:'id,media_type,media_product_type,permalink,caption,thumbnail_url,media_url,timestamp,comments_count',limit:'30'});
 return {posts:(j.data||[]).filter(m=>m&&/^\d{5,25}$/.test(String(m.id))).map(m=>{const capa=m.thumbnail_url||(m.media_type==='VIDEO'?'':m.media_url)||'';return {id:String(m.id),tipo:String(m.media_product_type||m.media_type||'').slice(0,20),link:IG_LINK.test(m.permalink||'')?m.permalink:'',legenda:String(m.caption||'').slice(0,200),capa:IG_CDN.test(capa)?capa:'',quando:Date.parse(m.timestamp)||0,comentarios:+m.comments_count||0}})}}
// comentários novos dos posts pedidos, com as respostas; para de folhear quando a folha inteira é mais antiga que "desde"
async function igComentarios({chave,tipo,conta,midias,desde}){igTipo(tipo);igId(conta);if(!Array.isArray(midias)||midias.length>IG_MIDIAS)throw new ErroIG('Pedido inválido.','pedido',400);const de=Number.isFinite(+desde)?+desde:Date.now()-7*864e5,L=[],lidos=[];
 for(const m of midias){igId(m);let dados={fields:`${IG_COM},replies{${IG_COM}}`,limit:'50'},n=0;
  for(;;){const j=await igGrafo(tipo,chave,'GET','/'+m+'/comments',dados),F=(j.data||[]).filter(c=>c&&c.id);for(const c of F){L.push(igCom(c,m));for(const r of c.replies?.data||[])if(r&&r.id)L.push(igCom(r,m,c.id))}
   const depois=j.paging?.cursors?.after;if(!depois||!j.paging?.next||++n>=IG_FOLHAS||(F.length&&F.every(c=>(Date.parse(c.timestamp)||0)<de)))break;dados={...dados,after:String(depois)}}
  lidos.push(m)}
 return {comentarios:L.filter(c=>c.quando>=de&&/^\d{5,25}$/.test(c.id)),lidos}}
// como a Meta recusou: decide se a automação tenta de novo, desiste ou avisa
function igClasse(x){const r=x&&x.cru;if(!r)return x&&x.tipo==='rede'?'incerto':'falhou';const {st,c,s}=r;
 if(c===190||st===401)return 'chave';if([4,17,32,613,80001,80002,80006].includes(c)||st===429)return 'limite';if(c===10&&[2534022,2018278].includes(s))return 'prazo';if(c===551)return 'destinatario';
 if(c===3||c===10||(c>=200&&c<=299)||st===403)return 'permissao';if((c===100&&s===33)||st===404)return 'sumiu';if(c===1||c===2||st>=500)return 'incerto';return 'recusado'}
const IG_PORQUE={chave:'A chave do Instagram venceu ou foi cancelada.',limite:'A Meta pediu uma pausa: muitas mensagens em pouco tempo.',prazo:'Passou o prazo que o Instagram dá para responder este comentário no direct.',destinatario:'Esta pessoa não pode receber mensagem agora.',
 permissao:'A chave não tem permissão para isso. Confira instagram_manage_comments e instagram_manage_messages no aplicativo da Meta.',sumiu:'O comentário não existe mais.',incerto:'Não deu para saber se saiu. Confira no Instagram.',recusado:'A Meta recusou o pedido.',falhou:'Não deu para enviar.'};
// A resposta no direct sai pela Página ligada à conta quando a chave enxerga a Página; senão, pela própria conta. O acesso da Página fica só na memória, por dez minutos.
const igPag=new Map();
async function igPagina(chave,conta){const k=crypto.createHash('sha256').update(chave+'|'+conta).digest('hex'),m=igPag.get(k);if(m&&m.ate>Date.now())return m.v;let v=null;
 try{const j=await igGrafo('facebook',chave,'GET','/me/accounts',{fields:'id,access_token,instagram_business_account{id}',limit:'100'});const p=(j.data||[]).find(p=>p&&String(p.instagram_business_account?.id||'')===conta&&p.access_token);if(p)v={id:String(p.id),token:String(p.access_token)}}catch{}
 igPag.set(k,{v,ate:Date.now()+6e5});return v}
async function igDireto(tipo,chave,conta,corpo){if(tipo!=='instagram'){const p=await igPagina(chave,conta);if(p)try{return await igGrafo('facebook',p.token,'POST','/'+p.id+'/messages',corpo)}catch(x){if(!['permissao','sumiu','chave','recusado'].includes(igClasse(x)))throw x}}
 return igGrafo(tipo,chave,'POST','/'+conta+'/messages',corpo)}
// uma resposta por comentário: primeiro o direct; a resposta pública só sai se o direct saiu
async function igResponde({chave,tipo,conta,comentario,dm,publico}){igTipo(tipo);igId(conta);igId(comentario);
 if(typeof dm!=='string'||!dm.trim()||Buffer.byteLength(dm,'utf8')>IG_DM_BYTES||(publico!==undefined&&publico!==''&&(typeof publico!=='string'||publico.length>IG_PUB_MAX)))throw new ErroIG('Pedido inválido.','pedido',400);
 const R={dm:null,publico:null},falha=x=>{const c=igClasse(x);return {ok:false,classe:c,erro:IG_PORQUE[c]||IG_PORQUE.falhou}};
 try{const j=await igDireto(tipo,chave,conta,{recipient:{comment_id:comentario},message:{text:dm}});R.dm={ok:true,id:String(j.message_id||j.id||'').slice(0,200)}}catch(x){R.dm=falha(x);return R}
 if(publico)try{const j=await igGrafo(tipo,chave,'POST','/'+comentario+'/replies',{message:publico});R.publico={ok:true,id:String(j.id||'')}}catch(x){R.publico=falha(x)}
 return R}
const IG_ROTAS={conta:igContas,teste:igTeste,cria:igCria,envia:igEnvia,estado:igEstado,publica:igPublica,posts:igPosts,comentarios:igComentarios,responde:igResponde};
async function instagram(q,j){const nome=q.url.slice('/instagram/'.length),rota=Object.hasOwn(IG_ROTAS,nome)&&IG_ROTAS[nome];if(!rota)return j(404,{erro:'Não existe.'});
 const lim=nome==='envia'?MAX_IG:1e5;q.setEncoding('utf8');let b='';for await(const d of q){b+=d;if(b.length>lim)return j(413,{erro:nome==='envia'?`O vídeo passou de ${IG_MAX_MB} MB, o limite deste envio. Baixe o arquivo e publique pelo aplicativo do Instagram.`:'Pedido grande demais.',tipo:'tamanho'})}
 try{b=JSON.parse(b)}catch{return j(400,{erro:'Pedido inválido.'})}
 if(!b||typeof b!=='object')return j(400,{erro:'Pedido inválido.'});const V=noCofre(b),nova=b.chave!==undefined;if(!nova){if(!V)return j(409,SEM_COFRE);if(!V.m['ig.chave'])return j(409,{erro:'O Instagram não está conectado.',tipo:'conexao'});b.chave=V.m['ig.chave']}   // a tela só manda chave quando a pessoa acabou de colar
 const ch=b.chave;if(typeof ch!=='string'||!/^[\x21-\x7e]{20,1000}$/.test(ch))return j(400,{erro:'Cole a chave inteira, sem espaços nem quebras de linha.',tipo:'chave'});
 try{const r=await rota(b);if(nova&&nome==='conta'&&V)V.pend={'ig.chave':ch};j(200,r)}catch(x){const e=x instanceof ErroIG?x:new ErroIG('O programa do sistema não conseguiu concluir o pedido ao Instagram.','interno',500);j(e.st,{erro:e.message.split(ch).join('[chave]'),tipo:e.tipo})}}
/* ---------- Anúncios: os números do Meta Ads e do Google Ads, na conta da própria imobiliária ----------
   Só leitura. As chaves saem do cofre deste programa a cada pedido e não passam pela página nem por log. Não existe chave nossa embutida:
   cada imobiliária usa o próprio acesso, como a Meta e o Google pedem para ferramenta que a pessoa baixa e liga na própria conta.
   Meta: developers.facebook.com/docs/marketing-api/insights. Google: developers.google.com/google-ads/api/docs/start */
class ErroAds extends Error{constructor(m,tipo='erro',st=502){super(m);this.tipo=tipo;this.st=st}}
const AD_DATA=/^\d{4}-\d\d-\d\d$/, adDatas=({de,ate})=>{if(!AD_DATA.test(de)||!AD_DATA.test(ate)||de>ate||(Date.parse(ate)-Date.parse(de))/864e5>92)throw new ErroAds('Período inválido.','pedido',400);return {de,ate}};
const num=x=>{const n=+x;return Number.isFinite(n)?n:0};
// --- Meta Ads ---
const MT_GRAFO=(process.env.MT_GRAFO||IG_GRAFO).replace(/\/+$/,'');
function mtErro(st,e={}){const c=+e.code||0,sub=+e.error_subcode||0,m=String(e.error_user_msg||e.message||''),campo=(e.error_data?.blame_field_specs||[]).flat().join(', '),E=(t,tipo)=>Object.assign(new ErroAds(t,tipo),{sub});
 if(c===190||st===401)return E('A chave do Meta Ads venceu ou foi cancelada. Gere outra e conecte de novo.','chave');
 if(sub===1487632)return E('A Meta só deixa mudar o valor de um conjunto de anúncios 4 vezes por hora. Tente de novo daqui a uma hora.','pausa');
 if([4,17,32,613,80000,80004].includes(c)||st===429)return E('A Meta pediu uma pausa: foram muitas chamadas em pouco tempo. Espere cinco minutos e tente de novo.','pausa');
 if(sub===1885183)return E('A Meta só aceita anúncio criado por aplicativo publicado. No painel da Meta, passe o seu aplicativo do modo de desenvolvimento para o modo ao vivo e tente de novo.','app');
 if(sub===3858634||sub===3858636)return E('A Meta está pedindo, para esta conta, a declaração de quem é o beneficiário e de quem paga o anúncio no Brasil. Faça essa verificação no Gerenciador de Anúncios e crie a campanha por lá.','declaracao');
 if(sub===1815946)return E('A Meta não aceitou o raio para esta cidade. Tente um raio maior ou outra cidade.','raio');
 if(c===3||c===10||c===200||(c>=200&&c<300)||c===273||c===294||st===403)return E('A chave não tem permissão para isso nesta conta de anúncios. Para ler, ela precisa de ads_read; para criar campanha, de ads_management, pages_show_list e pages_read_engagement.','permissao');
 if(c===100&&!e.error_user_msg&&!campo)return E('A Meta não aceitou o pedido: '+(m||'sem detalhe').slice(0,200),'conta');
 return E('A Meta recusou: '+(m||'sem detalhe').slice(0,260)+(campo?' (campo '+campo.slice(0,80)+')':''),'meta')}
// corpo: objeto vira JSON; URLSearchParams vira formulário (a imagem do anúncio vai assim)
async function mtGrafo(chave,caminho,dados,{metodo='GET',corpo,unica=false,limite=40000}={}){let r;const form=corpo instanceof URLSearchParams;
 try{r=await fetch(MT_GRAFO+'/'+IG_VERSAO+caminho+(dados?'?'+new URLSearchParams(dados):''),{method:metodo,headers:{authorization:'Bearer '+chave,...(corpo&&!form?{'content-type':'application/json'}:{}),...(unica?{'x-client-idempotent-key':crypto.randomUUID()}:{})},body:corpo?(form?corpo:JSON.stringify(corpo)):undefined,redirect:'error',signal:AbortSignal.timeout(limite)})}
 catch{throw new ErroAds('Sem resposta da Meta. Confira a internet e tente de novo.','rede')}
 const j=await r.json().catch(()=>({}));if(!r.ok||j.error)throw mtErro(r.status,j.error);return j}
const mtConta=x=>{const m=/^(?:act_)?(\d{5,20})$/.exec(String(x||'').trim());if(!m)throw new ErroAds('Confira o número da conta de anúncios: são só algarismos.','conta',400);return 'act_'+m[1]};
const mtCapa=u=>IG_CDN.test(u||'')?u:'';
// o que conta como resultado para uma imobiliária: conversa iniciada e cadastro (lead)
function mtAcoes(L){const v=t=>num((Array.isArray(L)?L:[]).find(a=>a&&a.action_type===t)?.value);
 return {conversas:v('onsite_conversion.messaging_conversation_started_7d'),leads:v('lead')||v('onsite_conversion.lead_grouped')+v('offsite_conversion.fb_pixel_lead')}}
const mtLinha=x=>({gasto:num(x.spend),impressoes:num(x.impressions),alcance:num(x.reach),cliques:num(x.inline_link_clicks)||num(x.clicks),...mtAcoes(x.actions)});
async function mtContas({chave}){const j=await mtGrafo(chave,'/me/adaccounts',{fields:'account_id,name,currency,timezone_name,account_status',limit:'100'});
 return {contas:(j.data||[]).filter(c=>c&&/^\d{5,20}$/.test(String(c.account_id))).map(c=>({id:String(c.account_id),nome:String(c.name||'').slice(0,80),moeda:String(c.currency||'').slice(0,3),fuso:String(c.timezone_name||'').slice(0,40),ativa:+c.account_status===1}))}}
async function mtNumeros(b){const {chave}=b,conta=mtConta(b.conta),{de,ate}=adDatas(b),tr=JSON.stringify({since:de,until:ate}),ins=(extra)=>mtGrafo(chave,'/'+conta+'/insights',{time_range:tr,limit:'500',use_unified_attribution_setting:'true',...extra});
 const info=await mtGrafo(chave,'/'+conta,{fields:'name,currency,timezone_name'});
 const [dia,camp,lista,ads,criativos]=await Promise.all([
  ins({level:'account',time_increment:'1',fields:'spend,impressions,reach,clicks,inline_link_clicks,actions'}),
  ins({level:'campaign',fields:'campaign_id,campaign_name,spend,impressions,reach,clicks,inline_link_clicks,actions'}),
  mtGrafo(chave,'/'+conta+'/campaigns',{fields:'id,name,objective,status,effective_status,daily_budget,lifetime_budget',limit:'200'}),
  ins({level:'ad',fields:'ad_id,ad_name,campaign_name,spend,impressions,clicks,inline_link_clicks,actions',sort:'spend_descending',limit:'50'}),
  mtGrafo(chave,'/'+conta+'/ads',{fields:'id,effective_status,creative{thumbnail_url}',limit:'200',thumbnail_width:'120',thumbnail_height:'120'}).catch(()=>({data:[]}))]);
 const est=new Map((lista.data||[]).map(c=>[String(c.id),c])),cr=new Map((criativos.data||[]).map(a=>[String(a.id),a]));
 return {plataforma:'meta',conta:{id:conta.slice(4),nome:String(info.name||'').slice(0,80),moeda:String(info.currency||'BRL').slice(0,3),fuso:String(info.timezone_name||'').slice(0,40)},de,ate,
  dias:(dia.data||[]).filter(d=>AD_DATA.test(d.date_start||'')).map(d=>({dia:d.date_start,...mtLinha(d)})),
  campanhas:(camp.data||[]).map(c=>{const e=est.get(String(c.campaign_id))||{};return {id:String(c.campaign_id||''),nome:String(c.campaign_name||'').slice(0,120),estado:String(e.effective_status||'').slice(0,30),objetivo:String(e.objective||'').slice(0,40),orcamento:num(e.daily_budget)/100,...mtLinha(c)}}),
  anuncios:(ads.data||[]).map(a=>{const e=cr.get(String(a.ad_id))||{};return {id:String(a.ad_id||''),nome:String(a.ad_name||'').slice(0,120),campanha:String(a.campaign_name||'').slice(0,120),estado:String(e.effective_status||'').slice(0,30),capa:mtCapa(e.creative?.thumbnail_url),...mtLinha(a)}})}}
/* Criar campanha na Meta, a partir de uma peça do estúdio. A campanha nasce PAUSADA, com o conjunto e o anúncio prontos dentro dela:
   nada gasta até a pessoa ativar, e ativar é uma chamada só. Se um passo falha, o que foi criado é apagado.
   Passos: developers.facebook.com/docs/marketing-api/get-started/basic-ad-creation */
const MT_ID=/^\d{5,25}$/, mtImg=u=>{const m=typeof u==='string'&&/^data:image\/(?:png|jpeg);base64,([A-Za-z0-9+/=]+)$/.exec(u);if(!m||m[1].length>11e6)throw new ErroAds('A imagem do anúncio não veio ou é grande demais.','pedido',400);return m[1]};
const mtLink=u=>{let x;try{x=new URL(String(u))}catch{}if(!x||x.protocol!=='https:'||String(u).length>1000)throw new ErroAds('O link de destino precisa começar com https://.','pedido',400);return x.toString()};
const mtTxt=(v,max,nome)=>{if(typeof v!=='string'||!v.trim()||v.length>max)throw new ErroAds(`Confira ${nome}: está vazio ou longo demais.`,'pedido',400);return v.trim()};
async function mtApoio(b){const {chave}=b,conta=mtConta(b.conta),de=cam=>mtGrafo(chave,cam,{fields:'id,name',limit:'100'}).then(j=>(j.data||[]).filter(x=>x&&MT_ID.test(String(x.id))).map(x=>({id:String(x.id),nome:String(x.name||'').slice(0,80)})));
 let paginas=[];try{paginas=await de('/'+conta+'/promote_pages')}catch(x){if(x.tipo==='chave'||x.tipo==='pausa'||x.tipo==='rede')throw x}if(!paginas.length)paginas=await de('/me/accounts');
 const insta=await mtGrafo(chave,'/'+conta+'/instagram_accounts',{fields:'id,username',limit:'50'}).then(j=>(j.data||[]).filter(x=>x&&MT_ID.test(String(x.id))).map(x=>({id:String(x.id),usuario:String(x.username||'').slice(0,60)})),()=>[]);
 const info=await mtGrafo(chave,'/'+conta,{fields:'currency'}),moeda=String(info.currency||'BRL').slice(0,3),mb=await mtGrafo(chave,'/'+conta+'/minimum_budgets',{limit:'300'}).then(j=>(j.data||[]).find(x=>x&&x.currency===moeda),()=>null);
 return {paginas,instagram:insta,moeda,minimo:mb?Math.ceil(Math.max(num(mb.min_daily_budget_imp),num(mb.min_daily_budget_high_freq)))/100:0}}
async function mtCidades({chave,q}){const t=mtTxt(q,80,'o nome da cidade'),j=await mtGrafo(chave,'/search',{type:'adgeolocation',location_types:'["city"]',q:t,country_code:'BR',limit:'8'});
 return {cidades:(j.data||[]).filter(c=>c&&c.type==='city'&&MT_ID.test(String(c.key))).map(c=>({key:String(c.key),nome:String(c.name||'').slice(0,80),uf:String(c.region||'').slice(0,60)}))}}
// envia o vídeo do imóvel e espera a Meta processar
async function mtVideo(chave,conta,b64){if(typeof b64!=='string'||!/^[A-Za-z0-9+/]+=*$/.test(b64))throw new ErroAds('O vídeo do anúncio não veio.','pedido',400);let B=Buffer.from(b64,'base64');if(!B.length||B.length>IG_MAX_VIDEO)throw new ErroAds(`O vídeo passou de ${IG_MAX_MB} MB.`,'pedido',413);
 if(B.toString('latin1',4,8)!=='ftyp')throw new ErroAds('O vídeo foi gravado num formato que a Meta não aceita. Monte o vídeo de novo.','pedido',415);try{const c=mp4Comum(B);if(c)B=c}catch{}
 const ini=await mtGrafo(chave,'/'+conta+'/video_ads',null,{metodo:'POST',corpo:{upload_phase:'start'}}),id=String(ini.video_id||'');if(!MT_ID.test(id))throw new ErroAds('A Meta não abriu o envio do vídeo.','meta');let r;
 try{r=await fetch(`${IG_ENVIO}/video-ads-upload/${IG_VERSAO}/${id}`,{method:'POST',headers:{authorization:'OAuth '+chave,offset:'0',file_size:String(B.length),'content-type':'application/octet-stream'},body:B,redirect:'error',signal:AbortSignal.timeout(180000)})}catch{throw new ErroAds('O envio do vídeo para a Meta não terminou. Confira a internet e tente de novo.','rede')}
 const j=await r.json().catch(()=>({}));if(!r.ok||j.error)throw j.error?mtErro(r.status,j.error):new ErroAds('A Meta não recebeu o vídeo.','meta');
 await mtGrafo(chave,'/'+conta+'/video_ads',null,{metodo:'POST',corpo:{upload_phase:'finish',video_id:id}});
 for(const seg of MT_ESPERAS){await new Promise(ok=>setTimeout(ok,seg*1000));const e=(await mtGrafo(chave,'/'+id,{fields:'status'})).status?.video_status;if(e==='ready')return id;if(e==='error'||e==='expired')throw new ErroAds('A Meta não conseguiu preparar o vídeo. Ela pede vídeo MP4 com imagem H.264; use a imagem do post se o vídeo não passar.','video')}
 throw new ErroAds('A Meta ainda está preparando o vídeo. Espere alguns minutos e crie a campanha de novo.','video')}
const MT_ESPERAS=(process.env.MT_ESPERAS||'3,5,8,12,20,30,40,60').split(',').map(Number), MT_BOTAO=['LEARN_MORE','CONTACT_US','GET_QUOTE','BOOK_NOW'];
// o tipo da campanha: o objetivo que a Meta cobra e o que o conjunto procura. "link" e "whatsapp" já existiam; "cadastros" usa um formulário da Página; "alcance" mostra para mais gente.
const MT_TIPO={link:{objetivo:'OUTCOME_TRAFFIC',meta:'LINK_CLICKS'},whatsapp:{objetivo:'OUTCOME_TRAFFIC',meta:'LINK_CLICKS'},cadastros:{objetivo:'OUTCOME_LEADS',meta:'LEAD_GENERATION'},alcance:{objetivo:'OUTCOME_AWARENESS',meta:'REACH'}};
let mtCriando=false;
async function mtCria(b){const {chave}=b,conta=mtConta(b.conta);if(mtCriando)throw new ErroAds('Já tem uma campanha sendo criada. Espere terminar.','ocupado',429);
 const nome=mtTxt(b.nome,120,'o nome da campanha'),texto=mtTxt(b.texto,2000,'o texto do anúncio'),titulo=mtTxt(b.titulo,100,'o título'),tipo=Object.hasOwn(MT_TIPO,b.destino)?b.destino:'link',T=MT_TIPO[tipo],zap=tipo==='whatsapp',lead=tipo==='cadastros',link=zap?'https://api.whatsapp.com/send':lead?'http://fb.me/':mtLink(b.link),botao=MT_BOTAO.includes(b.botao)?b.botao:'LEARN_MORE';
 const cidades=(Array.isArray(b.cidades)?b.cidades:[b.cidade]).filter(Boolean).map(c=>({key:String(c?.key||''),nome:String(c?.nome||'Cidade').slice(0,60)}));
 if(!MT_ID.test(String(b.pagina))||(b.instagram&&!MT_ID.test(String(b.instagram)))||!cidades.length||cidades.length>5||cidades.some(c=>!MT_ID.test(c.key))||new Set(cidades.map(c=>c.key)).size<cidades.length)throw new ErroAds('Escolha a Página e a cidade de novo. São até 5 cidades, sem repetir.','pedido',400);
 if(lead&&!MT_ID.test(String(b.formulario)))throw new ErroAds('Escolha o formulário de cadastro da Página.','pedido',400);
 const inter=(Array.isArray(b.interesses)?b.interesses:[]).map(x=>({id:String(x?.id||''),name:String(x?.nome||'').slice(0,80)}));if(inter.length>8||inter.some(x=>!MT_ID.test(x.id)))throw new ErroAds('Escolha os interesses de novo. São até 8.','pedido',400);
 const onde=['instagram','facebook'].includes(b.onde)?b.onde:'';
 const diario=Math.round(num(b.diario)*100),raio=Math.round(num(b.raio)),i0=Math.round(num(b.idadeMin)),i1=Math.round(num(b.idadeMax)),hoje=new Date().toISOString().slice(0,10);
 if(!(diario>=100&&diario<=500000))throw new ErroAds('O orçamento por dia precisa ficar entre R$ 1 e R$ 5.000.','pedido',400);if(!(raio>=17&&raio<=80))throw new ErroAds('O raio precisa ficar entre 17 e 80 km.','pedido',400);
 if(!(i0>=18&&i1<=65&&i0<=i1))throw new ErroAds('A idade precisa ficar entre 18 e 65 anos.','pedido',400);if(!AD_DATA.test(b.fim||'')||b.fim<=hoje||(Date.parse(b.fim)-Date.parse(hoje))/864e5>92)throw new ErroAds('A data de fim precisa ser depois de hoje e em até três meses.','pedido',400);
 const img=mtImg(b.imagem),P=(cam,corpo)=>mtGrafo(chave,cam,null,{metodo:'POST',corpo,unica:true}),cta=zap?{type:'WHATSAPP_MESSAGE',value:{app_destination:'WHATSAPP'}}:lead?{type:'SIGN_UP',value:{lead_gen_form_id:String(b.formulario)}}:{type:botao,value:{link}};let campanha='',passo='a campanha';mtCriando=true;
 try{campanha=String((await P('/'+conta+'/campaigns',{name:nome,objective:T.objetivo,status:'PAUSED',special_ad_categories:[],is_adset_budget_sharing_enabled:false,buying_type:'AUCTION'})).id||'');if(!MT_ID.test(campanha))throw new ErroAds('A Meta não devolveu a campanha.','meta');
  passo='o público e o orçamento';const conjunto=String((await P('/'+conta+'/adsets',{name:`${cidades.length>1?cidades[0].nome+' e mais '+(cidades.length-1):cidades[0].nome+' '+raio+' km'} | ${i0}-${i1}`,campaign_id:campanha,status:'ACTIVE',optimization_goal:T.meta,billing_event:'IMPRESSIONS',bid_strategy:'LOWEST_COST_WITHOUT_CAP',daily_budget:diario,start_time:Math.floor(Date.now()/1000)+60,end_time:Math.floor(Date.parse(b.fim+'T23:59:00-03:00')/1000),
    ...(zap?{destination_type:'WHATSAPP',promoted_object:{page_id:String(b.pagina)}}:lead?{destination_type:'ON_AD',promoted_object:{page_id:String(b.pagina)}}:tipo==='alcance'?{promoted_object:{page_id:String(b.pagina)}}:{}),
    targeting:{geo_locations:{cities:cidades.length===1?[{key:cidades[0].key,radius:raio,distance_unit:'kilometer'}]:cidades.map(c=>({key:c.key}))},age_min:i0,age_max:i1,...(inter.length?{flexible_spec:[{interests:inter}]}:{}),...(onde?{publisher_platforms:[onde]}:{}),targeting_automation:{advantage_audience:0}}})).id||'');
  passo='a imagem';const im=await mtGrafo(chave,'/'+conta+'/adimages',null,{metodo:'POST',corpo:new URLSearchParams({bytes:img}),limite:120000}),hash=String(Object.values(im.images||{})[0]?.hash||'');if(!/^[a-f0-9]{16,64}$/i.test(hash))throw new ErroAds('A Meta não devolveu a imagem do anúncio.','meta');
  let dados;if(b.video){passo='o vídeo';const vid=await mtVideo(chave,conta,b.video);dados={video_data:{video_id:vid,image_hash:hash,message:texto,title:titulo,call_to_action:lead?{type:'SIGN_UP',value:{link,lead_gen_form_id:String(b.formulario)}}:cta}}}else dados={link_data:{link,message:texto,name:titulo,image_hash:hash,call_to_action:cta}};
  passo='o anúncio';const criativo=String((await P('/'+conta+'/adcreatives',{name:nome.slice(0,100)+' | criativo',object_story_spec:{page_id:String(b.pagina),...(b.instagram?{instagram_user_id:String(b.instagram)}:{}),...dados}})).id||'');
  const anuncio=String((await P('/'+conta+'/ads',{name:nome.slice(0,100)+' | anúncio',adset_id:conjunto,creative:{creative_id:criativo},status:'ACTIVE'})).id||'');
  return {campanha,conjunto,anuncio,estado:'PAUSED'}}
 catch(x){if(campanha)await mtGrafo(chave,'/'+campanha,null,{metodo:'DELETE'}).catch(()=>{});const e=x instanceof ErroAds?x:new ErroAds('Não deu para concluir.','interno',500);throw Object.assign(new ErroAds(`A campanha não foi criada. Parou ao montar ${passo}. ${e.message}`,e.tipo,e.st===400?400:502),{sub:e.sub})}
 finally{mtCriando=false}}
// ativar ou pausar uma campanha: ativar é o que faz a conta começar a gastar
async function mtEstado({chave,campanha,estado}){if(!MT_ID.test(String(campanha))||!['ACTIVE','PAUSED'].includes(estado))throw new ErroAds('Pedido inválido.','pedido',400);await mtGrafo(chave,'/'+campanha,null,{metodo:'POST',corpo:{status:estado}});return {campanha:String(campanha),estado}}
/* Além do básico na Meta: interesses para o público, formulários de cadastro da Página, e ler e editar uma campanha que já existe.
   Editar valor por dia ou data de fim de campanha ATIVA aumenta o gasto de verdade: o programa só faz com o "ciente" de quem pediu. */
async function mtInteresses({chave,q}){const t=mtTxt(q,60,'o interesse'),j=await mtGrafo(chave,'/search',{type:'adinterest',q:t,limit:'8',locale:'pt_BR'});
 return {interesses:(j.data||[]).filter(x=>x&&MT_ID.test(String(x.id))).slice(0,8).map(x=>({id:String(x.id),nome:String(x.name||'').slice(0,80),assunto:(Array.isArray(x.path)?x.path.slice(0,-1).join(' › '):String(x.topic||'')).slice(0,80)}))}}
async function mtFormularios({chave,pagina}){if(!MT_ID.test(String(pagina)))throw new ErroAds('Escolha a Página de novo.','pedido',400);
 const tk=String((await mtGrafo(chave,'/'+pagina,{fields:'access_token'})).access_token||'');if(!tk)throw new ErroAds('A chave não consegue agir por esta Página. Para campanha de cadastro, ela precisa também da permissão pages_manage_ads, e você precisa poder anunciar pela Página.','permissao');
 const termos=await mtGrafo(tk,'/'+pagina,{fields:'leadgen_tos_accepted'}).then(j=>j.leadgen_tos_accepted,()=>undefined);   // a Meta só veicula cadastro depois que a Página aceita os termos dela
 const le=campos=>mtGrafo(tk,'/'+pagina+'/leadgen_forms',{fields:campos,limit:'50'});let j;try{j=await le('id,name,status')}catch(x){if(['chave','pausa','rede','permissao'].includes(x.tipo))throw x;j=await le('id,name')}
 return {termos:termos===false?false:true,formularios:(j.data||[]).filter(f=>f&&MT_ID.test(String(f.id))&&(!f.status||f.status==='ACTIVE')).map(f=>({id:String(f.id),nome:String(f.name||'Formulário '+f.id).slice(0,100)}))}}
const mtDia=t=>{const d=new Date(typeof t==='number'?t*1000:String(t||'').replace(/([+-]\d\d)(\d\d)$/,'$1:$2'));return Number.isNaN(d.getTime())?'':new Date(d.getTime()-3*3600e3).toISOString().slice(0,10)};   // no fuso de Brasília, o mesmo da criação
const MT_ATIVA=['ACTIVE','IN_PROCESS','WITH_ISSUES','PENDING_REVIEW'];
async function mtLe(chave,campanha){if(!MT_ID.test(String(campanha)))throw new ErroAds('Campanha inválida.','pedido',400);
 const [c,cs,as]=await Promise.all([mtGrafo(chave,'/'+campanha,{fields:'id,name,status,effective_status,objective,account_id'}),
  mtGrafo(chave,'/'+campanha+'/adsets',{fields:'id,name,status,daily_budget,end_time,optimization_goal,targeting',limit:'10'}),
  mtGrafo(chave,'/'+campanha+'/ads',{fields:'id,name,status,effective_status,ad_review_feedback,creative{id,body,title,thumbnail_url,object_story_spec}',limit:'10',thumbnail_width:'120',thumbnail_height:'120'})]);
 const s=(cs.data||[])[0],tg=s?.targeting||{},geo=tg.geo_locations||{};
 return {cru:{conta:String(c.account_id||''),conjunto:s||null,anuncios:as.data||[]},
  campanha:{id:String(c.id||campanha),nome:String(c.name||'').slice(0,120),estado:String(c.effective_status||c.status||'').slice(0,30),objetivo:String(c.objective||'').slice(0,40)},conjuntos:(cs.data||[]).length,
  conjunto:s?{id:String(s.id),diario:num(s.daily_budget)/100,fim:mtDia(s.end_time),idadeMin:num(tg.age_min)||18,idadeMax:num(tg.age_max)||65,cidades:(geo.cities||[]).map(x=>({nome:[x.name,x.region].filter(Boolean).join(', ').slice(0,90)||'Cidade '+x.key,raio:num(x.radius)})),
   outros:[...(geo.countries||[]),...(geo.regions||[]).map(x=>x.name)].filter(Boolean).map(x=>String(x).slice(0,60)),interesses:(tg.flexible_spec||[]).flatMap(f=>f.interests||[]).map(x=>String(x.name||'').slice(0,80)).filter(Boolean),onde:(tg.publisher_platforms||[]).map(x=>String(x).slice(0,20))}:null,
  anuncios:(as.data||[]).map(a=>{const k=a.creative||{},o=k.object_story_spec||{},d=o.link_data||o.video_data;return {id:String(a.id),nome:String(a.name||'').slice(0,120),estado:String(a.effective_status||a.status||'').slice(0,30),
   motivos:Object.entries(a.ad_review_feedback?.global||{}).map(([p,m])=>String(m||p).slice(0,300)),capa:mtCapa(k.thumbnail_url),texto:String(d?.message??k.body??'').slice(0,2000),titulo:String(o.link_data?.name??o.video_data?.title??k.title??'').slice(0,100),troca:!!d}})}}
async function mtCampanha({chave,conta,campanha}){const r=await mtLe(chave,campanha);if(r.cru.conta!==mtConta(conta).slice(4))throw new ErroAds('Esta campanha não é da conta de anúncios conectada.','pedido',400);delete r.cru;return r}
let mtEditando=false;
async function mtEdita(b){const {chave}=b,conta=mtConta(b.conta);if(mtEditando)throw new ErroAds('Já tem uma mudança sendo gravada. Espere terminar.','ocupado',429);
 const a=await mtLe(chave,b.campanha),s=a.conjunto,tem=k=>b[k]!==undefined&&b[k]!==null&&b[k]!=='';if(a.cru.conta!==conta.slice(4))throw new ErroAds('Esta campanha não é da conta de anúncios conectada.','pedido',400);
 const P=(cam,corpo)=>mtGrafo(chave,cam,null,{metodo:'POST',corpo}),hoje=new Date().toISOString().slice(0,10),feito=[];let conj=null;
 if(['diario','fim','idadeMin','idadeMax','raio'].some(tem)){if(a.conjuntos!==1||!s)throw new ErroAds('Esta campanha tem mais de um conjunto de anúncios. Mude o valor e o público dela no Gerenciador de Anúncios.','varios',409);conj={};
  if(tem('diario')){const d=Math.round(num(b.diario)*100);if(!(d>=100&&d<=500000))throw new ErroAds('O orçamento por dia precisa ficar entre R$ 1 e R$ 5.000.','pedido',400);if(d!==Math.round(s.diario*100))conj.daily_budget=d}
  if(tem('fim')){if(!AD_DATA.test(b.fim)||b.fim<=hoje||(Date.parse(b.fim)-Date.parse(hoje))/864e5>92)throw new ErroAds('A data de fim precisa ser depois de hoje e em até três meses.','pedido',400);if(b.fim!==s.fim)conj.end_time=Math.floor(Date.parse(b.fim+'T23:59:00-03:00')/1000)}
  if(['idadeMin','idadeMax','raio'].some(tem)){const i0=Math.round(num(tem('idadeMin')?b.idadeMin:s.idadeMin)),i1=Math.round(num(tem('idadeMax')?b.idadeMax:s.idadeMax)),tg=structuredClone(a.cru.conjunto.targeting||{});
   if(!(i0>=18&&i1<=65&&i0<=i1))throw new ErroAds('A idade precisa ficar entre 18 e 65 anos.','pedido',400);let mudou=i0!==s.idadeMin||i1!==s.idadeMax;tg.age_min=i0;tg.age_max=i1;
   if(tem('raio')){const r=Math.round(num(b.raio));if(!(r>=17&&r<=80))throw new ErroAds('O raio precisa ficar entre 17 e 80 km.','pedido',400);const cs=tg.geo_locations?.cities||[];if(cs.length!==1)throw new ErroAds('O raio só vale para campanha com uma cidade. Mude o lugar desta no Gerenciador de Anúncios.','pedido',400);
    if(cs.some(c=>num(c.radius)!==r)){mudou=true;tg.geo_locations.cities=cs.map(c=>({key:String(c.key),radius:r,distance_unit:'kilometer'}))}}
   if(mudou)conj.targeting=tg}
  if(!Object.keys(conj).length)conj=null}
 const sobe=conj&&((conj.daily_budget||0)>Math.round(s.diario*100)||(conj.end_time&&b.fim>s.fim));
 if(sobe&&MT_ATIVA.includes(a.campanha.estado)&&b.ciente!==true)throw new ErroAds('Esta campanha está ativa: aumentar o valor por dia ou esticar a data de fim aumenta o gasto. Confirme para gravar.','confirma',409);
 let nome=null,cria=null;if(tem('nome')){const n=mtTxt(b.nome,120,'o nome da campanha');if(n!==a.campanha.nome)nome=n}
 if(tem('texto')||tem('titulo')){const ad=a.cru.anuncios[0],o=ad?.creative?.object_story_spec,v=a.anuncios[0];if(a.cru.anuncios.length!==1||!o||!(o.link_data||o.video_data))throw new ErroAds('O texto deste anúncio não pode ser trocado por aqui: a campanha tem mais de um anúncio, ou o anúncio foi criado de outro jeito. Troque no Gerenciador de Anúncios.','varios',409);
  const texto=tem('texto')?mtTxt(b.texto,2000,'o texto do anúncio'):v.texto,titulo=tem('titulo')?mtTxt(b.titulo,100,'o título'):v.titulo;
  if(texto!==v.texto||titulo!==v.titulo){const n=structuredClone(o);if(n.link_data)Object.assign(n.link_data,{message:texto,name:titulo});else Object.assign(n.video_data,{message:texto,title:titulo});cria={anuncio:String(ad.id),spec:n}}}
 mtEditando=true;
 try{if(nome){await P('/'+a.campanha.id,{name:nome});feito.push('nome')}if(conj){await P('/'+s.id,conj);feito.push('valor e público')}
  if(cria){const k=String((await mtGrafo(chave,'/'+conta+'/adcreatives',null,{metodo:'POST',corpo:{name:(nome||a.campanha.nome).slice(0,100)+' | criativo',object_story_spec:cria.spec},unica:true})).id||'');if(!MT_ID.test(k))throw new ErroAds('A Meta não devolveu o novo texto do anúncio.','meta');await P('/'+cria.anuncio,{creative:{creative_id:k}});feito.push('texto')}}
 catch(x){const e=x instanceof ErroAds?x:new ErroAds('Não deu para concluir.','interno',500);throw Object.assign(new ErroAds(`${feito.length?'Foi gravado: '+feito.join(', ')+'. O resto não. ':'Nada foi gravado. '}${e.message}`,e.tipo,e.st===400?400:502),{sub:e.sub})}finally{mtEditando=false}
 const r=await mtLe(chave,b.campanha);delete r.cru;return {...r,feito}}
// --- Google Ads ---
const GG_AUTH=(process.env.GG_AUTH||'https://accounts.google.com/o/oauth2/v2/auth'), GG_TOKEN=(process.env.GG_TOKEN||'https://oauth2.googleapis.com/token'), GG_ADS=(process.env.GG_ADS||'https://googleads.googleapis.com').replace(/\/+$/,''), GG_VERSAO=process.env.GG_VERSAO||'v26', GG_ESCOPO='https://www.googleapis.com/auth/adwords';
const GG_ID=/^[0-9]{6,20}-[a-z0-9]{8,60}\.apps\.googleusercontent\.com$/, GG_TXT=/^[\x21-\x7e]{10,600}$/, ggVolta=()=>`http://127.0.0.1:${PORTA}/anuncios/google/volta`;
const ggCliente=b=>{if(typeof b.id!=='string'||!GG_ID.test(b.id)||typeof b.segredo!=='string'||!GG_TXT.test(b.segredo))throw new ErroAds('Confira o ID do cliente e a chave secreta: copie os dois do console do Google, inteiros.','cliente',400);return b};
const ggIdConta=x=>{const m=String(x||'').replace(/-/g,'');if(!/^\d{6,12}$/.test(m))throw new ErroAds('Conta inválida.','pedido',400);return m};
// A entrada acontece no navegador da pessoa, no site do Google, e volta sozinha para este computador (127.0.0.1). Uma entrada por vez, com prazo de dez minutos.
let ggEntrada=null;
function ggEntrar(b){ggCliente(b);if(!b.V)throw new ErroAds(SEM_COFRE.erro,SEM_COFRE.tipo,409);const estado=crypto.randomBytes(24).toString('base64url'),prova=crypto.randomBytes(48).toString('base64url');ggEntrada={V:b.V,estado,prova,id:b.id,segredo:b.segredo,ate:Date.now()+6e5,fim:null};
 return {estado,link:GG_AUTH+'?'+new URLSearchParams({client_id:b.id,redirect_uri:ggVolta(),response_type:'code',scope:GG_ESCOPO,access_type:'offline',prompt:'consent',state:estado,code_challenge:crypto.createHash('sha256').update(prova).digest('base64url'),code_challenge_method:'S256'})}}
async function ggVoltou(u){const E=ggEntrada,pag=(t,x)=>`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>${t}</title><body style="font:16px/1.5 -apple-system,Segoe UI,sans-serif;max-width:480px;margin:15vh auto;padding:0 24px;color:#0b1b36"><h1 style="font-size:22px">${t}</h1><p>${x}</p></body></html>`;
 if(!E||E.fim||Date.now()>E.ate||u.searchParams.get('state')!==E.estado)return pag('Esta entrada não vale mais','Volte ao estúdio e clique em Entrar com o Google de novo.');
 const cod=u.searchParams.get('code');if(!cod||u.searchParams.get('error')){E.fim={erro:'A entrada foi cancelada no Google.'};return pag('Entrada cancelada','Você pode fechar esta aba e voltar ao estúdio.')}
 try{const r=await fetch(GG_TOKEN,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'authorization_code',code:cod,client_id:E.id,client_secret:E.segredo,redirect_uri:ggVolta(),code_verifier:E.prova}),redirect:'error',signal:AbortSignal.timeout(30000)}),j=await r.json().catch(()=>({}));
  if(!r.ok||typeof j.refresh_token!=='string'){E.fim={erro:j.error==='invalid_client'?'O Google não reconheceu o ID do cliente ou a chave secreta.':'O Google não concluiu a entrada. Tente de novo.'};return pag('Não deu para concluir',E.fim.erro+' Volte ao estúdio.')}
  E.fim={renova:j.refresh_token};return pag('Pronto','O estúdio já está ligado ao seu Google Ads. Você pode fechar esta aba e voltar ao estúdio.')}
 catch{E.fim={erro:'Sem resposta do Google. Confira a internet e tente de novo.'};return pag('Não deu para concluir','Sem resposta do Google. Volte ao estúdio e tente de novo.')}}
// a tela pergunta se a entrada terminou; a chave de renovação fica aqui, à espera da escolha da conta, e nunca é entregue à página
function ggEspera({estado}){const E=ggEntrada;if(!E||E.estado!==estado)return {fim:true,erro:'Esta entrada não vale mais. Clique em Entrar com o Google de novo.'};if(!E.fim)return Date.now()>E.ate?(ggEntrada=null,{fim:true,erro:'O prazo da entrada acabou. Tente de novo.'}):{fim:false};ggEntrada=null;if(E.fim.erro)return {fim:true,erro:E.fim.erro};E.V.pend={'ads.g.id':E.id,'ads.g.segredo':E.segredo,'ads.g.renova':E.fim.renova};return {fim:true}}
const ggAcessos=new Map();   // acesso de curta duração, só na memória
async function ggAcesso(b){ggCliente(b);if(typeof b.renova!=='string'||!GG_TXT.test(b.renova))throw new ErroAds('Entre com o Google de novo.','chave',401);const k=crypto.createHash('sha256').update(b.id+'|'+b.renova).digest('hex'),m=ggAcessos.get(k);if(m&&m.ate>Date.now())return m.v;let r,j;
 try{r=await fetch(GG_TOKEN,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:b.renova,client_id:b.id,client_secret:b.segredo}),redirect:'error',signal:AbortSignal.timeout(30000)});j=await r.json().catch(()=>({}))}catch{throw new ErroAds('Sem resposta do Google. Confira a internet e tente de novo.','rede')}
 if(!r.ok||typeof j.access_token!=='string')throw new ErroAds(j.error==='invalid_grant'?'A entrada no Google venceu ou foi retirada. Entre com o Google de novo.':'O Google não renovou o acesso. Entre de novo.','chave',401);
 ggAcessos.set(k,{v:j.access_token,ate:Date.now()+Math.max(60,(+j.expires_in||3600)-300)*1000});return j.access_token}
function ggErro(st,j){const t=JSON.stringify(j||{}).slice(0,4000);
 if(/CLOUD_PROJECT_NOT_APPROVED_FOR_PRODUCTION|DEVELOPER_TOKEN_NOT_APPROVED/.test(t))return new ErroAds('O seu projeto no Google ainda está no nível de teste, que não lê conta de verdade. No console do Google, em Google Ads API, peça o acesso Explorer e tente de novo quando for aprovado.','nivel',403);
 if(/SERVICE_DISABLED|API has not been used|is disabled/.test(t))return new ErroAds('A Google Ads API ainda não está ativada no seu projeto do Google. Ative no console e tente de novo.','api',403);
 if(/USER_PERMISSION_DENIED|CUSTOMER_NOT_ENABLED|NOT_ADS_USER/.test(t))return new ErroAds('Esta conta do Google não tem acesso a esta conta do Google Ads, ou a conta está desativada.','permissao',403);
 if(/RESOURCE_EXHAUSTED|RATE_EXCEEDED/.test(t)||st===429)return new ErroAds('O Google pediu uma pausa: o limite de consultas do dia ou do minuto foi atingido. Tente mais tarde.','pausa');
 if(st===401||/UNAUTHENTICATED|OAUTH_TOKEN/.test(t))return new ErroAds('A entrada no Google venceu. Entre com o Google de novo.','chave',401);
 if(/DUPLICATE_CAMPAIGN_NAME|DUPLICATE_NAME/.test(t))return new ErroAds('Já existe uma campanha com esse nome na conta. Mude o nome e tente de novo.','nome',400);
 if(/BUDGET_BELOW_PER_DAY_MINIMUM|MONEY_AMOUNT_LESS_THAN|MONEY_AMOUNT_TOO_SMALL/.test(t))return new ErroAds('O orçamento por dia ficou abaixo do mínimo que o Google aceita. Aumente o valor.','orcamento',400);
 if(/BILLING|NOT_ALLOWLISTED|CUSTOMER_NOT_ACTIVE/.test(t))return new ErroAds('A conta do Google Ads precisa estar ativa e com a forma de pagamento aprovada antes de receber campanha.','conta',403);
 const E=(j?.error?.details||(Array.isArray(j)&&j[0]?.error?.details)||[]).flatMap(d=>d.errors||[]),e=E[0],pol=E.map(x=>x.details?.policyFindingDetails?.policyTopicEntries?.[0]?.topic||x.details?.policyViolationDetails?.externalPolicyName).find(Boolean);
 if(pol)return new ErroAds('O Google barrou o texto por política de anúncios: '+String(pol).slice(0,120)+'. Mude o texto e tente de novo.','politica',400);
 if(e)return new ErroAds('O Google recusou: '+String(e.message||'').slice(0,220)+((e.location?.fieldPathElements||[]).length?' (campo '+e.location.fieldPathElements.map(f=>f.fieldName).join('.').slice(0,80)+')':''),'google',400);
 return new ErroAds('O Google respondeu com erro: '+String(j?.error?.message||(Array.isArray(j)&&j[0]?.error?.message)||'sem detalhe').slice(0,180),'google')}
async function ggChama(acesso,metodo,caminho,corpo,login){let r;try{r=await fetch(GG_ADS+'/'+GG_VERSAO+caminho,{method:metodo,headers:{authorization:'Bearer '+acesso,...(corpo?{'content-type':'application/json'}:{}),...(login?{'login-customer-id':login}:{})},body:corpo?JSON.stringify(corpo):undefined,redirect:'error',signal:AbortSignal.timeout(40000)})}catch{throw new ErroAds('Sem resposta do Google. Confira a internet e tente de novo.','rede')}
 const j=await r.json().catch(()=>({}));if(!r.ok||j.error||(Array.isArray(j)&&j[0]?.error))throw ggErro(r.status,j);return j}
const ggBusca=async(acesso,conta,login,query)=>{const j=await ggChama(acesso,'POST',`/customers/${conta}/googleAds:searchStream`,{query},login);return (Array.isArray(j)?j:[j]).flatMap(x=>x.results||[])};
async function ggContas(b){const acesso=await ggAcesso(b),j=await ggChama(acesso,'GET','/customers:listAccessibleCustomers'),ids=(j.resourceNames||[]).map(n=>String(n).split('/')[1]).filter(x=>/^\d{6,12}$/.test(x)).slice(0,15),L=[];
 for(const id of ids){let c;try{c=(await ggBusca(acesso,id,'','SELECT customer.id, customer.descriptive_name, customer.currency_code, customer.time_zone, customer.manager FROM customer LIMIT 1'))[0]?.customer}catch{continue}if(!c)continue;
  if(!c.manager){L.push({id,login:'',nome:String(c.descriptiveName||'').slice(0,80),moeda:String(c.currencyCode||'').slice(0,3),fuso:String(c.timeZone||'').slice(0,40)});continue}
  // conta de administrador: as contas que ela administra, um nível abaixo
  try{for(const x of await ggBusca(acesso,id,id,'SELECT customer_client.id, customer_client.descriptive_name, customer_client.currency_code, customer_client.time_zone, customer_client.manager, customer_client.level FROM customer_client WHERE customer_client.level = 1 AND customer_client.status = \'ENABLED\' LIMIT 50')){const k=x.customerClient||{};if(!k.manager&&/^\d{6,12}$/.test(String(k.id)))L.push({id:String(k.id),login:id,nome:String(k.descriptiveName||'').slice(0,80),moeda:String(k.currencyCode||'').slice(0,3),fuso:String(k.timeZone||'').slice(0,40)})}}catch{}}
 return {contas:L.filter((c,i)=>L.findIndex(o=>o.id===c.id)===i)}}
const ggLinha=m=>({gasto:num(m?.costMicros)/1e6,impressoes:num(m?.impressions),cliques:num(m?.clicks),conversoes:Math.round(num(m?.conversions)*100)/100});
async function ggNumeros(b){const acesso=await ggAcesso(b),conta=ggIdConta(b.conta),login=b.login?ggIdConta(b.login):'',{de,ate}=adDatas(b),onde=`segments.date BETWEEN '${de}' AND '${ate}'`,M='metrics.cost_micros, metrics.impressions, metrics.clicks, metrics.conversions';
 const [info,dia,camp,ads]=await Promise.all([ggBusca(acesso,conta,login,'SELECT customer.descriptive_name, customer.currency_code, customer.time_zone FROM customer LIMIT 1'),
  ggBusca(acesso,conta,login,`SELECT segments.date, ${M} FROM customer WHERE ${onde} ORDER BY segments.date`),
  ggBusca(acesso,conta,login,`SELECT campaign.id, campaign.name, campaign.status, campaign.advertising_channel_type, ${M} FROM campaign WHERE ${onde} AND campaign.status != 'REMOVED' ORDER BY metrics.cost_micros DESC LIMIT 200`),
  ggBusca(acesso,conta,login,`SELECT ad_group_ad.ad.id, ad_group_ad.ad.name, ad_group_ad.ad.type, ad_group_ad.ad.responsive_search_ad.headlines, ad_group_ad.status, campaign.name, ad_group.name, ${M} FROM ad_group_ad WHERE ${onde} AND ad_group_ad.status != 'REMOVED' ORDER BY metrics.cost_micros DESC LIMIT 50`).catch(()=>[])]),c=info[0]?.customer||{};
 return {plataforma:'google',conta:{id:conta,nome:String(c.descriptiveName||'').slice(0,80),moeda:String(c.currencyCode||'BRL').slice(0,3),fuso:String(c.timeZone||'').slice(0,40)},de,ate,
  dias:dia.filter(d=>AD_DATA.test(d.segments?.date||'')).map(d=>({dia:d.segments.date,...ggLinha(d.metrics)})),
  campanhas:camp.map(x=>({id:String(x.campaign?.id||''),nome:String(x.campaign?.name||'').slice(0,120),estado:String(x.campaign?.status||'').slice(0,30),objetivo:String(x.campaign?.advertisingChannelType||'').slice(0,40),...ggLinha(x.metrics)})),
  anuncios:ads.map(x=>{const a=x.adGroupAd?.ad||{},t=(a.responsiveSearchAd?.headlines||[]).map(h=>String(h.text||'')).filter(Boolean).slice(0,2).join(' · ');return {id:String(a.id||''),nome:String(a.name||t||'Anúncio '+(a.id||'')).slice(0,120),tipo:String(a.type||'').slice(0,40),campanha:String(x.campaign?.name||'').slice(0,120),grupo:String(x.adGroup?.name||'').slice(0,120),estado:String(x.adGroupAd?.status||'').slice(0,30),...ggLinha(x.metrics)}})}}
/* Criar campanha de Pesquisa no Google, a partir da ficha do imóvel. Um pedido só, que entra inteiro ou não entra: orçamento, campanha PAUSADA,
   cidade, grupo, palavras-chave e anúncio. Nada gasta até a pessoa ativar. Guia: developers.google.com/google-ads/api/docs/campaigns/search-campaigns/getting-started */
async function ggLocais(b){const acesso=await ggAcesso(b),q=mtTxt(b.q,80,'o nome da cidade'),j=await ggChama(acesso,'POST','/geoTargetConstants:suggest',{locale:'pt',countryCode:'BR',locationNames:{names:[q]}});
 return {locais:(j.geoTargetConstantSuggestions||[]).map(x=>x.geoTargetConstant||{}).filter(g=>/^geoTargetConstants\/\d{3,12}$/.test(g.resourceName||'')&&g.status!=='REMOVAL_PLANNED').slice(0,8).map(g=>({id:g.resourceName,nome:String(g.canonicalName||g.name||'').slice(0,120),tipo:String(g.targetType||'').slice(0,30)}))}}
const GG_CORR=['PHRASE','EXACT','BROAD'];
const ggChave=t=>String(t).replace(/[@%^!()={};~`<>?\\|*,]/g,' ').replace(/[\u{10000}-\u{10FFFF}]/gu,' ').replace(/\s+/g,' ').trim();   // o Google não aceita esses sinais em palavra-chave
async function ggCria(b){const acesso=await ggAcesso(b),conta=ggIdConta(b.conta),login=b.login?ggIdConta(b.login):'',nome=mtTxt(b.nome,120,'o nome da campanha'),url=mtLink(b.url),hoje=new Date().toISOString().slice(0,10);
 if(/(^|\.)(wa\.me|whatsapp\.com)$/.test(new URL(url).hostname))throw new ErroAds('No Google, o anúncio precisa levar para a página do imóvel no seu site. Link de WhatsApp não é aceito como destino.','pedido',400);
 const lista=(L,min,max,tam,oque)=>{const R=[...new Set((Array.isArray(L)?L:[]).map(t=>String(t||'').trim()).filter(Boolean))];if(R.length<min||R.length>max||R.some(t=>t.length>tam))throw new ErroAds(`Confira ${oque}: de ${min} a ${max}, cada um com até ${tam} letras e sem repetir.`,'pedido',400);return R};
 const titulos=lista(b.titulos,3,15,30,'os títulos'),descricoes=lista(b.descricoes,2,4,90,'as descrições'),palavras=lista((Array.isArray(b.palavras)?b.palavras:[]).map(ggChave),1,20,80,'as palavras-chave');
 const negativas=b.negativas===undefined?[]:lista((Array.isArray(b.negativas)?b.negativas:[]).map(ggChave),0,30,80,'as palavras negativas'),destaques=b.destaques===undefined?[]:lista(b.destaques,0,4,25,'as frases de destaque'),corr=GG_CORR.includes(b.corr)?b.corr:'PHRASE';
 const locais=[...new Set((Array.isArray(b.locais)?b.locais:[b.local]).filter(Boolean).map(String))],fone=b.fone?String(b.fone).replace(/\D/g,''):'',teto=b.teto===undefined||b.teto===null||b.teto===''?0:Math.round(num(b.teto)*100);
 if([...palavras,...negativas].some(p=>p.split(' ').length>10))throw new ErroAds('Cada palavra-chave pode ter até 10 palavras.','pedido',400);if(!locais.length||locais.length>5||locais.some(l=>!/^geoTargetConstants\/\d{3,12}$/.test(l)))throw new ErroAds('Escolha a cidade de novo. São até 5 cidades.','pedido',400);
 if(fone&&!/^\d{10,11}$/.test(fone))throw new ErroAds('Confira o telefone: DDD e número, só algarismos.','pedido',400);if(teto&&!(teto>=10&&teto<=50000))throw new ErroAds('O teto por clique precisa ficar entre R$ 0,10 e R$ 500.','pedido',400);
 const diario=Math.round(num(b.diario)*100);if(!(diario>=100&&diario<=500000))throw new ErroAds('O orçamento por dia precisa ficar entre R$ 1 e R$ 5.000.','pedido',400);
 if(!AD_DATA.test(b.fim||'')||b.fim<=hoje||(Date.parse(b.fim)-Date.parse(hoje))/864e5>92)throw new ErroAds('A data de fim precisa ser depois de hoje e em até três meses.','pedido',400);
 const c=`customers/${conta}`,marca=new Date().toISOString().slice(0,19).replace('T',' '),op=[
  {campaignBudgetOperation:{create:{resourceName:`${c}/campaignBudgets/-1`,name:`${nome.slice(0,90)} | ${marca}`,amountMicros:diario*10000,deliveryMethod:'STANDARD',explicitlyShared:false}}},
  {campaignOperation:{create:{resourceName:`${c}/campaigns/-2`,name:nome,status:'PAUSED',advertisingChannelType:'SEARCH',campaignBudget:`${c}/campaignBudgets/-1`,targetSpend:teto?{cpcBidCeilingMicros:String(teto*10000)}:{},containsEuPoliticalAdvertising:'DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING',
    networkSettings:{targetGoogleSearch:true,targetSearchNetwork:false,targetContentNetwork:false,targetPartnerSearchNetwork:false},geoTargetTypeSetting:{positiveGeoTargetType:'PRESENCE',negativeGeoTargetType:'PRESENCE'},endDateTime:`${b.fim} 23:59:59`}}},
  ...locais.map(l=>({campaignCriterionOperation:{create:{campaign:`${c}/campaigns/-2`,location:{geoTargetConstant:l}}}})),
  ...negativas.map(text=>({campaignCriterionOperation:{create:{campaign:`${c}/campaigns/-2`,negative:true,keyword:{text,matchType:'PHRASE'}}}})),
  {adGroupOperation:{create:{resourceName:`${c}/adGroups/-3`,campaign:`${c}/campaigns/-2`,name:'Grupo 1',status:'ENABLED',type:'SEARCH_STANDARD'}}},
  ...palavras.map(text=>({adGroupCriterionOperation:{create:{adGroup:`${c}/adGroups/-3`,status:'ENABLED',keyword:{text,matchType:corr}}}})),
  {adGroupAdOperation:{create:{adGroup:`${c}/adGroups/-3`,status:'ENABLED',ad:{finalUrls:[url],responsiveSearchAd:{headlines:titulos.map(text=>({text})),descriptions:descricoes.map(text=>({text}))}}}}},
  ];
 // frases de destaque e telefone: o Google mostra junto do anúncio quando acha que ajuda. São criados antes, num pedido próprio (sozinhos não gastam nem aparecem),
 // e a campanha entra depois, inteira, já ligada a eles.
 const extras=[...destaques.map(calloutText=>({tipo:'CALLOUT',corpo:{calloutAsset:{calloutText}}})),...(fone?[{tipo:'CALL',corpo:{callAsset:{countryCode:'BR',phoneNumber:fone}}}]:[])];
 if(extras.length){const ja=await ggChama(acesso,'POST',`/customers/${conta}/assets:mutate`,{operations:extras.map(e=>({create:e.corpo}))},login),nomes=(ja.results||[]).map(x=>String(x.resourceName||''));
  if(nomes.length!==extras.length||nomes.some(n=>!/^customers\/\d+\/assets\/\d+$/.test(n)))throw new ErroAds('O Google não confirmou as frases de destaque. Nada da campanha foi criado; tente de novo.','google');
  extras.forEach((e,k)=>op.push({campaignAssetOperation:{create:{campaign:`${c}/campaigns/-2`,asset:nomes[k],fieldType:e.tipo}}}))}
 const j=await ggChama(acesso,'POST',`/customers/${conta}/googleAds:mutate`,{mutateOperations:op},login),r=(j.mutateOperationResponses||[]).map(x=>x.campaignResult?.resourceName).find(Boolean),id=(/\/campaigns\/(\d+)$/.exec(r||'')||[])[1];
 if(!id)throw new ErroAds('O Google não confirmou a campanha. Confira no Google Ads antes de tentar de novo.','google');return {campanha:id,estado:'PAUSED'}}
// ativar ou pausar: ativar é o que faz a conta começar a gastar
async function ggEstado(b){const acesso=await ggAcesso(b),conta=ggIdConta(b.conta),login=b.login?ggIdConta(b.login):'';if(!/^\d{3,20}$/.test(String(b.campanha))||!['ACTIVE','PAUSED'].includes(b.estado))throw new ErroAds('Pedido inválido.','pedido',400);
 await ggChama(acesso,'POST',`/customers/${conta}/campaigns:mutate`,{operations:[{update:{resourceName:`customers/${conta}/campaigns/${b.campanha}`,status:b.estado==='ACTIVE'?'ENABLED':'PAUSED'},updateMask:'status'}]},login);return {campanha:String(b.campanha),estado:b.estado}}
/* Além do básico no Google: ler uma campanha de pesquisa (orçamento, palavras, negativas, anúncio, o que as pessoas pesquisaram) e editar.
   Tudo o que muda entra num pedido só, que entra inteiro ou não entra. Aumentar o valor por dia ou esticar o fim de campanha ATIVA pede o "ciente". */
const ggTxtQ=x=>"'"+String(x).replace(/['\\]/g,'')+"'", GG_CAMP=/^\d{3,20}$/;
async function ggLe(acesso,conta,login,id){if(!GG_CAMP.test(String(id)))throw new ErroAds('Campanha inválida.','pedido',400);const Q=q=>ggBusca(acesso,conta,login,q),W=`campaign.id = ${id}`;
 const [c,pal,crit,ads,termos]=await Promise.all([
  Q(`SELECT campaign.id, campaign.name, campaign.status, campaign.advertising_channel_type, campaign.end_date_time, campaign.campaign_budget, campaign.target_spend.cpc_bid_ceiling_micros, campaign_budget.amount_micros, campaign_budget.explicitly_shared, campaign_budget.reference_count FROM campaign WHERE ${W} LIMIT 1`),
  Q(`SELECT ad_group.id, ad_group_criterion.criterion_id, ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type, ad_group_criterion.status FROM ad_group_criterion WHERE ${W} AND ad_group_criterion.type = 'KEYWORD' AND ad_group_criterion.negative = FALSE AND ad_group_criterion.status != 'REMOVED' LIMIT 200`),
  Q(`SELECT campaign_criterion.criterion_id, campaign_criterion.type, campaign_criterion.negative, campaign_criterion.keyword.text, campaign_criterion.keyword.match_type, campaign_criterion.location.geo_target_constant FROM campaign_criterion WHERE ${W} AND campaign_criterion.type IN ('KEYWORD','LOCATION') LIMIT 300`),
  Q(`SELECT ad_group.id, ad_group_ad.ad.id, ad_group_ad.ad.final_urls, ad_group_ad.ad.responsive_search_ad.headlines, ad_group_ad.ad.responsive_search_ad.descriptions, ad_group_ad.status, ad_group_ad.ad_strength, ad_group_ad.policy_summary.approval_status, ad_group_ad.policy_summary.review_status, ad_group_ad.policy_summary.policy_topic_entries FROM ad_group_ad WHERE ${W} AND ad_group_ad.ad.type = 'RESPONSIVE_SEARCH_AD' AND ad_group_ad.status != 'REMOVED' LIMIT 10`),
  Q(`SELECT search_term_view.search_term, metrics.impressions, metrics.clicks, metrics.cost_micros FROM search_term_view WHERE ${W} AND segments.date DURING LAST_30_DAYS ORDER BY metrics.clicks DESC LIMIT 30`).catch(()=>[])]);
 const k=c[0]?.campaign,o=c[0]?.campaignBudget||{};if(!k)throw new ErroAds('Não achei esta campanha na conta conectada.','pedido',404);
 const locs=crit.map(x=>x.campaignCriterion).filter(x=>x?.type==='LOCATION'&&!x.negative&&/^geoTargetConstants\/\d{3,12}$/.test(x.location?.geoTargetConstant||'')).map(x=>x.location.geoTargetConstant);let nomes=new Map();
 if(locs.length)try{nomes=new Map((await Q(`SELECT geo_target_constant.resource_name, geo_target_constant.canonical_name FROM geo_target_constant WHERE geo_target_constant.resource_name IN (${locs.map(ggTxtQ).join(',')})`)).map(x=>[x.geoTargetConstant?.resourceName,String(x.geoTargetConstant?.canonicalName||'')]))}catch{}
 const grupos=[...new Set([...pal,...ads].map(x=>String(x.adGroup?.id||'')).filter(Boolean))],txt=L=>(L||[]).map(h=>String(h.text||'')).filter(Boolean);
 return {cru:{orcamento:String(k.campaignBudget||''),grupos},
  campanha:{id:String(k.id),nome:String(k.name||'').slice(0,120),estado:String(k.status||'').slice(0,30),objetivo:String(k.advertisingChannelType||'').slice(0,40)},pesquisa:k.advertisingChannelType==='SEARCH',
  diario:num(o.amountMicros)/1e6,fim:String(k.endDateTime||'').slice(0,10),teto:num(k.targetSpend?.cpcBidCeilingMicros)/1e6,dividido:o.explicitlyShared===true||num(o.referenceCount)>1,
  cidades:locs.map(l=>(nomes.get(l)||l).slice(0,120)),
  palavras:pal.map(x=>({id:String(x.adGroup?.id||'')+'~'+String(x.adGroupCriterion?.criterionId||''),texto:String(x.adGroupCriterion?.keyword?.text||'').slice(0,80),corr:String(x.adGroupCriterion?.keyword?.matchType||''),estado:String(x.adGroupCriterion?.status||'')})).filter(x=>/^\d+~\d+$/.test(x.id)),
  negativas:crit.map(x=>x.campaignCriterion).filter(x=>x?.type==='KEYWORD'&&x.negative).map(x=>({id:String(x.criterionId||''),texto:String(x.keyword?.text||'').slice(0,80)})).filter(x=>/^\d+$/.test(x.id)),
  anuncios:ads.map(x=>{const a=x.adGroupAd?.ad||{},ps=x.adGroupAd?.policySummary||{};return {id:String(a.id||''),url:String((a.finalUrls||[])[0]||'').slice(0,1000),titulos:txt(a.responsiveSearchAd?.headlines),descricoes:txt(a.responsiveSearchAd?.descriptions),estado:String(x.adGroupAd?.status||''),
   analise:String(ps.approvalStatus||ps.reviewStatus||'').slice(0,40),motivos:(ps.policyTopicEntries||[]).map(e=>String(e.topic||'').slice(0,80)).filter(Boolean),forca:String(x.adGroupAd?.adStrength||'').slice(0,20)}}).filter(a=>/^\d+$/.test(a.id)),
  termos:termos.map(x=>({termo:String(x.searchTermView?.searchTerm||'').slice(0,80),impressoes:num(x.metrics?.impressions),cliques:num(x.metrics?.clicks),gasto:num(x.metrics?.costMicros)/1e6})).filter(x=>x.termo)}}
async function ggCampanha(b){const acesso=await ggAcesso(b),conta=ggIdConta(b.conta),login=b.login?ggIdConta(b.login):'',r=await ggLe(acesso,conta,login,b.campanha);delete r.cru;return r}
let ggEditando=false;
async function ggEdita(b){const acesso=await ggAcesso(b),conta=ggIdConta(b.conta),login=b.login?ggIdConta(b.login):'';if(ggEditando)throw new ErroAds('Já tem uma mudança sendo gravada. Espere terminar.','ocupado',429);
 const a=await ggLe(acesso,conta,login,b.campanha),c=`customers/${conta}`,camp=`${c}/campaigns/${a.campanha.id}`,tem=k=>b[k]!==undefined&&b[k]!==null&&b[k]!=='',hoje=new Date().toISOString().slice(0,10),op=[],feito=[];
 if(!a.pesquisa)throw new ErroAds('Por aqui só dá para editar campanha de pesquisa. Mude esta no Google Ads.','varios',409);
 const lista=(L,max,tam,oque)=>{const R=[...new Set((Array.isArray(L)?L:[]).map(t=>ggChave(String(t||''))).filter(Boolean))];if(R.length>max||R.some(t=>t.length>tam||t.split(' ').length>10))throw new ErroAds(`Confira ${oque}: até ${max}, cada uma com até ${tam} letras e 10 palavras.`,'pedido',400);return R};
 let sobe=false;const muda={},mascara=[];
 if(tem('diario')){const d=Math.round(num(b.diario)*100);if(!(d>=100&&d<=500000))throw new ErroAds('O orçamento por dia precisa ficar entre R$ 1 e R$ 5.000.','pedido',400);
  if(d!==Math.round(a.diario*100)){if(a.dividido||!/^customers\/\d+\/campaignBudgets\/\d+$/.test(a.cru.orcamento))throw new ErroAds('O orçamento desta campanha é dividido com outras. Mude o valor no Google Ads.','varios',409);op.push({campaignBudgetOperation:{update:{resourceName:a.cru.orcamento,amountMicros:String(d*10000)},updateMask:'amount_micros'}});feito.push('valor por dia');if(d>Math.round(a.diario*100))sobe=true}}
 if(tem('nome')){const n=mtTxt(b.nome,120,'o nome da campanha');if(n!==a.campanha.nome){muda.name=n;mascara.push('name');feito.push('nome')}}
 if(tem('fim')){if(!AD_DATA.test(b.fim)||b.fim<=hoje||(Date.parse(b.fim)-Date.parse(hoje))/864e5>92)throw new ErroAds('A data de fim precisa ser depois de hoje e em até três meses.','pedido',400);if(b.fim!==a.fim){muda.endDateTime=`${b.fim} 23:59:59`;mascara.push('end_date_time');feito.push('data de fim');if(!a.fim||b.fim>a.fim)sobe=true}}
 if(mascara.length)op.push({campaignOperation:{update:{resourceName:camp,...muda},updateMask:mascara.join(',')}});
 const mais=lista(b.palavrasMais,20,80,'as palavras-chave'),neg=lista(b.negativasMais,30,80,'as palavras negativas'),corr=GG_CORR.includes(b.corr)?b.corr:'PHRASE';
 if(mais.length){if(a.cru.grupos.length!==1)throw new ErroAds('Esta campanha tem mais de um grupo de anúncios, ou nenhum. Acrescente palavras no Google Ads.','varios',409);if(a.palavras.length+mais.length>60)throw new ErroAds('Por aqui a campanha vai até 60 palavras-chave.','pedido',400);
  const ja=new Set(a.palavras.map(p=>p.texto.toLowerCase()));for(const text of mais)if(!ja.has(text.toLowerCase()))op.push({adGroupCriterionOperation:{create:{adGroup:`${c}/adGroups/${a.cru.grupos[0]}`,status:'ENABLED',keyword:{text,matchType:corr}}}});feito.push('palavras-chave')}
 for(const id of [...new Set(Array.isArray(b.palavrasFora)?b.palavrasFora.map(String):[])]){if(!a.palavras.some(p=>p.id===id))throw new ErroAds('Esta palavra-chave não está mais na campanha. Atualize a tela.','pedido',400);op.push({adGroupCriterionOperation:{remove:`${c}/adGroupCriteria/${id}`}});if(!feito.includes('palavras-chave'))feito.push('palavras-chave')}
 if((Array.isArray(b.palavrasFora)?new Set(b.palavrasFora.map(String)).size:0)>=a.palavras.length+mais.length&&a.palavras.length)throw new ErroAds('A campanha precisa ficar com pelo menos uma palavra-chave.','pedido',400);
 if(neg.length){const ja=new Set(a.negativas.map(p=>p.texto.toLowerCase()));for(const text of neg)if(!ja.has(text.toLowerCase()))op.push({campaignCriterionOperation:{create:{campaign:camp,negative:true,keyword:{text,matchType:'PHRASE'}}}});feito.push('palavras negativas')}
 for(const id of [...new Set(Array.isArray(b.negativasFora)?b.negativasFora.map(String):[])]){if(!a.negativas.some(p=>p.id===id))throw new ErroAds('Esta palavra negativa não está mais na campanha. Atualize a tela.','pedido',400);op.push({campaignCriterionOperation:{remove:`${c}/campaignCriteria/${a.campanha.id}~${id}`}});if(!feito.includes('palavras negativas'))feito.push('palavras negativas')}
 if(b.anuncio&&typeof b.anuncio==='object'){const an=a.anuncios.find(x=>x.id===String(b.anuncio.id));if(!an)throw new ErroAds('Este anúncio não está mais na campanha. Atualize a tela.','pedido',400);
  const L=(v,min,max,tam,oque)=>{const R=[...new Set((Array.isArray(v)?v:[]).map(t=>String(t||'').trim()).filter(Boolean))];if(R.length<min||R.length>max||R.some(t=>t.length>tam))throw new ErroAds(`Confira ${oque}: de ${min} a ${max}, cada um com até ${tam} letras e sem repetir.`,'pedido',400);return R};
  const ti=L(b.anuncio.titulos,3,15,30,'os títulos'),de=L(b.anuncio.descricoes,2,4,90,'as descrições'),url=mtLink(b.anuncio.url);if(/(^|\.)(wa\.me|whatsapp\.com)$/.test(new URL(url).hostname))throw new ErroAds('No Google, o anúncio precisa levar para a página do imóvel no seu site. Link de WhatsApp não é aceito como destino.','pedido',400);
  const m=[],u={resourceName:`${c}/ads/${an.id}`};if(JSON.stringify(ti)!==JSON.stringify(an.titulos)||JSON.stringify(de)!==JSON.stringify(an.descricoes)){u.responsiveSearchAd={headlines:ti.map(text=>({text})),descriptions:de.map(text=>({text}))};m.push('responsive_search_ad.headlines','responsive_search_ad.descriptions')}
  if(url!==an.url){u.finalUrls=[url];m.push('final_urls')}if(m.length){op.push({adOperation:{update:u,updateMask:m.join(',')}});feito.push('anúncio')}}
 if(!op.length){delete a.cru;return {...a,feito:[]}}
 if(sobe&&a.campanha.estado==='ENABLED'&&b.ciente!==true)throw new ErroAds('Esta campanha está ativa: aumentar o valor por dia ou esticar a data de fim aumenta o gasto. Confirme para gravar.','confirma',409);
 ggEditando=true;try{await ggChama(acesso,'POST',`/customers/${conta}/googleAds:mutate`,{mutateOperations:op},login)}finally{ggEditando=false}
 const r=await ggLe(acesso,conta,login,b.campanha);delete r.cru;return {...r,feito}}
const AD_ROTAS={'meta/contas':mtContas,'meta/numeros':mtNumeros,'meta/apoio':mtApoio,'meta/cidades':mtCidades,'meta/cria':mtCria,'meta/estado':mtEstado,'meta/interesses':mtInteresses,'meta/formularios':mtFormularios,'meta/campanha':mtCampanha,'meta/edita':mtEdita,'google/entrar':ggEntrar,'google/espera':ggEspera,'google/contas':ggContas,'google/numeros':ggNumeros,'google/locais':ggLocais,'google/cria':ggCria,'google/estado':ggEstado,'google/campanha':ggCampanha,'google/edita':ggEdita};
async function anuncios(q,j){const nome=q.url.slice('/anuncios/'.length),rota=Object.hasOwn(AD_ROTAS,nome)&&AD_ROTAS[nome];if(!rota)return j(404,{erro:'Não existe.'});
 const teto=nome==='meta/cria'?46e6:2e4;q.setEncoding('utf8');let b='';for await(const d of q){b+=d;if(b.length>teto)return j(413,{erro:'Pedido grande demais.'})}try{b=JSON.parse(b)}catch{return j(400,{erro:'Pedido inválido.'})}if(!b||typeof b!=='object')return j(400,{erro:'Pedido inválido.'});
 const V=noCofre(b),meta=nome.startsWith('meta/'),nova=meta?b.chave!==undefined:b.id!==undefined||b.segredo!==undefined;
 if(!nova&&nome!=='google/espera'){if(!V)return j(409,SEM_COFRE);const m=nome==='google/contas'&&V.pend?V.pend:V.m;if(meta)b.chave=m['ads.meta.chave'];else Object.assign(b,{id:m['ads.g.id'],segredo:m['ads.g.segredo'],renova:m['ads.g.renova']});if(!(meta?b.chave:b.renova))return j(409,{erro:`O ${meta?'Meta':'Google'} Ads não está conectado.`,tipo:'conexao'})}
 b.V=V;if(nome==='google/espera'&&!V)return j(409,SEM_COFRE);
 if(meta&&(typeof b.chave!=='string'||!/^[\x21-\x7e]{20,1000}$/.test(b.chave)))return j(400,{erro:'Cole a chave inteira, sem espaços nem quebras de linha.',tipo:'chave'});
 const segredos=[b.chave,b.segredo,b.renova].filter(x=>typeof x==='string'&&x.length>8);
 try{const r=await rota(b);if(nova&&nome==='meta/contas'&&V)V.pend={'ads.meta.chave':b.chave};j(200,r)}catch(x){const e=x instanceof ErroAds?x:new ErroAds('O programa do sistema não conseguiu concluir a consulta.','interno',500);j(e.st,{erro:segredos.reduce((t,s)=>t.split(s).join('[chave]'),e.message),tipo:e.tipo})}}
/* O navegador grava o MP4 em pedaços (moof + mdat, "fragmentado"). O Instagram pede MP4 comum, com o índice (moov) na frente.
   Esta função remonta o arquivo sem recodificar: junta as amostras de todos os pedaços e escreve as tabelas de um MP4 comum.
   Devolve null quando o arquivo já é comum e lança erro quando não entende o arquivo (aí segue o original). */
function mp4Comum(B){
 const u32=o=>B.readUInt32BE(o),u64=o=>Number(B.readBigUInt64BE(o));
 const caixas=(a,b)=>{const L=[];while(a+8<=b){let s=u32(a),h=8;const t=B.toString('latin1',a+4,a+8);if(s===1){s=u64(a+8);h=16}else if(s===0)s=b-a;if(s<h||a+s>b)throw Error('caixa');L.push({t,a,c:a+h,f:a+s});a+=s}return L};
 const dentro=x=>caixas(x.c,x.f),acha=(L,t)=>L.find(x=>x.t===t),todas=(L,t)=>L.filter(x=>x.t===t),bytes=x=>B.subarray(x.a,x.f);
 const topo=caixas(0,B.length),moov=acha(topo,'moov'),moofs=todas(topo,'moof');
 if(!acha(topo,'ftyp')||!moov)throw Error('não é MP4');if(!moofs.length)return null;
 const mv=dentro(moov),mvhd=acha(mv,'mvhd'),mvex=acha(mv,'mvex'),padrao={};if(!mvhd)throw Error('mvhd');
 if(mvex)for(const x of todas(dentro(mvex),'trex'))padrao[u32(x.c+4)]={dur:u32(x.c+12),tam:u32(x.c+16),flags:u32(x.c+20)};
 const TR=new Map();
 for(const trak of todas(mv,'trak')){const k=dentro(trak),tkhd=acha(k,'tkhd'),mdia=acha(k,'mdia'),md=mdia&&dentro(mdia),mdhd=md&&acha(md,'mdhd'),minf=md&&acha(md,'minf'),mi=minf&&dentro(minf),stbl=mi&&acha(mi,'stbl'),stsd=stbl&&acha(dentro(stbl),'stsd');
  if(!tkhd||!mdhd||!stsd)throw Error('trak');TR.set(u32(tkhd.c+(B[tkhd.c]===1?20:12)),{trak,k,tkhd,mdia,md,mdhd,minf,mi,stbl,stsd,escala:u32(mdhd.c+(B[mdhd.c]===1?20:12)),dur:[],tam:[],sinc:[],cto:[],blocos:[],t:0})}
 // amostras de cada pedaço: tfhd dá os padrões, trun dá tamanho, duração e posição
 for(const mf of moofs){let fimAnt=null;for(const tf of todas(dentro(mf),'traf')){const tt=dentro(tf),tfhd=acha(tt,'tfhd');if(!tfhd)throw Error('tfhd');const fl=u32(tfhd.c)&0xffffff,T=TR.get(u32(tfhd.c+4));if(!T)throw Error('trilha');
   const pd={dur:0,tam:0,flags:0,...padrao[u32(tfhd.c+4)]};let o=tfhd.c+8,base=fl&1?u64(o):fl&0x20000||fimAnt===null?mf.a:fimAnt;if(fl&1)o+=8;if(fl&2)o+=4;if(fl&8){pd.dur=u32(o);o+=4}if(fl&0x10){pd.tam=u32(o);o+=4}if(fl&0x20)pd.flags=u32(o);
   const tfdt=acha(tt,'tfdt');if(tfdt){const t0=B[tfdt.c]===1?u64(tfdt.c+4):u32(tfdt.c+4);const u=T.dur.length-1;if(u>=0&&T.dur[u]+t0-T.t>0){T.dur[u]+=t0-T.t;T.t=t0}}   // o pedaço começa um pouco antes ou depois do esperado: acerta a duração da amostra anterior
   let pos=null;for(const rn of todas(tt,'trun')){const v=B[rn.c],rf=u32(rn.c)&0xffffff,n=u32(rn.c+4);let p=rn.c+8,off=pos??base,prim=null;if(rf&1){off=base+B.readInt32BE(p);p+=4}if(rf&4){prim=u32(p);p+=4}if(n>1e6||p+n*4*(!!(rf&0x100)+!!(rf&0x200)+!!(rf&0x400)+!!(rf&0x800))>rn.f)throw Error('trun');
    const de=off;for(let i=0;i<n;i++){let d=pd.dur,z=pd.tam,g=pd.flags,c=0;if(rf&0x100){d=u32(p);p+=4}if(rf&0x200){z=u32(p);p+=4}if(rf&0x400){g=u32(p);p+=4}if(rf&0x800){c=v?B.readInt32BE(p):u32(p);p+=4}if(!i&&prim!==null)g=prim;
     T.dur.push(d);T.tam.push(z);T.sinc.push(!(g&0x10000));T.cto.push(c);T.t+=d;off+=z}
    if(p>rn.f||off>B.length)throw Error('trun');pos=fimAnt=off;if(n)T.blocos.push({n,de,ate:off})}}}
 if(![...TR.values()].some(T=>T.dur.length))throw Error('sem amostras');
 // os dados seguem na mesma ordem do arquivo original; cada trun vira um bloco (chunk)
 const ordem=[...TR.values()].flatMap(T=>T.blocos).sort((a,b)=>a.de-b.de);for(let i=1;i<ordem.length;i++)if(ordem[i].de<ordem[i-1].ate)throw Error('blocos sobrepostos');
 const cx=(t,...ps)=>{const c=Buffer.concat(ps),h=Buffer.alloc(8);h.writeUInt32BE(c.length+8,0);h.write(t,4,'latin1');return Buffer.concat([h,c])};
 const ints=L=>{const b=Buffer.alloc(L.length*4);for(let i=0;i<L.length;i++)b.writeUInt32BE(L[i]>>>0,i*4);return b};
 const tabela=(t,L,v=0)=>cx(t,ints([v<<24,...L]));                                                     // versão e flags, depois os números
 const corridas=L=>{const R=[];for(const x of L){const u=R[R.length-1];if(u&&u[1]===x)u[0]++;else R.push([1,x])}return R};
 const comDur=(x,d)=>{const b=Buffer.from(bytes(x)),h=x.c-x.a,v=b[h];if(v===1)b.writeBigUInt64BE(BigInt(Math.round(d)),h+24+(x.t==='tkhd'?4:0));else b.writeUInt32BE(Math.min(0xffffffff,Math.round(d)),h+16+(x.t==='tkhd'?4:0));return b};
 const escalaFilme=u32(mvhd.c+(B[mvhd.c]===1?20:12));let durFilme=0;
 const monta=ini=>{let pos=ini;for(const b of ordem){b.novo=pos;pos+=b.ate-b.de}if(pos>0xffffffff)throw Error('grande demais');
  const traks=new Map();for(const T of TR.values()){const total=T.dur.reduce((a,b)=>a+b,0),noFilme=total*escalaFilme/T.escala;durFilme=Math.max(durFilme,noFilme);
   const sinc=T.sinc.flatMap((s,i)=>s?[i+1]:[]),blocos=T.blocos.map(b=>b.n).reduce((R,n,i)=>{if(!R.length||R[R.length-1][1]!==n)R.push([i+1,n]);return R},[]);
   const stbl=cx('stbl',bytes(T.stsd),tabela('stts',[corridas(T.dur).length,...corridas(T.dur).flat()]),
    ...(T.cto.some(c=>c)?[tabela('ctts',[corridas(T.cto).length,...corridas(T.cto).flat()],T.cto.some(c=>c<0)?1:0)]:[]),
    ...(sinc.length<T.sinc.length?[tabela('stss',[sinc.length,...sinc])]:[]),
    tabela('stsc',[blocos.length,...blocos.flatMap(([i,n])=>[i,n,1])]),tabela('stsz',[0,T.tam.length,...T.tam]),tabela('stco',[T.blocos.length,...T.blocos.map(b=>b.novo)]));
   const minf=cx('minf',...T.mi.map(x=>x.t==='stbl'?stbl:bytes(x))),mdia=cx('mdia',...T.md.map(x=>x.t==='mdhd'?comDur(x,total):x.t==='minf'?minf:bytes(x)));
   traks.set(T.trak,cx('trak',...T.k.map(x=>x.t==='tkhd'?comDur(x,noFilme):x.t==='mdia'?mdia:bytes(x))))}
  return cx('moov',...mv.filter(x=>x.t!=='mvex').map(x=>x.t==='mvhd'?comDur(x,durFilme):x.t==='trak'?traks.get(x):bytes(x)))};
 const ftyp=cx('ftyp',Buffer.from('isom\0\0\x02\0isomiso2avc1mp41','latin1')),tam=ordem.reduce((a,b)=>a+b.ate-b.de,0);
 monta(0);const moovN=monta(ftyp.length+monta(0).length+8),mdat=Buffer.alloc(8);mdat.writeUInt32BE(tam+8,0);mdat.write('mdat',4,'latin1');
 return Buffer.concat([ftyp,moovN,mdat,...ordem.map(b=>B.subarray(b.de,b.ate))])}
let ocupado=false,medindo=false;
/* ---------- Quem pode falar com este programa ----------
   Estar no mesmo computador não basta: outra pessoa com conta nesta máquina, ou outro programa, também alcança 127.0.0.1. Todo pedido precisa trazer a
   entrada: um segredo que só a janela do aplicativo conhece (sorteado a cada abertura) ou, pelo terminal, o que está no link impresso, guardado num
   arquivo que só a conta desta pessoa lê. Pelo navegador, o link vira um cookie que a página não enxerga (HttpOnly) e que outro site não manda (Strict). */
const ENT_OK=/^[A-Za-z0-9_-]{32,64}$/, ARQ_ENT=path.join(DADOS,'entrada'), COOK='mkt_'+PORTA;
const sorteia=()=>crypto.randomBytes(32).toString('base64url');
function aEntrada(){const e=process.env.MKT_ENTRADA||'';delete process.env.MKT_ENTRADA;if(ENT_OK.test(e))return e;if(APP)return sorteia();try{const t=fs.readFileSync(ARQ_ENT,'utf8').trim();if(ENT_OK.test(t)){if(!WIN)fs.chmodSync(ARQ_ENT,0o600);return t}}catch{}
 const n=sorteia();try{fs.mkdirSync(DADOS,{recursive:true,mode:0o700});fs.writeFileSync(ARQ_ENT,n,{mode:0o600})}catch{}return n}
export const entrada=aEntrada();
const igual=(a,b)=>{const x=Buffer.from(String(a||'')),y=Buffer.from(b);return x.length===y.length&&crypto.timingSafeEqual(x,y)};
const cookie=q=>{for(const p of String(q.headers.cookie||'').split(';')){const i=p.indexOf('=');if(p.slice(0,i).trim()===COOK)return p.slice(i+1).trim()}return ''};
const entrou=q=>igual(q.headers['x-estudio-entrada'],entrada)||igual(cookie(q),entrada);
// Prova de que este é o estúdio desta pessoa, sem mostrar o segredo: o aplicativo confere antes de usar um estúdio que já estava aberto na porta.
const prova=n=>crypto.createHmac('sha256',entrada).update('estudio|'+n).digest('hex');
/* Chaves de acesso (IA, Instagram, anúncios). Moram aqui, no programa, e nunca na tela: a pessoa cola a chave uma vez, ela vem para cá e a página só fica
   sabendo que existe e quais são as quatro últimas letras. Quem abrir as ferramentas do navegador, ou uma extensão dele, não encontra chave nenhuma.
   Guardadas, ficam cifradas: no aplicativo instalado, num arquivo que só o cofre do sistema abre (Chaves do Mac, proteção de dados do Windows); aberto pelo
   terminal, num texto que o navegador guarda e só este programa sabe abrir (cofre.chave, na pasta do estúdio). Com senha criada, vão cifradas também por ela. */
const ARQ_COFRE=path.join(DADOS,'chaves.cofre'), ARQ_CK=path.join(DADOS,'cofre.chave');let cofre=null;export const usaCofre=c=>{cofre=c};
const gravaFirme=(f,d)=>{fs.mkdirSync(DADOS,{recursive:true,mode:0o700});const t=f+'.novo';fs.writeFileSync(t,d,{mode:0o600});fs.renameSync(t,f)};
const SECRETA=/^(?:chave\.(?:claude|chatgpt)|ig\.chave|ads\.meta\.chave|ads\.g\.(?:segredo|renova))$/, FICHA=/^(?:ig\.(?:tipo|conta|usuario|desde)|ads\.g\.id)$/;   // FICHA: não abre nada, mas diz de quem é a conta
const doCofreSo=o=>Object.fromEntries(Object.entries(o&&typeof o==='object'?o:{}).filter(([k,v])=>(SECRETA.test(k)||FICHA.test(k))&&typeof v==='string'&&v.length>0&&v.length<=2000));
const fechaG=(k,t)=>{const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',k,iv),x=Buffer.concat([c.update(t,'utf8'),c.final()]);return Buffer.concat([iv,x,c.getAuthTag()]).toString('base64')};
const abreG=(k,t)=>{const u=Buffer.from(t,'base64'),d=crypto.createDecipheriv('aes-256-gcm',k,u.subarray(0,12));d.setAuthTag(u.subarray(-16));return Buffer.concat([d.update(u.subarray(12,-16)),d.final()]).toString('utf8')};
function chaveDaqui(){try{const k=Buffer.from(fs.readFileSync(ARQ_CK,'utf8').trim(),'base64');if(k.length===32)return k}catch{}const k=crypto.randomBytes(32);gravaFirme(ARQ_CK,k.toString('base64'));return k}
const abertos=new Map(), noCofre=b=>b&&typeof b.cofre==='string'?abertos.get(b.cofre):undefined, SEM_COFRE={erro:'O estúdio foi reaberto. Recarregue esta tela.',tipo:'cofre'};   // abertos: só na memória; pend: chave conferida que ainda espera a escolha da conta
const daDK=b=>{const c=typeof b.sessao==='string'&&sessoes.get(b.sessao);return c?Buffer.from(c,'base64'):null};
const resumo=V=>({app:V.app,tem:Object.keys(V.m).filter(k=>SECRETA.test(k)),fim:Object.fromEntries(['claude','chatgpt'].filter(k=>V.m['chave.'+k]).map(k=>[k,V.m['chave.'+k].slice(-4)])),ficha:Object.fromEntries(Object.entries(V.m).filter(([k])=>FICHA.test(k)))});
// grava e devolve o que a tela precisa saber. "texto" só existe fora do aplicativo: é o pacote cifrado que o navegador guarda e não sabe abrir.
const guardaV=V=>V.fila=V.fila.catch(()=>{}).then(async()=>{const vazio=!Object.keys(V.m).length;let t=JSON.stringify(V.m);if(V.dk)t='c1:'+fechaG(V.dk,t);
 if(V.app){if(vazio)fs.rmSync(ARQ_COFRE,{force:true});else gravaFirme(ARQ_COFRE,await cofre.fecha(t));return {...resumo(V),texto:''}}return {...resumo(V),texto:vazio?'':'s1:'+fechaG(chaveDaqui(),t)}});
async function abreV(b){const app=!!(cofre&&await cofre.tem()),V={m:{},pend:null,dk:daDK(b),app,fila:Promise.resolve()};let ruim=false,muda=false;
 const le=t=>{if(!t)return;try{if(t.startsWith('s1:'))t=abreG(chaveDaqui(),t.slice(3));const c=t.startsWith('c1:');if(c){if(!V.dk)throw 0;t=abreG(V.dk,t.slice(3))}else if(V.dk)muda=true;Object.assign(V.m,doCofreSo(JSON.parse(t)))}catch{ruim=true}};
 const local=typeof b.texto==='string'&&b.texto.length<=1e5?b.texto:'';if(local){le(local);if(app||!local.startsWith('s1:'))muda=true}
 if(app&&fs.existsSync(ARQ_COFRE))try{le(await cofre.abre(fs.readFileSync(ARQ_COFRE)))}catch{ruim=true}
 const antigas=doCofreSo(b.antigas);if(Object.keys(antigas).length){V.m={...antigas,...V.m};muda=true}
 const id=sorteia();abertos.set(id,V);while(abertos.size>8)abertos.delete(abertos.keys().next().value);return {cofre:id,...(muda&&!(ruim&&!Object.keys(V.m).length)?await guardaV(V):resumo(V)),...(ruim?{ruim}:{})}}
async function doCofre(b){if(b.acao==='abre')return abreV(b);if(b.acao==='limpa'){abertos.delete(b.cofre);if(cofre)fs.rmSync(ARQ_COFRE,{force:true});return {ok:true}}
 if(b.acao==='fecha'){abertos.delete(b.cofre);return {ok:true}}const V=noCofre(b);if(!V)return {st:409,...SEM_COFRE};
 if(b.acao==='poe'&&b.itens&&typeof b.itens==='object'){for(const [k,v] of Object.entries(b.itens))if((SECRETA.test(k)||FICHA.test(k))&&(v===''||typeof v==='string'&&v.length<=2000)){if(v)V.m[k]=v;else delete V.m[k]}return guardaV(V)}
 if(b.acao==='aceita'){if(!V.pend)return {st:409,erro:'Cole a chave de novo.'};Object.assign(V.m,V.pend,Object.fromEntries(Object.entries(doCofreSo(b.mais)).filter(([k])=>FICHA.test(k))));V.pend=null;return guardaV(V)}
 if(b.acao==='solta'){V.pend=null;return {ok:true}}
 if(b.acao==='tranca'){V.dk=daDK(b);return guardaV(V)}
 if(b.acao==='confere'&&IASOK.includes(b.ia)){if(!CHAVE_OK.test(b.chave||''))return {st:400,erro:'Cole a chave inteira, sem espaços nem quebras de linha.'};try{await chaveVale(b.ia,b.chave)}catch(x){return {st:502,erro:x.message.split(b.chave).join('[chave]')}}V.m['chave.'+b.ia]=b.chave;return guardaV(V)}
 return null}
/* ---------- IA pela chave de API da própria pessoa ----------
   A chamada sai daqui, não do navegador: a chave não passa pela página e a página não precisa de licença para falar com a internet. */
const CHAVE_OK=/^[\x21-\x7e]{8,1000}$/, API={claude:(process.env.MKT_ANTHROPIC||'https://api.anthropic.com').replace(/\/+$/,''),chatgpt:(process.env.MKT_OPENAI||'https://api.openai.com').replace(/\/+$/,'')}, DONO={claude:'Anthropic',chatgpt:'OpenAI'}, NOME={claude:'Claude',chatgpt:'ChatGPT'};
const cabIA=(ia,ch)=>ia==='claude'?{'content-type':'application/json','x-api-key':ch,'anthropic-version':'2026-10-21'}:{'content-type':'application/json',authorization:'Bearer '+ch};
const erroDe=(st,msg,dono)=>st===401||st===403?`A ${dono} recusou a chave. Confira se ela está inteira e ativa.`:st===429?`A ${dono} avisou que o limite da sua conta foi atingido. Tente de novo em instantes.`:/credit|billing|quota/i.test(msg)?`A conta da ${dono} está sem crédito.`:st>=500?`A ${dono} está fora do ar agora. Tente de novo em instantes.`:`A ${dono} respondeu com erro: ${String(msg).slice(0,160)}`;
async function falaIA(ia,ch,cam,corpo,mais={},limite=240000){let r;try{r=await fetch(API[ia]+cam,{method:corpo?'POST':'GET',headers:{...cabIA(ia,ch),...mais},body:corpo?JSON.stringify(corpo):undefined,redirect:'error',signal:AbortSignal.timeout(limite)})}catch(x){throw Error(x?.name==='TimeoutError'?`A ${DONO[ia]} demorou demais para responder.`:`Sem conexão com a ${DONO[ia]}. Confira a internet.`)}
 const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(erroDe(r.status,j.error?.message||'',DONO[ia]).split(ch).join('[chave]'));return j}
const chaveVale=(ia,ch)=>falaIA(ia,ch,ia==='claude'?'/v1/models?limit=100':'/v1/models',null,{},30000);
async function pedeChave(ia,ch,{sistema,texto,esquema,imagens,modelo},vez=0){const model=typeof modelo==='string'&&/^[\w.-]{3,60}$/.test(modelo)?modelo:ia==='claude'?'claude-opus-5-6':'gpt-6.3-astra',L=lidas(imagens);
 if(ia==='claude'){const haiku=/haiku/.test(model),corpo={model,max_tokens:16000,system:sistema,output_config:{effort:'low',format:{type:'json_schema',schema:esquema}},messages:[{role:'user',content:[...L.map(x=>({type:'image',source:{type:'base64',media_type:'image/'+x.tipo,data:x.dado}})),{type:'text',text:texto}]}],...(haiku?{}:{fallbacks:'default'})};
  const j=await falaIA(ia,ch,'/v1/messages',corpo,haiku?{}:{'anthropic-beta':'server-side-fallback-2026-07-01'});if(j.stop_reason==='refusal')throw Error('O Claude recusou este pedido.');
  if(j.stop_reason==='schema_enforcement_failed'){if(vez<1)return pedeChave(ia,ch,{sistema,texto,esquema,imagens,modelo},vez+1);throw Error('O Claude não devolveu a resposta no formato pedido.')}if(j.stop_reason==='max_tokens')throw Error('A resposta do Claude ficou longa demais.');
  try{return JSON.parse((j.content||[]).find(b=>b.type==='text').text)}catch{throw Error('O Claude devolveu uma resposta que não deu para ler.')}}
 const j=await falaIA(ia,ch,'/v1/responses',{model,instructions:sistema,input:[{role:'user',content:[...L.map(x=>({type:'input_image',image_url:`data:image/${x.tipo};base64,${x.dado}`})),{type:'input_text',text:texto}]}],text:{format:{type:'json_schema',name:'resposta',strict:true,schema:esquema}}});
 const P=(j.output||[]).flatMap(o=>o.content||[]);if(P.some(c=>c.type==='refusal'))throw Error('O ChatGPT recusou este pedido.');try{return JSON.parse(P.find(c=>c.type==='output_text').text)}catch{throw Error('O ChatGPT devolveu uma resposta que não deu para ler.')}}
const TAMS=['1536x1024','1024x1536','1024x1024'];
async function imagemChave(ch,pedido,img,tam){const [x]=lidas([img]),t=PED_TX[pedido],j=await falaIA('chatgpt',ch,'/v1/images/edits',{model:'gpt-image-2.6-flare',prompt:t[0].toUpperCase()+t.slice(1),images:[{image_url:`data:image/${x.tipo};base64,${x.dado}`}],quality:'medium',size:TAMS.includes(tam)?tam:TAMS[2]},{},280000),b=j.data?.[0]?.b64_json;
 if(typeof b!=='string'||!/^[A-Za-z0-9+/]+=*$/.test(b))throw Error('A OpenAI não devolveu a foto.');return 'data:image/png;base64,'+b}
// Sessão: a chave que abre os dados, enquanto alguém está dentro, fica só na memória deste programa. Some ao sair ou ao fechar o estúdio; nunca vai para o disco.
const sessoes=new Map();
function daSessao(b){if(typeof b.id!=='string'||!ENT_OK.test(b.id))return null;if(b.acao==='tira'){sessoes.delete(b.id);return {ok:true}}if(b.acao==='pega')return {chave:sessoes.get(b.id)||''};
 if(b.acao==='poe'&&typeof b.chave==='string'&&/^[A-Za-z0-9+/]{43}=$/.test(b.chave)){sessoes.delete(b.id);sessoes.set(b.id,b.chave);while(sessoes.size>8)sessoes.delete(sessoes.keys().next().value);return {ok:true}}return null}
// A página só roda o código que veio no próprio arquivo: cada bloco tem a sua marca (sha256). Código posto no meio de um texto, de um comentário ou de um nome não roda.
const TELA=path.join(AQUI,'estudio.html');let cspMem='',cspT=-1;
function csp(){try{const t=fs.statSync(TELA).mtimeMs;if(t!==cspT){const h=[...fs.readFileSync(TELA,'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>`'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`);cspMem=h.join(' ');cspT=t}}catch{}
 return `default-src 'none'; script-src ${cspMem||"'none'"}; worker-src blob:; style-src 'unsafe-inline'; img-src 'self' data: blob: https://*.cdninstagram.com https://*.fbcdn.net; media-src data: blob:; connect-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`}
const SEG={'x-content-type-options':'nosniff','x-frame-options':'DENY','referrer-policy':'no-referrer','cross-origin-resource-policy':'same-origin','cross-origin-opener-policy':'same-origin','permissions-policy':'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), hid=(), midi=()','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
const FECHADA='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Estúdio de marketing</title><body style="font:16px/1.5 -apple-system,Segoe UI,sans-serif;max-width:480px;margin:15vh auto;padding:0 24px;color:#0b1b36"><h1 style="font-size:22px">Abra pelo aplicativo ou pelo atalho</h1><p>Por segurança, o estúdio só abre na janela do aplicativo ou pelo link que o atalho "abrir" mostra. Assim, outra pessoa ou outro programa deste computador não entra nos seus dados.</p></body></html>';
const sv=http.createServer(async(q,s)=>{const j=(c,o)=>{s.writeHead(c,{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...SEG});s.end(JSON.stringify(o))};
 if(!HOSTS.includes(q.headers.host))return j(403,{erro:'Só responde nesta máquina.'});
 const html=(c,t,mais={})=>{s.writeHead(c,{'content-type':'text/html; charset=utf-8','cache-control':'no-store',...SEG,...mais});s.end(t)};
 if(q.method==='GET'&&q.url.startsWith('/prova?')){const n=new URL(q.url,'http://127.0.0.1').searchParams.get('n')||'';return /^[a-f0-9]{32,64}$/.test(n)?j(200,{prova:prova(n)}):j(400,{erro:'Pedido inválido.'})}
 if(q.method==='GET'&&(q.url==='/'||q.url.startsWith('/?'))){const u=new URL(q.url,'http://127.0.0.1'),e=u.searchParams.get('entrada');
  if(e!==null){if(!igual(e,entrada))return html(403,FECHADA);u.searchParams.delete('entrada');return html(302,'',{location:'/'+u.search.replace(/=(?=&|$)/g,''),'set-cookie':`${COOK}=${entrada}; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000`})}
  if(!entrou(q))return html(403,FECHADA);s.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store',...SEG,'content-security-policy':csp()});return fs.createReadStream(TELA).pipe(s)}
 if(q.method==='GET'&&q.url.startsWith('/anuncios/google/volta?')){return html(200,await ggVoltou(new URL(q.url,'http://127.0.0.1')))}   // volta do Google, no navegador da pessoa: quem protege esta é o código de estado, sorteado a cada entrada
 if(!entrou(q)||q.headers['sec-fetch-site']==='cross-site')return j(403,{erro:'Abra o estúdio pelo aplicativo ou pelo atalho.',tipo:'entrada'});
 if(q.method==='GET'&&(q.url==='/estado'||q.url==='/estado?sem=conta')){const og=q.headers.origin;if(og&&!HOSTS.some(h=>og===`http://${h}`))return j(403,{erro:'Pedido recusado.'});const e=await estado();if(q.url!=='/estado')for(const k of IASOK){e[k].conta=null;for(const c of e[k].contas)c.conta=null}return j(200,e)}
 if(q.method!=='POST'||!HOSTS.some(h=>q.headers.origin===`http://${h}`)||!/^application\/json/.test(q.headers['content-type']||''))return j(403,{erro:'Pedido recusado.'});
 if(q.url==='/chaves'||q.url==='/sessao'){q.setEncoding('utf8');let c='';for await(const d of q){c+=d;if(c.length>2e5)return j(413,{erro:'Pedido grande demais.'})}try{c=JSON.parse(c)}catch{c=null}
  try{const r=c&&typeof c==='object'?await(q.url==='/chaves'?doCofre(c):daSessao(c)):null;if(!r)return j(400,{erro:'Pedido inválido.'});const {st=200,...o}=r;return j(st,o)}catch{return j(500,{erro:'Não deu para usar o cofre deste computador.'})}}
 if(q.url.startsWith('/instagram/'))return instagram(q,j);
 if(q.url.startsWith('/anuncios/'))return anuncios(q,j);
 q.setEncoding('utf8');let b='';for await(const d of q){b+=d;if(b.length>MAX)return j(413,{erro:'Pedido grande demais.'})} try{b=JSON.parse(b)}catch{return j(400,{erro:'Pedido inválido.'})}
 if(!IASOK.includes(b.ia))return j(400,{erro:'IA desconhecida.'});
 const conta=b.conta===undefined?'computador':b.conta,ch=b.ia+'/'+conta;
 if(q.url==='/conectar/cancela'){fimLogin();return j(200,{ok:true})}
 if(q.url==='/baixar'){baixar(b.ia);return j(200,{ok:true})}
 if(q.url==='/conta/nova'){if(reg[b.ia].length>=MAX_CONTAS)return j(400,{erro:'Chegou ao máximo de contas desta IA.'});const em=typeof b.email==='string'&&/^[A-Za-z0-9._%+][A-Za-z0-9._%+-]{0,63}@[A-Za-z0-9.-]{1,120}$/.test(b.email)?b.email:'',id='c'+(Math.max(1,...reg[b.ia].map(c=>+c.id.slice(1)))+1);
  reg[b.ia].push({id});grava();try{entrar(b.ia,id,{nova:true,email:em})}catch{tira(b.ia,id);return j(502,{erro:'Não deu para abrir a entrada.'})}return j(200,{ok:true,id})}
 if(['/conectar','/conta/sai','/limite'].includes(q.url)&&(typeof conta!=='string'||!idOk(b.ia,conta)))return j(400,{erro:'Conta desconhecida.'});   // em /ia e /imagem a conta é só a preferida
 if(q.url==='/conectar'){try{entrar(b.ia,conta)}catch{return j(502,{erro:'Não deu para abrir a entrada.'})}return j(200,{ok:true})}
 if(q.url==='/conta/sai'){if(conta==='computador')return j(400,{erro:'O estúdio não sai da conta deste computador.'});if(anda.login?.ch===ch)fimLogin();else await sai(b.ia,conta);return j(200,{ok:true})}
 if(q.url==='/limite'){if(medindo||ocupado)return j(200,{limite:reg.limites[ch]||null});medindo=true;try{return j(200,{limite:await medir(b.ia,conta)})}catch{return j(200,{limite:reg.limites[ch]||null})}finally{medindo=false}}   // medir não segura um pedido de verdade: todo pedido já traz o limite
 const V=b.modo==='chave'?noCofre(b):null,ch0=V?.m['chave.'+b.ia];if(b.modo==='chave'&&['/ia','/imagem'].includes(q.url)){if(!V)return j(409,SEM_COFRE);if(!ch0)return j(409,{erro:`Conecte o ${NOME[b.ia]} em Ajustes.`,tipo:'conexao'})}
 if(q.url==='/imagem'){if(b.ia!=='chatgpt'||typeof b.pedido!=='string'||!Object.hasOwn(PEDIDOS,b.pedido)||typeof b.imagem!=='string')return j(400,{erro:'Pedido inválido.'});if(ch0)try{return j(200,{imagem:await imagemChave(ch0,b.pedido,b.imagem,b.tam)})}catch(x){return j(502,{erro:x.message})}if(ocupado)return j(429,{erro:'Já tem um pedido em andamento. Espere terminar.'});
  ocupado=true;const t=Date.now();try{const cs=(await estado()).chatgpt.contas.filter(c=>c.logada),c=ordem('chatgpt',conta,!!b.revezar,cs)[0];if(!c)return j(409,{erro:'Conecte a sua assinatura primeiro.'});j(200,{imagem:await imagem({pedido:b.pedido,img:b.imagem},c.id),segundos:Math.round((Date.now()-t)/100)/10})}catch(x){j(502,{erro:'A IA não devolveu a foto: '+x.message})}finally{ocupado=false}return}
 if(q.url!=='/ia')return j(404,{erro:'Não existe.'});
 if(typeof b.sistema!=='string'||typeof b.texto!=='string'||!b.esquema||typeof b.esquema!=='object')return j(400,{erro:'Pedido incompleto.'});if(ch0)try{return j(200,{saida:await pedeChave(b.ia,ch0,b)})}catch(x){return j(502,{erro:x.message})}
 if(ocupado)return j(429,{erro:'Já tem um pedido em andamento. Espere terminar.'});
 ocupado=true;const t=Date.now();try{j(200,{...await pedeIA(b.ia,b),segundos:Math.round((Date.now()-t)/100)/10})}
 catch(x){j(x.st||502,{erro:x.st?x.message:'A IA não respondeu: '+x.message})}finally{ocupado=false}
});
const LINK_ENTRA=`http://127.0.0.1:${PORTA}/?entrada=${entrada}`, abreNavegador=()=>{if(process.env.MKT_ABRE==='1')try{spawn(WIN?'explorer.exe':process.platform==='darwin'?'/usr/bin/open':'xdg-open',[LINK_ENTRA],{stdio:'ignore',detached:true}).on('error',()=>{}).unref()}catch{}};
// Pelo terminal, um erro ao abrir encerra o programa. O aplicativo instalado importa este arquivo, espera por "pronto" e decide o que mostrar.
export const pronto=new Promise((ok,erro)=>{sv.on('error',e=>{if(APP)return erro(e);const ja=e.code==='EADDRINUSE';console.error(ja?`O sistema já está aberto. Abra este link no navegador:\n${LINK_ENTRA}`:'Não deu para abrir o sistema: '+e.message);if(ja)abreNavegador();setTimeout(()=>process.exit(1),300)});
 sv.listen(PORTA,'127.0.0.1',()=>{if(!APP){console.log(`Estúdio de marketing aberto. Entre por este link (não passe para ninguém):\n${LINK_ENTRA}`);abreNavegador()}ok({porta:PORTA})})});
// Ao fechar o aplicativo: cancela a entrada e o download em andamento e encerra os programas oficiais que ainda estiverem rodando.
export function fechar(){try{fimLogin()}catch{}for(const ia of IASOK)try{anda.baixa[ia]?.p?.abort()}catch{}for(const p of vivos)mata(p);for(const d of [...temps])some(d);sessoes.clear();abertos.clear();try{sv.close()}catch{}}
