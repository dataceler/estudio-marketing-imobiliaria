// Casca do aplicativo instalado (Mac e Windows). Liga o programa local dentro do próprio aplicativo e mostra o estúdio numa janela.
// A tela não ganha nenhum poder a mais: continua sendo a mesma página, sem acesso a arquivos nem a comandos do computador.
import {app,BrowserWindow,Menu,shell,dialog,session,nativeTheme,powerSaveBlocker,safeStorage} from 'electron';
import path from 'node:path'; import fs from 'node:fs'; import os from 'node:os'; import crypto from 'node:crypto';
import * as atualiza from './atualiza.mjs';
const NOME='Estúdio de Marketing', MAC=process.platform==='darwin';
// O nome dos arquivos do programa fica sem acento (com acento, o aplicativo empacotado no Mac fecha ao abrir). O nome com acento é o que a pessoa vê.
if(!app.requestSingleInstanceLock()){app.quit();process.exit(0)}   // um estúdio aberto por vez: os dados e a porta são os mesmos
const TESTE=!!process.env.MKT_TESTE;
// Aberto com a porta de depuração ligada, outro programa leria a tela e as chaves. No aplicativo instalado isso não abre.
if(app.isPackaged&&!TESTE&&['remote-debugging-port','remote-debugging-pipe','ignore-certificate-errors','disable-web-security'].some(x=>app.commandLine.hasSwitch(x))){app.quit();process.exit(1)}
if(TESTE)app.commandLine.appendSwitch('use-mock-keychain');         // o roteiro de teste não mexe nas Chaves do Mac da pessoa
process.env.MKT_APP='1';                                           // avisa o programa local que não há terminal por trás
let janela=null, origem='', entrada='', servidor=null, saindo=false, acordado=null;
// A automação de comentários roda na própria tela, de minuto em minuto: enquanto ela está ligada, a tela precisa continuar viva.
const respondendo=j=>j.webContents.executeJavaScript("typeof auLigada==='function'&&auLigada()",true).then(Boolean,()=>false);

const arqJanela=()=>path.join(app.getPath('userData'),'janela.json');
const tamanho=()=>{try{const m=JSON.parse(fs.readFileSync(arqJanela(),'utf8'));if(m.width>=380&&m.height>=560&&m.width<9000&&m.height<9000)return m}catch{}return {width:1360,height:900,cheia:false}};
const web=u=>/^https:\/\//i.test(u);
// MKT_TESTE e MKT_DOWNLOADS só existem para o roteiro de teste (testes/app6.py): não abrir o navegador de verdade nem gravar na pasta Downloads da pessoa.
const fora=u=>{if(process.env.MKT_TESTE)console.log('ABRIRIA '+u);else shell.openExternal(u)}, downloads=()=>process.env.MKT_DOWNLOADS||app.getPath('downloads');

