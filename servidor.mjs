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
const vazio=()=>fs.mkdtempSync(path.join(os.tmpdir(),'mkt-'));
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
  if(!ehArq(path.join(tmp,...(ia==='claude'?['claude'+EXE]:['bin','codex'+EXE]))))throw Error('o pacote veio sem o programa');
  for(let n=0;;n++){try{fs.rmSync(final,{recursive:true,force:true});fs.renameSync(tmp,final);break}catch(x){if(n>4)throw x;await new Promise(r=>setTimeout(r,400))}}}finally{fs.rmSync(tmp,{recursive:true,force:true})}}
function baixar(ia){if(anda.baixa[ia]?.p)return;const proprio=process.env['MKT_BAIXA_'+ia.toUpperCase()],ctl=new AbortController(),st=anda.baixa[ia]={p:ctl,pct:0},t=setTimeout(()=>ctl.abort(),900000);t.unref();   // MKT_BAIXA_*: só os roteiros de teste, que trocam o download por um comando
 const feito=proprio?new Promise(ok=>{const p=spawn('/bin/sh',['-c',proprio],{env,cwd:os.homedir(),stdio:'ignore'});p.on('error',ok);p.on('close',ok);ctl.signal.addEventListener('abort',()=>mata(p))}):baixa(ia,st,ctl.signal).catch(()=>{});
 feito.then(async()=>{clearTimeout(t);verMem=null;infoMem.clear();achados.clear();anda.baixa[ia]={};const e=await estado(true);if(!e[ia].instalado)anda.baixa[ia]={erro:'Não deu para baixar o programa. Confira a internet e tente de novo.'}})}
// grava as imagens (data URI JPEG ou PNG) na pasta temporária e devolve os nomes
const lidas=L=>(Array.isArray(L)?L:[]).slice(0,12).map(u=>{const m=typeof u==='string'&&/^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(u);if(!m)throw Error('Imagem inválida.');return {tipo:m[1],dado:m[2]}});
function imagens(cwd,L){return lidas(L).map((x,k)=>{const n=`foto-${k+1}.${x.tipo==='png'?'png':'jpg'}`;fs.writeFileSync(path.join(cwd,n),Buffer.from(x.dado,'base64'));return n})}
// O Claude Code roda sem nenhuma ferramenta: as fotos vão dentro do pedido, então ele não lê arquivo da máquina.
const MODELOS_PLANO=['opus','sonnet','haiku'], SEM_LIMITE=/usage limit|rate limit|limit reached|out of (?:extra )?usage|hit your limit/i;
const semLimite=(msg,volta)=>{const e=Error(msg);e.limite=true;e.volta=volta||0;return e};
const BASE_CLAUDE=['--output-format','stream-json','--verbose','--tools','','--setting-sources','','--strict-mcp-config','--disable-slash-commands','--no-session-persistence'];
async function claude({sistema,texto,esquema,imgs,modelo},id){const cwd=vazio();try{const L=lidas(imgs),msg={type:'user',message:{role:'user',content:[...L.map(x=>({type:'image',source:{type:'base64',media_type:'image/'+x.tipo,data:x.dado}})),{type:'text',text:texto}]}};
 const r=await rodar('claude',['-p','--input-format','stream-json',...BASE_CLAUDE,'--json-schema',JSON.stringify(esquema),'--system-prompt',sistema,'--model',MODELOS_PLANO.includes(modelo)?modelo:'sonnet'],{entrada:JSON.stringify(msg)+'\n',cwd,amb:ambDe('claude',id)});
 const {j,lim}=fluxoClaude(r.o,id);if(!j)throw Error((r.e||r.o||'sem resposta').slice(0,300));
 if(j.is_error){if(lim?.status==='rejected'||SEM_LIMITE.test(String(j.result)))throw semLimite('Esta conta do Claude chegou no limite do plano.',(lim?.resetsAt||0)*1000);throw Error(String(j.result).slice(0,300))}
 return {saida:j.structured_output??JSON.parse(j.result),modelo:Object.keys(j.modelUsage||{}).join(', ')}}finally{fs.rmSync(cwd,{recursive:true,force:true})}}
async function chatgpt({sistema,texto,esquema,imgs},id){const cwd=vazio(),ch='chatgpt/'+id;try{const nomes=imagens(cwd,imgs);fs.writeFileSync(path.join(cwd,'e.json'),JSON.stringify(esquema));const s=path.join(cwd,'s.json');
 const r=await rodar('codex',['exec','--skip-git-repo-check','--ephemeral','--ignore-user-config','-s','read-only',...nomes.flatMap(n=>['-i',path.join(cwd,n)]),'--output-schema',path.join(cwd,'e.json'),'-o',s,'-'],{entrada:`${sistema}\n\nResponda sem usar ferramentas.\n\n${texto}`,cwd,amb:ambDe('chatgpt',id)});
 if(!fs.existsSync(s)){const t=r.e||r.o;await infoConta('chatgpt',id,true);const L=reg.limites[ch];if(L?.cheio||SEM_LIMITE.test(t))throw semLimite('Esta conta do ChatGPT chegou no limite do plano.',L?.curto?.pct>=PERTO?L.curto.volta:L?.semana?.pct>=PERTO?L.semana.volta:0);throw Error(t.slice(-300))}
 infoConta('chatgpt',id,true).catch(()=>{});   // relê o limite depois do pedido, sem segurar a resposta
 return {saida:JSON.parse(fs.readFileSync(s,'utf8')),modelo:(r.e.match(/^model: (.+)$/m)||[])[1]||'padrão do Codex'}}finally{fs.rmSync(cwd,{recursive:true,force:true})}}
