// Atualização do aplicativo instalado, sem servidor nosso e sem loja: o aplicativo lê um arquivo público (versao.json), confere a
// assinatura dele com a chave pública que veio no próprio aplicativo, baixa o instalador novo, confere tamanho e sha512 e troca a versão.
// Nada do que a pessoa fez sai do computador: o único pedido é um GET ao endereço de atualizações. Dá para desligar no menu Ajuda.
//
// Confiança: versao.json = {"dados":"<texto JSON>","assinatura":"<base64>"}. A assinatura (Ed25519) é sobre o texto de "dados", byte a byte.
// Sem assinatura válida, nada é baixado. O instalador só é aberto se o sha512 for o que está em "dados". Versão igual ou menor é ignorada.
// O endereço e a chave pública ficam no package.json, em "estudio". Sem os dois, a atualização fica desligada.
import {app,dialog,shell} from 'electron';
import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path'; import {spawn} from 'node:child_process';
import {Readable} from 'node:stream'; import {pipeline} from 'node:stream/promises';

const NOME='Estúdio de Marketing', MAC=process.platform==='darwin', WIN=process.platform==='win32', SIS=MAC?'mac':WIN?'windows':'';
const TESTE=!!process.env.MKT_TESTE;                      // MKT_ATUALIZA_* e MKT_VERSAO só valem nos roteiros de teste
const MAX_MANIFESTO=65536, MAX_INSTALADOR=700e6, CADA=6*3600e3, PRIMEIRA=TESTE?600:25000;
const E={fase:'parado',versao:'',pct:0,erro:'',arquivo:'',sha:'',notas:[],quando:0,aoFechar:false,perguntou:''};   // o que o menu Ajuda mostra
let cfg=null, rodando=null, janelaDe=()=>null, aoMudar=()=>{};
const diz=t=>{if(TESTE)console.log('ATUALIZA '+t)};
const pasta=()=>path.join(app.getPath('userData'),'atualizacao'), arqPref=()=>path.join(app.getPath('userData'),'atualiza.json');
const pref=()=>{try{return {auto:true,...JSON.parse(fs.readFileSync(arqPref(),'utf8'))}}catch{return {auto:true}}};
const gravaPref=p=>{try{fs.writeFileSync(arqPref(),JSON.stringify(p))}catch{}};
const versaoAtual=()=>TESTE&&process.env.MKT_VERSAO||app.getVersion();
const VER=/^\d{1,4}\.\d{1,4}\.\d{1,4}$/, maior=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let k=0;k<3;k++)if(x[k]!==y[k])return x[k]>y[k];return false};