// A aparência escolhida na tela (claro, escuro ou igual ao computador) vale também para a moldura da janela, os menus e a cor de abertura.
const TEMAS={auto:'system',claro:'light',escuro:'dark'};let tema='auto';
function abreJanela(){const m=tamanho();if(TEMAS[m.tema]){tema=m.tema;nativeTheme.themeSource=TEMAS[tema]}
 janela=new BrowserWindow({width:m.width,height:m.height,minWidth:380,minHeight:560,title:NOME,show:false,autoHideMenuBar:true,backgroundColor:nativeTheme.shouldUseDarkColors?'#0c0f15':'#f3f5f9',
  webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true,backgroundThrottling:false,devTools:!app.isPackaged||TESTE,spellcheck:MAC}});
 if(m.cheia)janela.maximize();
 janela.once('ready-to-show',()=>janela.show());
 janela.on('close',e=>{const j=janela;try{const b=j.getNormalBounds();fs.writeFileSync(arqJanela(),JSON.stringify({width:b.width,height:b.height,cheia:j.isMaximized(),tema}))}catch{}
  if(saindo||j.fechaDeVez)return;e.preventDefault();       // antes de fechar, pergunta à tela se a automação de comentários está ligada
  respondendo(j).then(on=>{if(j.isDestroyed())return;const fecha=()=>{j.fechaDeVez=true;j.close()};if(!on)return fecha();
   if(MAC)return j.hide();                                 // no Mac o aplicativo segue aberto no Dock, respondendo; Encerrar (Cmd+Q) para de vez
   if(process.env.MKT_TESTE)return j.minimize();
   dialog.showMessageBox(j,{type:'question',buttons:['Minimizar e continuar respondendo','Fechar e parar'],defaultId:0,cancelId:0,title:NOME,message:'A automação de comentários está ligada.',detail:'Com o estúdio fechado, ninguém é respondido até você abrir de novo. Os comentários feitos nesse tempo são respondidos quando você abrir, em até 6 dias.'}).then(r=>{if(j.isDestroyed())return;if(r.response===0)j.minimize();else fecha()})})});
 janela.on('closed',()=>{janela=null});
 janela.on('page-title-updated',e=>e.preventDefault());
 const wc=janela.webContents;
 wc.on('console-message',e=>{const v=/^estudio:tema:(auto|claro|escuro)$/.exec(e.message||'')?.[1];if(!v||!wc.getURL().startsWith(origem+'/')&&wc.getURL())return;tema=v;if(nativeTheme.themeSource!==TEMAS[v])nativeTheme.themeSource=TEMAS[v]});
 wc.setWindowOpenHandler(({url})=>{if(web(url))fora(url);return {action:'deny'}});   // WhatsApp, painel da Meta e afins abrem no navegador da pessoa
 const fica=(e,url)=>{if(url.startsWith(origem+'/'))return;e.preventDefault();if(web(url))fora(url)};
 wc.on('will-navigate',fica);wc.on('will-redirect',fica);wc.on('will-frame-navigate',e=>{if(!e.isMainFrame)e.preventDefault()});
 wc.on('render-process-gone',(e,d)=>{if(d.reason!=='clean-exit'&&janela)janela.reload()});
 janela.loadURL(origem+'/')}

