#!/usr/bin/env node
// Prepara a publicação de uma versão: a chave que assina as atualizações e a pasta com a página de download.
//
//   node app/publicar.mjs chave
//       Cria, uma vez só, o par de chaves das atualizações. A chave privada vai para as Chaves do Mac (nunca para um arquivo do projeto);
//       a pública vai para o package.json, em "estudio.chave", e segue dentro de todo aplicativo instalado.
//       ATENÇÃO: quem perde a chave privada não consegue mais atualizar os aplicativos já instalados. Guarde uma cópia no cofre de senhas.
//
//   node app/publicar.mjs pagina [--arquivos https://endereco/da/pasta/dos/instaladores/] [--saida pasta]
//       Lê os instaladores de dist/ da versão do package.json, calcula tamanho e sha512, assina e monta dist/publicar/ com
//       index.html (a página de download), versao.json (o que o aplicativo consulta) e os instaladores.
//       Com --arquivos, os instaladores ficam em outro endereço (por exemplo, os arquivos de uma versão no GitHub) e não são copiados.
//       Suba o CONTEÚDO de dist/publicar/ para o endereço que está em "estudio.atualizacoes".
//
// Fora do Mac, ou em automação, a chave privada vem da variável ESTUDIO_CHAVE_PRIVADA (base64 do formato PKCS8).
import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path'; import {execFileSync} from 'node:child_process';
const RAIZ=path.resolve(import.meta.dirname,'..'), PJ=process.env.ESTUDIO_PJ||path.join(RAIZ,'package.json'),   // ESTUDIO_PJ: só o roteiro de teste, com um package.json de mentira
  SERVICO='estudio-marketing-atualizacao', CONTA='chave-privada';