function config(){if(cfg)return cfg;let p={};try{p=JSON.parse(fs.readFileSync(path.join(app.getAppPath(),'package.json'),'utf8')).estudio||{}}catch{}
 let url=String(TESTE&&process.env.MKT_ATUALIZA_URL||p.atualizacoes||''),chave=String(TESTE&&process.env.MKT_ATUALIZA_CHAVE||p.chave||''),pagina=String(p.pagina||url);
 if(url&&!url.endsWith('/'))url+='/';const local=TESTE&&/^http:\/\/127\.0\.0\.1:\d+\//.test(url);
 let pub=null;try{const b=Buffer.from(chave,'base64');if(b.length===32)pub=crypto.createPublicKey({key:Buffer.concat([Buffer.from('302a300506032b6570032100','hex'),b]),format:'der',type:'spki'})}catch{}
 return cfg={url,pub,pagina,local,ligada:!!SIS&&!!pub&&(/^https:\/\/[^/]+\//.test(url)||local)}}
const enderecoOk=u=>{try{const x=new URL(u);return x.protocol==='https:'||(config().local&&x.protocol==='http:'&&x.hostname==='127.0.0.1')}catch{return false}};

// Lê e confere o manifesto. Devolve a versão nova para este sistema, ou null se não há.
async function confere(){const c=config(),r=await fetch(c.url+'versao.json',{cache:'no-store',redirect:'follow',signal:AbortSignal.timeout(20000),headers:{accept:'application/json'}});
 if(!r.ok)throw Error('o endereço de atualizações respondeu '+r.status);const t=await r.text();if(t.length>MAX_MANIFESTO)throw Error('arquivo de versão grande demais');
 let m;try{m=JSON.parse(t)}catch{throw Error('arquivo de versão ilegível')}
 if(typeof m?.dados!=='string'||typeof m.assinatura!=='string'||!/^[A-Za-z0-9+/]{86}==$/.test(m.assinatura))throw Error('arquivo de versão sem assinatura');
 if(!crypto.verify(null,Buffer.from(m.dados,'utf8'),c.pub,Buffer.from(m.assinatura,'base64')))throw Error('a assinatura do arquivo de versão não confere');
 let d;try{d=JSON.parse(m.dados)}catch{throw Error('arquivo de versão ilegível')}
 if(!VER.test(d?.versao||''))throw Error('versão inválida no arquivo');if(!maior(d.versao,versaoAtual()))return null;
 const a=d.arquivos?.[SIS];if(!a)return null;
 const url=enderecoOk(a.url)?a.url:/^[A-Za-z0-9._-]+$/.test(a.url||'')?c.url+a.url:'';
 if(!url||!/^[A-Za-z0-9._-]{1,120}\.(dmg|exe)$/.test(a.nome||'')||a.nome.endsWith(MAC?'.exe':'.dmg')||!Number.isInteger(a.tamanho)||a.tamanho<1e5||a.tamanho>MAX_INSTALADOR||!/^[A-Za-z0-9+/]{86}==$/.test(a.sha512||''))throw Error('instalador descrito de forma inválida');
 return {versao:d.versao,url,nome:a.nome,tamanho:a.tamanho,sha512:a.sha512,notas:(Array.isArray(d.notas)?d.notas:[]).filter(x=>typeof x==='string').slice(0,6).map(x=>x.slice(0,160))}}

const sha512De=f=>new Promise((ok,erro)=>{const h=crypto.createHash('sha512');fs.createReadStream(f).on('data',d=>h.update(d)).on('end',()=>ok(h.digest('base64'))).on('error',erro)});
// Baixa o instalador para a pasta do aplicativo, conferindo tamanho e sha512. Arquivo que não confere é apagado.
async function baixa(v){const dir=pasta(),fim=path.join(dir,v.nome),tmp=fim+'.parcial';fs.mkdirSync(dir,{recursive:true});
 for(const f of fs.readdirSync(dir))if(f!==v.nome&&/\.(dmg|exe|parcial)$/.test(f))fs.rmSync(path.join(dir,f),{force:true});   // sobras de versões antigas
 if(fs.existsSync(fim)&&fs.statSync(fim).size===v.tamanho&&await sha512De(fim)===v.sha512)return fim;                          // já estava baixado
 const r=await fetch(v.url,{redirect:'follow',signal:AbortSignal.timeout(45*60e3)});if(!r.ok||!r.body)throw Error('o instalador respondeu '+r.status);
 const h=crypto.createHash('sha512');let veio=0;const origem=Readable.fromWeb(r.body);
 origem.on('data',d=>{h.update(d);veio+=d.length;if(veio>v.tamanho)origem.destroy(Error('o instalador veio maior que o anunciado'));const p=Math.floor(veio*100/v.tamanho);if(p!==E.pct){E.pct=p;if(p%10===0)aoMudar()}});
 try{await pipeline(origem,fs.createWriteStream(tmp,{mode:0o600}));if(veio!==v.tamanho||h.digest('base64')!==v.sha512)throw Error('o instalador baixado não confere com o anunciado');fs.renameSync(tmp,fim)}
 catch(x){fs.rmSync(tmp,{force:true});throw x}
 if(!WIN)try{fs.chmodSync(fim,0o600)}catch{}return fim}

// No Mac o aplicativo ainda não tem a assinatura paga da Apple, então a troca é feita por um roteiro pequeno, depois que o aplicativo fecha:
// monta o instalador, confere que é o mesmo aplicativo, troca a pasta e abre de novo. Se não der, o instalador é aberto para a pessoa arrastar.
const TROCA=`#!/bin/sh
PID="$1"; DMG="$2"; APP="$3"; ID="$4"; ABRE="$5"; SAI="$6"; SHA="$7"
n=0; while kill -0 "$PID" 2>/dev/null && [ $n -lt 300 ]; do sleep 0.2; n=$((n+1)); done
M=$(mktemp -d /tmp/estudio-atualiza.XXXXXX) || exit 1
ok=0
if [ "$(/usr/bin/shasum -a 512 "$DMG" 2>/dev/null | cut -d' ' -f1)" = "$SHA" ] && hdiutil attach -nobrowse -readonly -noverify -mountpoint "$M" "$DMG" >/dev/null 2>&1; then
  NOVO=$(ls -d "$M"/*.app 2>/dev/null | head -1)
  if [ -n "$NOVO" ] && [ "$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$NOVO/Contents/Info.plist" 2>/dev/null)" = "$ID" ]; then
    T="$APP.novo"; V="$APP.velho"; rm -rf "$T" "$V"
    if ditto "$NOVO" "$T" && mv "$APP" "$V"; then
      if mv "$T" "$APP"; then rm -rf "$V"; ok=1; else mv "$V" "$APP"; fi
    fi
    rm -rf "$T"
  fi
  hdiutil detach "$M" -quiet >/dev/null 2>&1
fi
rmdir "$M" 2>/dev/null
if [ $ok = 1 ]; then rm -f "$DMG"; echo ok > "$SAI"; else echo falhou > "$SAI"; fi
[ "$ABRE" = 1 ] && open "$APP"
exit 0
`;
const appMac=()=>path.resolve(process.execPath,'..','..','..');
function podeTrocarMac(){const a=appMac();if(!app.isPackaged||!a.endsWith('.app')||a.includes('/AppTranslocation/')||a.startsWith('/Volumes/'))return false;try{fs.accessSync(path.dirname(a),fs.constants.W_OK);fs.accessSync(a,fs.constants.W_OK);return true}catch{return false}}
const arqResultado=()=>path.join(pasta(),'resultado.txt');

// Troca a versão. abre=true: abre o estúdio de novo depois. Devolve false quando a troca precisa da mão da pessoa.
// O instalador pode ficar horas esperando na pasta: ele é conferido de novo na hora de usar (e, no Mac, outra vez pelo roteiro, já com o aplicativo fechado).
function confereAgora(f){try{const h=crypto.createHash('sha512'),b=Buffer.alloc(1<<22),d=fs.openSync(f,'r');try{for(let n;(n=fs.readSync(d,b,0,b.length,null))>0;)h.update(b.subarray(0,n))}finally{fs.closeSync(d)}return !!E.sha&&h.digest('base64')===E.sha}catch{return false}}
function aplica(abre){const f=E.arquivo;if(!f||!fs.existsSync(f))return false;if(!confereAgora(f)){fs.rmSync(f,{force:true});Object.assign(E,{fase:'erro',arquivo:'',erro:'o instalador guardado mudou depois de baixado e foi apagado'});diz('erro '+E.erro);aoMudar();return false}
 if(WIN){if(!app.isPackaged)return false;spawn(f,['--updated','/S',...(abre?['--force-run']:[])],{detached:true,stdio:'ignore',windowsHide:true}).unref();return true}
 if(!MAC||!podeTrocarMac())return false;
 const sh=path.join(pasta(),'troca.sh');fs.writeFileSync(sh,TROCA,{mode:0o700});fs.rmSync(arqResultado(),{force:true});
 spawn('/bin/sh',[sh,String(process.pid),f,appMac(),'br.com.dataceler.estudio-marketing',abre?'1':'0',arqResultado(),Buffer.from(E.sha,'base64').toString('hex')],{detached:true,stdio:'ignore',cwd:'/'}).unref();return true}

async function oferece(manual){if(E.fase!=='pronta'||(!manual&&E.perguntou===E.versao))return;E.perguntou=E.versao;const j=janelaDe();
 const resp=TESTE?({agora:0,fechar:1}[process.env.MKT_ATUALIZA_RESP]??2):(await dialog.showMessageBox(...(j?[j]:[]),{type:'info',title:NOME,buttons:['Atualizar agora','Atualizar quando eu fechar','Depois'],defaultId:0,cancelId:2,
  message:`A versão ${E.versao} do estúdio está pronta.`,detail:(E.notas.length?E.notas.map(n=>'• '+n).join('\n')+'\n\n':'')+'A atualização não mexe nos seus imóveis, peças nem contas.'})).response;
 diz('resposta '+resp);
 if(resp===1){E.aoFechar=true;return aoMudar()}if(resp!==0)return;
 if(aplica(!(TESTE&&process.env.MKT_ATUALIZA_SEM_ABRIR))){diz('aplicando');return app.quit()}   // no roteiro de teste, quem abre de novo é o roteiro
 if(!E.arquivo){E.perguntou='';return}                             // o instalador guardado não conferiu: a próxima busca baixa de novo
 if(MAC){if(!TESTE){shell.openPath(E.arquivo);dialog.showMessageBox(...(j?[j]:[]),{type:'info',title:NOME,message:'Arraste o Estúdio de Marketing para a pasta Aplicativos',detail:'O instalador da versão nova foi aberto. Arraste o estúdio para Aplicativos, aceite substituir o anterior e abra de novo. Os seus dados continuam no lugar.'})}diz('manual')}}

// Um ciclo: confere, baixa e oferece. manual=true é quando a pessoa pediu pelo menu, e aí toda resposta vira uma janela.
export function buscar(manual=false){if(rodando)return rodando;const c=config();
 const fala=(message,detail)=>{if(manual&&!TESTE){const j=janelaDe();dialog.showMessageBox(...(j?[j]:[]),{type:'info',title:NOME,message,detail})}};
 if(!c.ligada){diz('desligada');fala('Este estúdio não busca atualização sozinho.',c.pagina?'Baixe a versão nova pela página do estúdio: '+c.pagina:'Baixe a versão nova pelo mesmo lugar onde você baixou esta.');return Promise.resolve()}
 if(E.fase==='pronta'){return oferece(manual)}
 return rodando=(async()=>{try{E.fase='conferindo';E.erro='';aoMudar();const v=await confere();E.quando=Date.now();
   if(!v){E.fase='atual';diz('atual '+versaoAtual());aoMudar();return fala(`Você já está na versão mais recente (${versaoAtual()}).`)}
   Object.assign(E,{fase:'baixando',versao:v.versao,pct:0,notas:v.notas});diz('baixando '+v.versao);aoMudar();E.arquivo=await baixa(v);E.sha=v.sha512;E.fase='pronta';diz('pronta '+v.versao);aoMudar();await oferece(manual)}
  catch(x){E.fase='erro';E.erro=String(x?.name==='TimeoutError'||x?.cause?'sem resposta do endereço de atualizações':x?.message||x).slice(0,200);diz('erro '+E.erro);aoMudar();fala('Não deu para buscar a atualização.',E.erro+'. Confira a internet e tente de novo.')}
  finally{rodando=null}})()}

// Itens do menu Ajuda. A linha de situação não faz nada ao clicar: só conta em que pé está.
export function itensMenu(){const c=config(),p=pref();if(!c.ligada)return [];
 const sit={conferindo:'Buscando atualização',baixando:`Baixando a versão ${E.versao}, ${E.pct}%`,pronta:`Versão ${E.versao} pronta para instalar`,atual:`Versão ${versaoAtual()}: é a mais recente`,erro:'Não deu para buscar atualização'}[E.fase]||`Versão ${versaoAtual()}`;
 return [{type:'separator'},{label:sit,enabled:false},{label:E.fase==='pronta'?'Instalar a atualização':'Buscar atualização',enabled:E.fase!=='conferindo'&&E.fase!=='baixando',click:()=>buscar(true)},
  {label:'Atualizar sozinho',type:'checkbox',checked:p.auto!==false,click:m=>{gravaPref({...pref(),auto:m.checked});if(m.checked)buscar(false)}}]}

// Chamado quando o aplicativo abre. janela(): a janela atual, para as perguntas saírem presas a ela. mudou(): refaz o menu.
export function inicia({janela,mudou}={}){janelaDe=janela||janelaDe;aoMudar=mudou||aoMudar;if(!config().ligada)return diz('desligada');
 try{const r=fs.readFileSync(arqResultado(),'utf8').trim();fs.rmSync(arqResultado(),{force:true});diz('troca '+r);
  if(r==='falhou'&&!TESTE)setTimeout(()=>dialog.showMessageBox({type:'warning',title:NOME,message:'Não deu para trocar a versão sozinho.',detail:'O estúdio continua funcionando na versão anterior. Para atualizar, baixe o instalador pela página do estúdio'+(config().pagina?': '+config().pagina:'.')}),3000)}catch{}
 const vez=()=>{if(pref().auto!==false)buscar(false)};setTimeout(vez,PRIMEIRA).unref?.();setInterval(vez,CADA).unref?.()}
// Ao encerrar: se a pessoa escolheu "quando eu fechar", a troca acontece agora, sem abrir de novo.
export function aoEncerrar(){if(E.fase==='pronta'&&E.aoFechar){E.aoFechar=false;if(aplica(false))diz('aplicando ao fechar')}}