// O que a tela baixa (posts, vídeo, fotos tratadas) vai direto para a pasta Downloads, como no navegador, sem repetir nome.
function livre(pasta,nome){const e=path.extname(nome),b=path.basename(nome,e)||'arquivo';let f=path.join(pasta,b+e);for(let n=1;fs.existsSync(f)&&n<500;n++)f=path.join(pasta,`${b} (${n})${e}`);return f}
function sessao(){const s=session.defaultSession,nossa=u=>typeof u==='string'&&u.startsWith(origem+'/');
 s.on('will-download',(e,item)=>{item.setSavePath(livre(downloads(),path.basename(item.getFilename()).replace(/[\\/:*?"<>|\0]/g,'-')))});
 // a janela se apresenta ao programa local com a entrada desta abertura; o endereço e a página nunca veem esse valor
 s.webRequest.onBeforeSendHeaders({urls:[origem+'/*']},(d,cb)=>cb({requestHeaders:{...d.requestHeaders,'x-estudio-entrada':entrada}}));
 const PODE=['clipboard-sanitized-write','fullscreen'];
 s.setPermissionRequestHandler((wc,perm,cb,det)=>cb(PODE.includes(perm)&&nossa(det?.requestingUrl||wc?.getURL())));
 s.setPermissionCheckHandler((wc,perm,og)=>PODE.includes(perm)&&nossa((og||'')+'/'))}

function menu(){const sobre={label:'Sobre o '+NOME,role:'about'};
 app.setAboutPanelOptions({applicationName:NOME,applicationVersion:app.getVersion(),version:'',copyright:'Código aberto, licença MIT. Feito pela Dataceler.'});
 Menu.setApplicationMenu(Menu.buildFromTemplate([
  ...(MAC?[{label:NOME,submenu:[sobre,{type:'separator'},{label:'Ocultar o '+NOME,role:'hide'},{label:'Ocultar os outros',role:'hideOthers'},{label:'Mostrar todos',role:'unhide'},{type:'separator'},{label:'Encerrar o '+NOME,role:'quit'}]}]:[]),
  {label:'Editar',submenu:[{label:'Desfazer',role:'undo'},{label:'Refazer',role:'redo'},{type:'separator'},{label:'Recortar',role:'cut'},{label:'Copiar',role:'copy'},{label:'Colar',role:'paste'},{label:'Selecionar tudo',role:'selectAll'}]},
  {label:'Exibir',submenu:[{label:'Recarregar',role:'reload'},{type:'separator'},{label:'Tamanho real',role:'resetZoom'},{label:'Aumentar',role:'zoomIn'},{label:'Diminuir',role:'zoomOut'},{type:'separator'},{label:'Tela cheia',role:'togglefullscreen'}]},
  {label:'Janela',submenu:[{label:'Minimizar',role:'minimize'},...(MAC?[{label:'Zoom',role:'zoom'},{type:'separator'},{label:'Fechar a janela',role:'close'}]:[{label:'Sair',role:'quit'}])]},
  {label:'Ajuda',submenu:[{label:'Abrir a pasta Downloads',click:()=>shell.openPath(downloads())},{label:'Abrir a pasta de contas e programas do estúdio',click:()=>{const d=pastaDados();fs.mkdirSync(d,{recursive:true,mode:0o700});shell.openPath(d)}},...atualiza.itensMenu(),...(MAC?[]:[{type:'separator'},sobre])]}]))}

// Se a porta já está com um estúdio aberto pelo terminal, o aplicativo usa esse; se é outro programa, avisa em vez de abrir pela metade.
// Só confia depois de o outro provar que conhece a entrada guardada na pasta desta pessoa: um programa qualquer parado na porta não passa por estúdio.
const pastaDados=()=>process.env.MKT_DADOS||path.join(os.homedir(),'.estudio-marketing');
async function jaENosso(porta){try{const e=fs.readFileSync(path.join(pastaDados(),'entrada'),'utf8').trim();if(!/^[A-Za-z0-9_-]{32,64}$/.test(e))return '';const n=crypto.randomBytes(24).toString('hex'),r=await fetch(`http://127.0.0.1:${porta}/prova?n=${n}`,{redirect:'error',signal:AbortSignal.timeout(4000)}),j=await r.json();
 return j?.prova===crypto.createHmac('sha256',e).update('estudio|'+n).digest('hex')?e:''}catch{return ''}}
// O cofre das chaves: o Mac guarda a chave mestra nas Chaves; o Windows usa a proteção de dados da conta. Copiar o arquivo para outro computador não adianta.
const cofre={tem:async()=>{try{return await safeStorage.isAsyncEncryptionAvailable()}catch{return false}},fecha:t=>safeStorage.encryptStringAsync(t),abre:async b=>(await safeStorage.decryptStringAsync(b)).result};

app.on('second-instance',()=>{if(janela){if(janela.isMinimized())janela.restore();janela.show();janela.focus()}else if(origem)abreJanela()});
app.on('window-all-closed',()=>{if(!MAC)app.quit()});
app.on('activate',()=>{if(janela)janela.show();else if(origem)abreJanela()});
app.on('before-quit',()=>{saindo=true;try{atualiza.aoEncerrar()}catch{}try{servidor?.fechar()}catch{}});
// com a automação ligada, pede ao sistema para não suspender o aplicativo (o computador ainda pode dormir se a tampa fechar)
setInterval(async()=>{const on=!!janela&&!janela.isDestroyed()&&await respondendo(janela);if(on&&acordado===null)acordado=powerSaveBlocker.start('prevent-app-suspension');else if(!on&&acordado!==null){powerSaveBlocker.stop(acordado);acordado=null}},60000).unref?.();
if(process.env.MKT_TESTE&&process.platform!=='win32')process.on('SIGUSR2',()=>janela?.close());   // o roteiro de teste pede para fechar a janela como a pessoa faria
app.on('web-contents-created',(e,wc)=>{wc.on('will-attach-webview',x=>x.preventDefault())});

app.whenReady().then(async()=>{const PORTA=+(process.env.PORTA||5191);let porta;
 try{servidor=await import('../servidor.mjs');servidor.usaCofre(cofre);entrada=servidor.entrada;porta=(await servidor.pronto).porta}
 catch(x){servidor=null;if(x?.code==='EADDRINUSE'&&(entrada=await jaENosso(PORTA)))porta=PORTA;
  else{dialog.showErrorBox(NOME,x?.code==='EADDRINUSE'?`Outro programa neste computador está usando a porta ${PORTA}, que o estúdio precisa. Feche esse programa e abra o estúdio de novo.`:'Não deu para abrir o estúdio: '+(x?.message||x));return app.quit()}}
 origem=`http://127.0.0.1:${porta}`;sessao();menu();abreJanela();
 atualiza.inicia({janela:()=>janela&&!janela.isDestroyed()?janela:null,mudou:menu})});   // busca versão nova em segundo plano; dá para desligar em Ajuda
