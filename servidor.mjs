// Programa local do Sistema de Marketing Imobiliário.
// Serve o aplicativo nesta máquina e liga a assinatura da própria pessoa: chama o Claude Code ou o
// Codex ORIGINAL já instalado, com o login que ela fez no programa oficial. Não lê nem guarda credencial.
import http from 'node:http'; import {spawn} from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const PORTA=+(process.env.PORTA||5191), AQUI=import.meta.dirname, HOSTS=[`127.0.0.1:${PORTA}`,`localhost:${PORTA}`], MAX=12e6;
const env=Object.fromEntries(['HOME','PATH','USER','LANG','TMPDIR','SHELL'].filter(k=>process.env[k]).map(k=>[k,process.env[k]])); // sem chave de API: só a assinatura
env.PATH=[path.join(os.homedir(),'.local','bin'),env.PATH||''].filter(Boolean).join(path.delimiter); // os instaladores oficiais põem o programa aqui
const vazio=()=>fs.mkdtempSync(path.join(os.tmpdir(),'mkt-'));
function rodar(cmd,args,{entrada='',cwd=os.homedir(),limite=180000}={}){return new Promise(ok=>{const p=spawn(cmd,args,{env,cwd});let o='',e='';const t=setTimeout(()=>p.kill('SIGTERM'),limite);
 p.stdout.on('data',d=>o+=d);p.stderr.on('data',d=>e+=d);p.on('error',x=>{clearTimeout(t);ok({c:-1,o,e:String(x.message)})});p.on('close',c=>{clearTimeout(t);ok({c,o,e})});p.stdin.on('error',()=>{});p.stdin.end(entrada)})}
/* Conexão pela assinatura, no molde de um gerenciador de provedores: o programa oficial é baixado por um clique,
   a entrada acontece no navegador da pessoa e esta tela só acompanha. Nenhuma senha ou chave passa por aqui. */
const PROG={claude:'claude',chatgpt:'codex'}, IASOK=['claude','chatgpt'];
const BAIXA={claude:process.env.MKT_BAIXA_CLAUDE||'curl -fsSL https://claude.ai/install.sh | bash',chatgpt:process.env.MKT_BAIXA_CHATGPT||'curl -fsSL https://chatgpt.com/codex/install.sh | sh'}; // instaladores oficiais, das páginas de instalação de cada um
const anda={login:null,baixa:{}};   // login: {ia,p,link}; baixa[ia]: {p} enquanto baixa, {erro} se falhou
let estMem=null,estT=0,verMem=null,verT=0;
async function versoes(){if(verMem&&Date.now()-verT<60000)return verMem;const [a,b]=await Promise.all([rodar('claude',['--version'],{limite:8000}),rodar('codex',['--version'],{limite:8000})]),v=r=>r.c===0?(/\d+\.\d+\.\d+/.exec(r.o)||[''])[0]:'';verT=Date.now();return verMem={claude:v(a),chatgpt:v(b)}}
const vivo=e=>Object.fromEntries(IASOK.map(k=>[k,{...e[k],entrando:anda.login?.ia===k,link:anda.login?.ia===k?anda.login.link:null,baixando:!!anda.baixa[k]?.p,erroBaixa:anda.baixa[k]?.erro||null}]));
async function estado(novo){if(!novo&&estMem&&Date.now()-estT<(anda.login?1500:5000))return vivo(estMem);const [a,b,v]=await Promise.all([rodar('claude',['auth','status','--json'],{limite:15000}),rodar('codex',['login','status'],{limite:15000}),versoes()]);
 let c={};try{c=JSON.parse(a.o)}catch{} const t=b.o+b.e,la=!!c.loggedIn&&c.authMethod==='claude.ai',lb=/using ChatGPT/i.test(t);
 estT=Date.now();estMem={claude:{instalado:a.c!==-1,assinatura:la,plano:c.subscriptionType||null,conta:la&&typeof c.email==='string'?c.email.slice(0,120):null,versao:v.claude},chatgpt:{instalado:b.c!==-1,assinatura:lb,plano:lb?'ChatGPT':null,conta:null,versao:v.chatgpt}};return vivo(estMem)}