const pj=()=>JSON.parse(fs.readFileSync(PJ,'utf8')), sai=m=>{console.error('\n'+m+'\n');process.exit(1)};
const PRE=Buffer.from('302a300506032b6570032100','hex'), publicaDe=priv=>crypto.createPublicKey(priv).export({format:'der',type:'spki'}).subarray(PRE.length).toString('base64');
function privada(){let b=process.env.ESTUDIO_CHAVE_PRIVADA||'';
 if(!b&&process.platform==='darwin')try{b=execFileSync('/usr/bin/security',['find-generic-password','-s',SERVICO,'-a',CONTA,'-w'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()}catch{}
 if(!b)sai('Não achei a chave privada das atualizações. No Mac ela fica nas Chaves, item "'+SERVICO+'". Rode antes: node app/publicar.mjs chave');
 try{return crypto.createPrivateKey({key:Buffer.from(b,'base64'),format:'der',type:'pkcs8'})}catch{sai('A chave privada guardada não está no formato esperado.')}}

function chave(){const p=pj();if(p.estudio?.chave)sai('Este projeto já tem chave de atualização (estudio.chave no package.json). Trocar a chave impede os aplicativos já instalados de se atualizar; por isso este comando não troca.');
 const {privateKey}=crypto.generateKeyPairSync('ed25519'),priv=privateKey.export({format:'der',type:'pkcs8'}).toString('base64');
 if(process.platform!=='darwin')sai('Fora do Mac, este comando não guarda a chave sozinho. Gere e guarde a chave num cofre e use ESTUDIO_CHAVE_PRIVADA na hora de publicar.');
 execFileSync('/usr/bin/security',['add-generic-password','-s',SERVICO,'-a',CONTA,'-l','Estúdio de Marketing: chave das atualizações','-w',priv],{stdio:'ignore'});
 p.estudio={atualizacoes:'',pagina:'',...(p.estudio||{}),chave:publicaDe(privateKey)};fs.writeFileSync(PJ,JSON.stringify(p,null,2)+'\n');
 console.log('Chave criada. A privada está nas Chaves do Mac, item "'+SERVICO+'". A pública foi para o package.json.\nGuarde uma cópia da privada no cofre de senhas: sem ela, não dá para publicar atualização para quem já instalou.')}

const sha512=f=>new Promise((ok,erro)=>{const h=crypto.createHash('sha512');fs.createReadStream(f).on('data',d=>h.update(d)).on('end',()=>ok(h.digest('base64'))).on('error',erro)});
async function pagina(args){const p=pj(),v=p.version,e=p.estudio||{},opt=n=>{const k=args.indexOf('--'+n);return k>=0?args[k+1]||'':''};
 if(!/^\d+\.\d+\.\d+$/.test(v))sai('A versão do package.json precisa ser do tipo 1.2.3.');
 if(!e.chave)sai('Falta a chave pública em estudio.chave. Rode: node app/publicar.mjs chave');
 if(!/^https:\/\/[^/]+\/(.*\/)?$/.test(e.atualizacoes||'')&&!(process.env.ESTUDIO_PJ&&/^http:\/\/127\.0\.0\.1:\d+\/$/.test(e.atualizacoes||'')))sai('Preencha estudio.atualizacoes no package.json com o endereço público da pasta, começando com https:// e terminando com /. É nele que os aplicativos instalados procuram versão nova, então ele não pode mudar depois.');
 let base=opt('arquivos');if(base&&!/^https:\/\/[^/]+\/.*\/$/.test(base))sai('--arquivos precisa ser um endereço https terminado em /.');
 const saida=path.resolve(RAIZ,opt('saida')||'dist/publicar'),priv=privada();
 if(publicaDe(priv)!==e.chave)sai('A chave privada guardada não é o par da chave pública do package.json. Nada foi gerado.');
 const arqs={mac:`Estudio-de-Marketing-${v}-mac.dmg`,windows:`Estudio-de-Marketing-${v}-windows.exe`},arquivos={};
 for(const [sis,nome] of Object.entries(arqs)){const f=path.join(RAIZ,'dist',nome);if(!fs.existsSync(f))sai(`Falta o instalador ${nome} em dist/. Rode: npm run instaladores`);
  arquivos[sis]={nome,url:base?base+nome:nome,tamanho:fs.statSync(f).size,sha512:await sha512(f)}}
 let notas=[];try{notas=JSON.parse(fs.readFileSync(path.join(RAIZ,'app/pagina/notas.json'),'utf8'))[v]||[]}catch{}
 const dados=JSON.stringify({versao:v,data:new Date().toISOString().slice(0,10),notas,arquivos}),assinatura=crypto.sign(null,Buffer.from(dados,'utf8'),priv).toString('base64');
 fs.mkdirSync(saida,{recursive:true});fs.writeFileSync(path.join(saida,'versao.json'),JSON.stringify({dados,assinatura})+'\n');
 const paraPagina=JSON.stringify(JSON.parse(dados)).replace(/</g,'\\u003c'),codigo=JSON.stringify(/^https:\/\//.test(e.codigo||'')?e.codigo:'').replace(/</g,'\\u003c');
 const h=fs.readFileSync(path.join(RAIZ,'app/pagina/index.html'),'utf8');if(!h.includes('/*MANIFESTO*/null')||!h.includes('/*CODIGO*/""'))sai('A página modelo mudou e o gerador não achou onde gravar a versão.');
 fs.writeFileSync(path.join(saida,'index.html'),h.replace('/*MANIFESTO*/null',paraPagina).replace('/*CODIGO*/""',codigo));
 if(!base)for(const nome of Object.values(arqs)){const de=path.join(RAIZ,'dist',nome),para=path.join(saida,nome);fs.rmSync(para,{force:true});try{fs.linkSync(de,para)}catch{fs.copyFileSync(de,para)}}
 console.log(`Versão ${v} pronta em ${path.relative(RAIZ,saida)}/\n`+Object.values(arquivos).map(a=>`  ${a.nome}  ${Math.round(a.tamanho/1048576)} MB`).join('\n')+
  `\n\nSuba o conteúdo dessa pasta para ${e.atualizacoes}`+(base?`\nSuba os dois instaladores para ${base}`:'')+`\nLink para divulgar: ${e.pagina||e.atualizacoes}\nLink que já começa o download: ${(e.pagina||e.atualizacoes)}?baixar\nSuba os instaladores ANTES do versao.json: é ele que avisa os aplicativos.`)}

const [cmd,...args]=process.argv.slice(2);
if(cmd==='chave')chave();else if(cmd==='pagina')await pagina(args);else sai('Use: node app/publicar.mjs chave   ou   node app/publicar.mjs pagina [--arquivos https://.../] [--saida pasta]');