// Mede o limite agora. No ChatGPT é uma pergunta ao programa; no Claude é um pedido mínimo, porque ele só informa o limite junto de uma resposta.
async function medir(ia,id){const ch=ia+'/'+id;if(ia==='chatgpt'){await infoConta(ia,id,true);return reg.limites[ch]||null}
 const cwd=vazio();try{const r=await rodar('claude',['-p',...BASE_CLAUDE,'--model','haiku','Responda só: ok'],{cwd,limite:60000,amb:ambDe(ia,id)});fluxoClaude(r.o,id);return reg.limites[ch]||null}finally{fs.rmSync(cwd,{recursive:true,force:true})}}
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
const PEDIDOS=Object.fromEntries(Object.entries({ceu:'troque apenas o céu por um céu azul limpo de dia claro. Não altere o imóvel, as árvores, os móveis, as pessoas nem o enquadramento, e não acrescente nem tire nenhum objeto.',luz:'trate a foto como um fotógrafo de imóveis faria: corrija a exposição, clareie as sombras, recupere as janelas estouradas, acerte o balanço de branco e deixe as cores naturais. Não acrescente, não tire e não mude de lugar nenhum objeto, móvel, parede, piso, janela ou vista, e mantenha o enquadramento.',arruma:'tire apenas a bagunça solta, como roupas, louça, sacolas, fios, lixo, brinquedos e objetos pessoais espalhados. Mantenha exatamente os móveis, os eletrodomésticos, as paredes, o piso, as janelas, a iluminação e o enquadramento. Não acrescente nada.',mobilia:'o ambiente está vazio. Coloque móveis e decoração simples e atuais, na escala certa para o cômodo, como uma ambientação de anúncio. Não altere paredes, piso, teto, portas, janelas, a vista nem o tamanho do cômodo, e mantenha o enquadramento.'}).map(([k,t])=>[k,PED_INI+t+' '+PED_FIM]));
async function imagem({pedido,img},id){const cwd=vazio();try{imagens(cwd,[img]);const r=await rodar('codex',['exec','--skip-git-repo-check','--ephemeral','--ignore-user-config','-s','workspace-write','-i',path.join(cwd,fs.readdirSync(cwd)[0]),'-'],{entrada:PEDIDOS[pedido],cwd,limite:280000,amb:ambDe('chatgpt',id)});
 const s=path.join(cwd,'saida.png');if(!fs.existsSync(s))throw Error(/SEM FERRAMENTA/.test(r.o)?'O seu ChatGPT não tem edição de imagem por aqui.':(r.e||r.o).slice(-200));return 'data:image/png;base64,'+fs.readFileSync(s).toString('base64')}finally{fs.rmSync(cwd,{recursive:true,force:true})}}