const fimLogin=()=>{const L=anda.login;anda.login=null;estMem=null;if(L)try{L.p.kill('SIGTERM')}catch{}};
const LINK=/https:\/\/(?:claude\.ai|claude\.com|platform\.claude\.com|auth\.openai\.com|chatgpt\.com)\/[^\s"'<>\x1b]+/;
function entrar(ia){fimLogin();const p=spawn(PROG[ia],ia==='claude'?['auth','login','--claudeai']:['login'],{env,stdio:['ignore','pipe','pipe']}),L=anda.login={ia,p,link:null};
 const le=d=>{const m=LINK.exec(String(d));if(m&&!L.link&&/redirect_uri=http%3A%2F%2F(?:localhost|127\.0\.0\.1)/i.test(m[0]))L.link=m[0]}; // só o endereço que volta sozinho para este computador
 p.stdout.on('data',le);p.stderr.on('data',le);const fim=()=>{if(anda.login===L){anda.login=null;estMem=null}};p.on('error',fim);p.on('close',fim);setTimeout(()=>{if(anda.login===L)fimLogin()},300000).unref()}
function baixar(ia){if(anda.baixa[ia]?.p)return;const p=spawn('/bin/sh',['-c',BAIXA[ia]],{env,cwd:os.homedir(),stdio:'ignore'});anda.baixa[ia]={p};const t=setTimeout(()=>{try{p.kill('SIGTERM')}catch{}},600000);t.unref();
 const fim=async()=>{clearTimeout(t);verMem=estMem=null;anda.baixa[ia]={};const e=await estado(true);if(!e[ia].instalado)anda.baixa[ia]={erro:'Não deu para baixar o programa. Confira a internet e tente de novo.'}};p.on('error',fim);p.on('close',fim)}
// grava as imagens (data URI JPEG ou PNG) na pasta temporária e devolve os nomes
const lidas=L=>(Array.isArray(L)?L:[]).slice(0,12).map(u=>{const m=typeof u==='string'&&/^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(u);if(!m)throw Error('Imagem inválida.');return {tipo:m[1],dado:m[2]}});
function imagens(cwd,L){return lidas(L).map((x,k)=>{const n=`foto-${k+1}.${x.tipo==='png'?'png':'jpg'}`;fs.writeFileSync(path.join(cwd,n),Buffer.from(x.dado,'base64'));return n})}
// O Claude Code roda sem nenhuma ferramenta: as fotos vão dentro do pedido, então ele não lê arquivo da máquina.
const MODELOS_PLANO=['opus','sonnet','haiku'];
async function claude({sistema,texto,esquema,imgs,modelo}){const cwd=vazio();try{const L=lidas(imgs),msg={type:'user',message:{role:'user',content:[...L.map(x=>({type:'image',source:{type:'base64',media_type:'image/'+x.tipo,data:x.dado}})),{type:'text',text:texto}]}};
 const r=await rodar('claude',['-p','--input-format','stream-json','--output-format','stream-json','--verbose','--json-schema',JSON.stringify(esquema),'--system-prompt',sistema,'--model',MODELOS_PLANO.includes(modelo)?modelo:'sonnet','--tools','','--setting-sources','','--strict-mcp-config','--disable-slash-commands','--no-session-persistence'],{entrada:JSON.stringify(msg)+'\n',cwd});
 let j=null;for(const l of r.o.split('\n')){try{const x=JSON.parse(l);if(x.type==='result')j=x}catch{}} if(!j)throw Error((r.e||r.o||'sem resposta').slice(0,300));if(j.is_error)throw Error(String(j.result).slice(0,300));
 return {saida:j.structured_output??JSON.parse(j.result),modelo:Object.keys(j.modelUsage||{}).join(', ')}}finally{fs.rmSync(cwd,{recursive:true,force:true})}}
async function chatgpt({sistema,texto,esquema,imgs}){const cwd=vazio();try{const nomes=imagens(cwd,imgs);fs.writeFileSync(path.join(cwd,'e.json'),JSON.stringify(esquema));const s=path.join(cwd,'s.json');
 const r=await rodar('codex',['exec','--skip-git-repo-check','--ephemeral','--ignore-user-config','-s','read-only',...nomes.flatMap(n=>['-i',path.join(cwd,n)]),'--output-schema',path.join(cwd,'e.json'),'-o',s,'-'],{entrada:`${sistema}\n\nResponda sem usar ferramentas.\n\n${texto}`,cwd});
 if(!fs.existsSync(s))throw Error((r.e||r.o).slice(-300));return {saida:JSON.parse(fs.readFileSync(s,'utf8')),modelo:(r.e.match(/^model: (.+)$/m)||[])[1]||'padrão do Codex'}}finally{fs.rmSync(cwd,{recursive:true,force:true})}}
const PEDIDOS={ceu:'Edite a foto anexada (foto-1, nesta pasta): troque apenas o céu por um céu azul limpo de dia claro. Não altere o imóvel, as árvores, os móveis, as pessoas nem o enquadramento, e não acrescente nem tire nenhum objeto. Use a sua ferramenta de edição de imagem. Salve o resultado como saida.png nesta pasta. Se você não tiver ferramenta de imagem, responda apenas: SEM FERRAMENTA DE IMAGEM. Não use Python nem filtros de cor para simular.'};
async function imagem({pedido,img}){const cwd=vazio();try{imagens(cwd,[img]);const r=await rodar('codex',['exec','--skip-git-repo-check','--ephemeral','--ignore-user-config','-s','workspace-write','-i',path.join(cwd,fs.readdirSync(cwd)[0]),'-'],{entrada:PEDIDOS[pedido],cwd,limite:280000});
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
let ocupado=false;
const SEG={'x-content-type-options':'nosniff','x-frame-options':'DENY','referrer-policy':'no-referrer','content-security-policy':"default-src 'self' 'unsafe-inline' data: blob:; connect-src 'self' data: blob: https://api.anthropic.com https://api.openai.com; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
const sv=http.createServer(async(q,s)=>{const j=(c,o)=>{s.writeHead(c,{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...SEG});s.end(JSON.stringify(o))};
 if(!HOSTS.includes(q.headers.host))return j(403,{erro:'Só responde nesta máquina.'});
 if(q.method==='GET'&&(q.url==='/'||q.url.startsWith('/?'))){s.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store',...SEG});return fs.createReadStream(path.join(AQUI,'estudio.html')).pipe(s)}
 if(q.method==='GET'&&q.url==='/estado'){const og=q.headers.origin;if(og&&!HOSTS.some(h=>og===`http://${h}`))return j(403,{erro:'Pedido recusado.'});return j(200,await estado())}
 if(q.method!=='POST'||!HOSTS.some(h=>q.headers.origin===`http://${h}`)||!/^application\/json/.test(q.headers['content-type']||''))return j(403,{erro:'Pedido recusado.'});
 if(q.url.startsWith('/instagram/'))return instagram(q,j);
 q.setEncoding('utf8');let b='';for await(const d of q){b+=d;if(b.length>MAX)return j(413,{erro:'Pedido grande demais.'})} try{b=JSON.parse(b)}catch{return j(400,{erro:'Pedido inválido.'})}
 if(!['claude','chatgpt'].includes(b.ia))return j(400,{erro:'IA desconhecida.'});
 if(q.url==='/conectar'){entrar(b.ia);return j(200,{ok:true})}
 if(q.url==='/conectar/cancela'){fimLogin();return j(200,{ok:true})}
 if(q.url==='/baixar'){baixar(b.ia);return j(200,{ok:true})}
 if(q.url==='/imagem'){if(b.ia!=='chatgpt'||typeof b.pedido!=='string'||!Object.hasOwn(PEDIDOS,b.pedido)||typeof b.imagem!=='string')return j(400,{erro:'Pedido inválido.'});if(ocupado)return j(429,{erro:'Já tem um pedido em andamento. Espere terminar.'});
  ocupado=true;const t=Date.now();try{const e=await estado(true);if(!e.chatgpt.assinatura)return j(409,{erro:'Conecte a sua assinatura primeiro.'});j(200,{imagem:await imagem({pedido:b.pedido,img:b.imagem}),segundos:Math.round((Date.now()-t)/100)/10})}catch(x){j(502,{erro:'A IA não devolveu a foto: '+x.message})}finally{ocupado=false}return}
 if(q.url!=='/ia')return j(404,{erro:'Não existe.'});
 if(typeof b.sistema!=='string'||typeof b.texto!=='string'||!b.esquema||typeof b.esquema!=='object')return j(400,{erro:'Pedido incompleto.'});
 if(ocupado)return j(429,{erro:'Já tem um pedido em andamento. Espere terminar.'});
 ocupado=true;const t=Date.now();try{const e=await estado(true);if(!e[b.ia].assinatura)return j(409,{erro:'Conecte a sua assinatura primeiro.'});
  const r=await(b.ia==='claude'?claude:chatgpt)({sistema:b.sistema,texto:b.texto,esquema:b.esquema,imgs:b.imagens,modelo:b.modelo});j(200,{...r,plano:e[b.ia].plano,segundos:Math.round((Date.now()-t)/100)/10})}
 catch(x){j(502,{erro:'A IA não respondeu: '+x.message})}finally{ocupado=false}
});
sv.on('error',e=>{console.error(e.code==='EADDRINUSE'?`O sistema já está aberto. Abra http://127.0.0.1:${PORTA} no navegador.`:'Não deu para abrir o sistema: '+e.message);process.exit(1)});
sv.listen(PORTA,'127.0.0.1',()=>console.log(`Sistema de Marketing Imobiliário aberto em http://127.0.0.1:${PORTA}`));