/* ---------- Instagram: publica na conta da própria pessoa, com a chave que ela gerou no painel da Meta ----------
   A chave chega do navegador a cada pedido, é usada na hora e esquecida: não vai para disco, para log nem para endereço (segue no cabeçalho).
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
 const j=await r.json().catch(()=>({}));if(!r.ok||j.error)throw igErro(r.status,j.error);return j}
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
async function igCria({chave,tipo,conta,legenda,ia}){igTipo(tipo);igId(conta);if(!IG_TIPOS_ENVIO.includes(tipo))throw new ErroIG('A Meta só aceita vídeo enviado do computador com a chave do login unificado ou do Facebook. Gere a chave pelo passo a passo de Ajustes.','tipo',400);
 if(typeof legenda!=='string'||legenda.length>2200)throw new ErroIG('A legenda passou do limite do Instagram: 2.200 letras, 30 hashtags e 20 marcações de perfil.','legenda',400);
 const j=await igGrafo(tipo,chave,'POST','/'+conta+'/media',{media_type:'REELS',upload_type:'resumable',caption:legenda,...(ia===true?{is_ai_generated:true}:{})});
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
const IG_ROTAS={conta:igContas,teste:igTeste,cria:igCria,envia:igEnvia,estado:igEstado,publica:igPublica};
async function instagram(q,j){const nome=q.url.slice('/instagram/'.length),rota=Object.hasOwn(IG_ROTAS,nome)&&IG_ROTAS[nome];if(!rota)return j(404,{erro:'Não existe.'});
 const lim=nome==='envia'?MAX_IG:1e5;q.setEncoding('utf8');let b='';for await(const d of q){b+=d;if(b.length>lim)return j(413,{erro:nome==='envia'?`O vídeo passou de ${IG_MAX_MB} MB, o limite deste envio. Baixe o arquivo e publique pelo aplicativo do Instagram.`:'Pedido grande demais.',tipo:'tamanho'})}
 try{b=JSON.parse(b)}catch{return j(400,{erro:'Pedido inválido.'})}
 const ch=b&&b.chave;if(typeof ch!=='string'||!/^[\x21-\x7e]{20,1000}$/.test(ch))return j(400,{erro:'Cole a chave inteira, sem espaços nem quebras de linha.',tipo:'chave'});
 try{j(200,await rota(b))}catch(x){const e=x instanceof ErroIG?x:new ErroIG('O programa do sistema não conseguiu concluir o pedido ao Instagram.','interno',500);j(e.st,{erro:e.message.split(ch).join('[chave]'),tipo:e.tipo})}}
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
const SEG={'x-content-type-options':'nosniff','x-frame-options':'DENY','referrer-policy':'no-referrer','content-security-policy':"default-src 'self' 'unsafe-inline' data: blob:; connect-src 'self' data: blob: https://api.anthropic.com https://api.openai.com; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
const sv=http.createServer(async(q,s)=>{const j=(c,o)=>{s.writeHead(c,{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...SEG});s.end(JSON.stringify(o))};
 if(!HOSTS.includes(q.headers.host))return j(403,{erro:'Só responde nesta máquina.'});
 if(q.method==='GET'&&(q.url==='/'||q.url.startsWith('/?'))){s.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store',...SEG});return fs.createReadStream(path.join(AQUI,'estudio.html')).pipe(s)}
 if(q.method==='GET'&&q.url==='/estado'){const og=q.headers.origin;if(og&&!HOSTS.some(h=>og===`http://${h}`))return j(403,{erro:'Pedido recusado.'});return j(200,await estado())}
 if(q.method!=='POST'||!HOSTS.some(h=>q.headers.origin===`http://${h}`)||!/^application\/json/.test(q.headers['content-type']||''))return j(403,{erro:'Pedido recusado.'});
 if(q.url.startsWith('/instagram/'))return instagram(q,j);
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
 if(q.url==='/imagem'){if(b.ia!=='chatgpt'||typeof b.pedido!=='string'||!Object.hasOwn(PEDIDOS,b.pedido)||typeof b.imagem!=='string')return j(400,{erro:'Pedido inválido.'});if(ocupado)return j(429,{erro:'Já tem um pedido em andamento. Espere terminar.'});
  ocupado=true;const t=Date.now();try{const cs=(await estado()).chatgpt.contas.filter(c=>c.logada),c=ordem('chatgpt',conta,!!b.revezar,cs)[0];if(!c)return j(409,{erro:'Conecte a sua assinatura primeiro.'});j(200,{imagem:await imagem({pedido:b.pedido,img:b.imagem},c.id),segundos:Math.round((Date.now()-t)/100)/10})}catch(x){j(502,{erro:'A IA não devolveu a foto: '+x.message})}finally{ocupado=false}return}
 if(q.url!=='/ia')return j(404,{erro:'Não existe.'});
 if(typeof b.sistema!=='string'||typeof b.texto!=='string'||!b.esquema||typeof b.esquema!=='object')return j(400,{erro:'Pedido incompleto.'});
 if(ocupado)return j(429,{erro:'Já tem um pedido em andamento. Espere terminar.'});
 ocupado=true;const t=Date.now();try{j(200,{...await pedeIA(b.ia,b),segundos:Math.round((Date.now()-t)/100)/10})}
 catch(x){j(x.st||502,{erro:x.st?x.message:'A IA não respondeu: '+x.message})}finally{ocupado=false}
});
// Pelo terminal, um erro ao abrir encerra o programa. O aplicativo instalado importa este arquivo, espera por "pronto" e decide o que mostrar.
export const pronto=new Promise((ok,erro)=>{sv.on('error',e=>{if(APP)return erro(e);console.error(e.code==='EADDRINUSE'?`O sistema já está aberto. Abra http://127.0.0.1:${PORTA} no navegador.`:'Não deu para abrir o sistema: '+e.message);process.exit(1)});
 sv.listen(PORTA,'127.0.0.1',()=>{if(!APP)console.log(`Estúdio de marketing aberto em http://127.0.0.1:${PORTA}`);ok({porta:PORTA})})});
// Ao fechar o aplicativo: cancela a entrada e o download em andamento e encerra os programas oficiais que ainda estiverem rodando.
export function fechar(){try{fimLogin()}catch{}for(const ia of IASOK)try{anda.baixa[ia]?.p?.abort()}catch{}for(const p of vivos)mata(p);try{sv.close()}catch{}}
