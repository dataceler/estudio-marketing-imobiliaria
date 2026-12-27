'use strict';
/* Estúdio de marketing da imobiliária. Dados, textos e artes. */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const IC={hoje:'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18',imoveis:'M4 11l8-7 8 7v9h-5v-6H9v6H4z',criar:'M12 5v14M5 12h14',revisar:'M4 12l5 5L20 6',material:'M4 5h16v14H4zM4 15l5-5 5 5 2-2 4 4',ajustes:'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',relatorio:'M6 3h9l4 4v14H6zM9 12h6M9 16h6M9 8h2',zap:'M4 20l1.5-4A8 8 0 1 1 9 19z',volta:'M15 6l-6 6 6 6',vai:'M9 6l6 6-6 6',alerta:'M12 4l9 16H3zM12 10v4M12 17v.5',x:'M6 6l12 12M18 6L6 18',foto:'M4 7h4l2-2h4l2 2h4v12H4zM12 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6',agente:'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',tocar:'M8 5l11 7-11 7z',tema:'M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10',sol:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',tela:'M3 5h18v11H3zM8 20h8M12 16v4',busca:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l4 4',sinc:'M4 12a8 8 0 0 1 14-5l2-2v6h-6l2-2a5 5 0 0 0-9 3M20 12a8 8 0 0 1-14 5l-2 2v-6h6l-2 2a5 5 0 0 0 9-3',enviar:'M4 12l16-8-6 16-3-6z',lixo:'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13'};
const ic=(n,t=20)=>`<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="${n==='tocar'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const est=(t,x)=>`<span class="est ${t}">${ic(t==='ok'?'revisar':t==='ne'?'hoje':'alerta',16)}<span>${esc(x)}</span></span>`;
const FOTOS=window.FOTOS_B||null;
const F=(k,amb,x={})=>({k,amb,...x});
const srcDe=f=>f.src||(FOTOS?FOTOS[f.k]:`fotos/${f.k}.jpg`);
const sa=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const dig=s=>String(s).replace(/\D/g,'');

const FMT={post:['Post','Feed do Instagram'],story:['Story','Vertical, com contato'],carrossel:['Carrossel','Um ambiente por card'],video:['Vídeo','Vertical, com as fotos'],texto:['Texto de portal','Título e descrição']};
const MOD={cheia:'Foto cheia',cartao:'Cartão',mosaico:'Três fotos',moldura:'Faixa de cor',limpa:'Fundo branco',manchete:'Título grande'};
const MOM={novo:'Novo na carteira',visita:'Visita aberta',preco:'Preço novo',reservado:'Reservado',fechado:'Vendido ou alugado'};
const SIT={ativo:'Disponível',reservado:'Reservado',fechado:'Vendido ou alugado'};
const RET=['Gostou e vai pensar','Achou caro','Não gostou da localização','Quer ver outras opções','Fez proposta'];
const MUS={calma:'Com música',sem:'Sem música'}, NAR={sem:'Sem narração',f:'Narração com voz feminina',m:'Narração com voz masculina'};

const EST={passeio:['Passeio pelas fotos','A câmera anda de um ambiente ao outro'],cartoes:['Anúncio com cartões','Fotos paradas com título e preço']};
const MOVI={suave:'Movimento suave, feito neste aparelho',ia:'Câmera por IA de vídeo (exemplo, ainda não grava)'};
/* caminho do passeio: de fora para dentro, área social antes da íntima, lazer no fim */
const ROTA=[/fachada|frente|predio/,/sala|estar|living/,/cozinha|copa/,/varanda|sacada|terraco/,/suite/,/quarto|dormit/,/banh|lavabo/,/lazer|piscina|academia|salao/];
const lugar=f=>{const a=sa(f.amb||''),k=ROTA.findIndex(r=>r.test(a));return k<0?ROTA.length:k};
const caminhoAuto=fs=>fs.map((f,k)=>k).sort((a,b)=>lugar(fs[a])-lugar(fs[b])||a-b);
const caminho=(fs,ord)=>{const n=fs.length,ok=Array.isArray(ord)&&ord.length>1&&ord.every(k=>Number.isInteger(k)&&k>=0&&k<n)&&new Set(ord).size===ord.length;return ok?ord:caminhoAuto(fs)};
const capaDe=(fs,v)=>{const cm=caminho(fs,v.ord);return Number.isInteger(v.capa)&&cm.includes(v.capa)?v.capa:cm[0]};   // a foto de capa: a escolhida, se ainda está no vídeo; senão a primeira
const vidZera=v=>Object.assign(v,{ord:null,capa:null,ia:null});
const ehPasseio=p=>p.fmt==='video'&&p.vid.est==='passeio';
const trechos=p=>caminho(p.f.fotos,p.vid.ord).map(k=>p.f.fotos[k]);

const S={
 marca:{nome:'Imobiliária Exemplo',creci:'CRECI-DF 00000 J',fone:'(61) 90000-0000',cor:'#0E7C74',tom:'direto',logo:'',site:'',fonte:'sistema'},
 equipe:[{nome:'Paula Lima',creci:'CRECI-DF 00001 F',fone:'(61) 90000-0001',papel:'corretor'},{nome:'Bruno Sales',creci:'CRECI-DF 00002 F',fone:'(61) 90000-0002',papel:'corretor'}],
 eu:-1, con:{claude:false,chatgpt:false}, carteira:{url:'',feito:false}, avisos:{email:'',semanal:false},
 imoveis:[
 {id:1,cod:'AC-204',tipo:'Apartamento',neg:'venda',bairro:'Águas Claras',preco:890000,cond:980,q:3,v:2,m:98,dest:'Vista livre e churrasqueira',det:'Varanda com churrasqueira, cozinha com armários e suíte com closet.',aut:true,dias:0,quem:0,fotos:[F('01-sala','Sala'),F('03-cozinha','Cozinha'),F('05-suite','Suíte'),F('04-varanda','Varanda'),F('08-fachada','Fachada')]},
 {id:2,cod:'NO-118',tipo:'Apartamento',neg:'aluguel',bairro:'Noroeste',preco:5400,cond:890,q:2,v:1,m:72,dest:'Mobiliado, pronto para morar',det:'Sala integrada à cozinha, dois quartos mobiliados e lazer completo.',aut:true,dias:0,quem:1,fotos:[F('02-sala-cozinha','Sala integrada'),F('06-quarto-2','Quarto'),F('07-banheiro','Banheiro'),F('09-lazer','Lazer')]},
 {id:3,cod:'SU-310',tipo:'Apartamento',neg:'venda',bairro:'Sudoeste',preco:1150000,cond:1240,q:3,v:2,m:112,dest:'Andar alto perto do parque',det:'Prédio com portaria e lazer na cobertura.',aut:true,dias:34,quem:0,dono:{nome:'Antônio Reis',fone:'(61) 90000-0003'},rel:{cada:15,ult:16},visitas:[{d:12,ret:'Achou caro',obs:''}],fotos:[F('08-fachada','Fachada'),F('09-lazer','Lazer'),F('01-sala','Sala')]},
 {id:4,cod:'GU-077',tipo:'Studio',neg:'aluguel',bairro:'Guará',preco:2100,cond:320,q:1,v:0,m:38,dest:'Studio com mesa de trabalho',det:'Quarto com bancada e boa entrada de luz.',aut:false,dias:0,quem:1,fotos:[F('06-quarto-2','Quarto'),F('07-banheiro','Banheiro')]},
 {id:5,cod:'LN-021',tipo:'Casa',neg:'venda',bairro:'Lago Norte',preco:2400000,cond:0,q:4,v:4,m:380,dest:'Casa térrea com jardim',det:'Terreno plano e área de lazer.',aut:true,dias:0,quem:0,fotos:[]},
 {id:6,cod:'TA-145',tipo:'Apartamento',neg:'venda',bairro:'Taguatinga',preco:420000,cond:460,q:2,v:1,m:61,dest:'Cozinha planejada e suíte',det:'Dois quartos, sendo uma suíte, com armários.',aut:true,dias:0,quem:-1,fotos:[F('03-cozinha','Cozinha'),F('05-suite','Suíte'),F('07-banheiro','Banheiro')]}],
 pecas:[],prox:1,
 criar:{im:6,fmts:Object.keys(FMT),modelo:'cheia',dest:'',mom:'novo',data:'sábado, das 10h às 13h',quem:null,pv:'post',modo:'',vid:{dur:15,mus:'calma',nar:'sem',est:'passeio',mov:'suave',ord:null,capa:null,ia:null}},
 rev:null,slide:0,fIm:'todos',ordem:'urgencia',busca:'',fMat:'aprovada',mIm:0,aba:'marca',resp:{},
 hist:{3:[[34,'Post publicado no Instagram'],[34,'Anúncio publicado nos portais']]},
 conversa:[],aberta:false,gerando:null,ini:1,desf:null,base:null};
S.imoveis.forEach(i=>Object.assign(i,{ex:true,sit:'ativo',ant:0,dono:i.dono||{nome:'',fone:''},rel:i.rel||{cada:0,ult:0},visitas:i.visitas||[]}));

/* contas simples */
const real=n=>'R$ '+Number(n||0).toLocaleString('pt-BR');
const preco=i=>real(i.preco)+(i.neg==='aluguel'?' por mês':'');
const pl=(n,s,p)=>`${n} ${n===1?s:p}`;
const fatos=i=>[i.q&&pl(i.q,'quarto','quartos'),i.v&&pl(i.v,'vaga','vagas'),i.m&&i.m+'\u00a0m²'].filter(Boolean);
const nomeIm=i=>`${i.tipo} ${i.neg==='venda'?'à venda':'para alugar'}`;
const curto=i=>`${i.tipo}, ${i.bairro}`;
const vendido=i=>i.neg==='venda'?'Vendido':'Alugado';
const im=id=>S.imoveis.find(i=>i.id===id)||null, pc=id=>S.pecas.find(p=>p.id===id);
const fotoRuim=f=>f.marca?'parece ter marca de outro site':f.escura?'está escura':f.peq?'é pequena demais':'';
const falta=i=>[!i.fotos.length&&'foto',!i.preco&&'preço',!i.m&&'área',!i.dest&&'o ponto forte',!i.aut&&'contrato de intermediação'].filter(Boolean);
/* papéis: quem aprova vê tudo; corretor vê os imóveis dele */
const posso=()=>S.eu<0||S.equipe[S.eu]?.papel==='aprova';
const visiveis=()=>posso()?S.imoveis:S.imoveis.filter(i=>i.quem===S.eu);
const vejo=p=>visiveis().some(i=>i.id===p.im);
const doIm=(id,st)=>S.pecas.filter(p=>p.im===id&&(st?p.st===st:p.st!=='recusada'));
const revisar=()=>S.pecas.filter(p=>p.st==='revisar'&&vejo(p));
const CAMPOS=[['preco','preço'],['m','área'],['q','quartos'],['v','vagas'],['bairro','bairro'],['cond','condomínio']];
/* peça desatualizada: algum dado dela não bate mais com a ficha */
const difer=p=>{const i=im(p.im);if(!i||p.st==='recusada'||i.sit!=='ativo'||['reservado','fechado'].includes(p.mom))return [];return CAMPOS.filter(([k])=>i[k]!==p.f[k]).map(x=>x[1])};
const velha=p=>difer(p).length>0, velhaTxt=p=>difer(p).includes('preço')?'Preço antigo':'Dado antigo';
const saiu=i=>i.sit==='ativo'?[]:S.pecas.filter(p=>p.im===i.id&&p.foi&&!p.tirada&&p.mom!==i.sit);
const noAr=i=>i.sit==='ativo'&&S.pecas.some(p=>p.im===i.id&&p.foi&&!p.tirada);
const usadas=p=>{const f=p.f.fotos,n=f.length;if(!n)return [];if(['video','carrossel'].includes(p.fmt))return f;return (p.modelo==='mosaico'?[0,1,2]:[0]).map(k=>f[(p.foto+k)%n])};
const parados=()=>visiveis().filter(i=>!falta(i).length&&!i.dias&&i.sit==='ativo'&&!doIm(i.id).length);
const ass=q=>q>=0&&S.equipe[q]?S.equipe[q]:S.marca;
const conta=(id,t)=>(S.hist[id]=S.hist[id]||[]).push([0,t]);
const IM_EX={id:0,cod:'EX-000',tipo:'Apartamento',neg:'venda',bairro:'Asa Norte',preco:500000,cond:0,q:2,v:1,m:60,dest:'Sol da manhã e vaga coberta',det:'Sala com varanda e cozinha com armários.',quem:-1,fotos:[],ant:0,sit:'ativo'};
const temIA=()=>S.con.claude||S.con.chatgpt, qualIA=()=>{const k=iaAtiva();return k?IAS[k].n:''};
const cliques=i=>S.pecas.filter(p=>p.im===i.id).reduce((n,p)=>n+(p.cliques||0),0);
const publ=i=>S.pecas.filter(p=>p.im===i.id&&p.foi).length;
const relVence=i=>i.rel.cada>0&&i.rel.ult>=i.rel.cada&&i.sit==='ativo';
const linkDe=p=>`https://wa.me/55${dig(ass(p.quem).fone)}?text=${encodeURIComponent(`Olá! Vi o ${p.f.tipo.toLowerCase()} em ${p.f.bairro} (código ${p.f.cod}) no ${p.fmt==='texto'?'portal':'Instagram'}.`)}`;
/* pior problema de um imóvel: usado em Hoje, na lista e na ordenação */
function problemas(i){const L=[],s=saiu(i);
 if(s.length)L.push([0,'er',`${SIT[i.sit]==='Reservado'?'Reservado':vendido(i)}, mas ${pl(s.length,'anúncio continua','anúncios continuam')} no ar`,'fora','Já tirei do ar',`${curto(i)} já saiu e continua anunciado`]);
 if(i.sit!=='ativo')return L;
 const v=doIm(i.id).filter(velha);
 if(v.length){const ar=v.some(p=>p.foi&&!p.tirada),pr=v.find(p=>p.f.preco!==i.preco);L.push([1,'al',pr?`${ar?'O anúncio':'A peça'} diz ${preco(pr.f)}, a ficha diz ${preco(i)}`:`A ficha mudou (${difer(v[0]).join(', ')}) e ${pl(v.length,'peça ficou','peças ficaram')} com o dado antigo`,'novoPreco',`Refazer ${pl(v.length,'peça','peças')}`,pr?(ar?`${curto(i)} está no ar com o preço antigo`:`As peças de ${curto(i)} estão com o preço antigo`):`As peças de ${curto(i)} estão com dado antigo`])}
 const r=i.fotos.find(fotoRuim);
 if(r)L.push([2,'al',`A foto "${r.amb}" ${fotoRuim(r)}`,'abreIm','Ver a foto',`Uma foto de ${curto(i)} precisa de atenção`]);
 if(parados().includes(i))L.push([3,'al',`Pronto e sem divulgação · ${preco(i)}`,'criarDe','Divulgar',`${curto(i)} está pronto e ninguém está vendo`]);
 if(i.dias>=30)L.push([4,'al',`${i.dias} dias no ar`,'parou','Renovar a divulgação',`${curto(i)} está há ${i.dias} dias no ar`]);
 if(falta(i).length)L.push([5,'ne','Falta '+falta(i).join(' e '),'abreIm','Completar',`Falta pouco para divulgar ${curto(i)}`]);
 return L}
const situ=i=>{const p=problemas(i)[0];if(p&&p[0]<4)return [p[1],p[0]===0?'Saiu e continua no ar':p[0]===1?(!doIm(i.id).some(x=>difer(x).includes('preço'))?'Dado antigo nas peças':doIm(i.id).some(x=>velha(x)&&x.foi&&!x.tirada)?'Preço antigo no ar':'Preço antigo nas peças'):p[0]===2?'Foto precisa de atenção':'Sem divulgação',p[0]];
 if(i.sit!=='ativo')return ['ne',i.sit==='fechado'?vendido(i):'Reservado',9];
 if(falta(i).length)return ['ne','Falta '+falta(i)[0],5];
 if(doIm(i.id,'revisar').length)return ['ne',pl(doIm(i.id,'revisar').length,'peça para revisar','peças para revisar'),6];
 if(noAr(i))return ['ok','No ar',8];
 return ['ok','Material aprovado',7]};

/* textos: um para cada formato, com três opções de abertura */
function assinatura(q){const m=S.marca,a=ass(q);return `${a===m?'':a.nome+', '+a.creci+'\n'}${m.nome}, ${m.creci}`}
function tituloPortal(f){const t=`${f.tipo} ${f.neg==='venda'?'à venda':'para alugar'} em ${f.bairro}${f.q?', '+pl(f.q,'quarto','quartos'):''}${f.m?', '+f.m+' m²':''}`;return t}
function tags(f){const b=sa(f.bairro).replace(/[^a-z]/g,'');return `#${b} #${sa(f.tipo).replace(/[^a-z]/g,'')}${f.neg==='venda'?'avenda':'paraalugar'} #imoveisbrasilia`}
function legenda(f,t,o={}){const {mom='novo',quem=f.quem,data='',fmt='post',op=0}=o,m=S.marca,a=ass(quem),pe=assinatura(quem),ft=fatos(f).join(', ');
 if(mom==='fechado')return `${vendido(f)}. ${f.tipo} com ${ft}, ${f.bairro}.\n\nMais um imóvel que encontrou ${f.neg==='venda'?'dono':'morador'}. Tem um parecido e quer ${f.neg==='venda'?'vender':'alugar'}? Chame no WhatsApp: ${a.fone}.\n${pe}`;
 if(mom==='reservado')return `Reservado. ${f.tipo} com ${ft}, ${f.bairro}.\n\nPerdeu este? Tem outros no mesmo perfil. Chame no WhatsApp: ${a.fone}.\n${pe}`;
 const pr=mom==='preco'&&f.ant>f.preco?`De ${real(f.ant)} por ${preco(f)}.`:`${preco(f)}.`,cond=f.cond?` Condomínio de ${real(f.cond)}.`:'';
 const marca=mom==='preco'?'Preço novo. ':mom==='visita'?`Visita aberta${data?' '+data:''}. `:'';
 if(fmt==='texto')return `${t}.\n\n${o.ia?.desc||`${f.tipo} com ${ft} em ${f.bairro}. ${f.det}`}\n\n${pr}${cond}\n\nAgende a visita pelo contato deste anúncio.\n${pe}`;
 if(fmt==='story')return `${marca}${t}. ${pr}\nChame no WhatsApp: ${a.fone}.\n${pe}`;
 const tom={direto:'',proximo:'Já pensou em morar aqui? ',sofisticado:'Um endereço para viver bem. '}[m.tom];
 const abre=[`${tom}${marca}${t}.\n\n${f.bairro}: ${f.tipo.toLowerCase()} com ${ft}. ${f.det}`,
  `${tom}${marca}Procurando ${f.tipo.toLowerCase()} em ${f.bairro}? ${t}.\n\n${f.tipo} com ${ft}. ${f.det}`,
  `${tom}${marca}${f.tipo} com ${ft} em ${f.bairro}. ${t}.\n\n${f.det}`][op%3],abreIA=o.ia?.ab?.length?marca+o.ia.ab[op%o.ia.ab.length]:'';
 return `${abreIA||abre}\n\n${pr}${cond}\n\n${mom==='visita'?'Para receber o endereço':'Para visitar'}, chame no WhatsApp: ${a.fone}.\n${pe}\n\n${tags(f)}`}
const roteiro=p=>`${p.titulo}. ${p.f.tipo} com ${fatos(p.f).join(', ')} em ${p.f.bairro}. ${p.f.det} ${preco(p.f)}. Chame no WhatsApp.`;
const gera=p=>legenda(p.f,p.fmt==='texto'?p.frase:p.titulo,{mom:p.mom,quem:p.quem,data:p.data,fmt:p.fmt,op:p.op,ia:p.iaTxt});
const refaz=p=>{p.texto=gera(p)};
function nova(id,fmt,o={}){const i=im(id),q=o.quem??i.quem,mom=o.mom||'novo',t=o.dest||i.dest;
 const p={id:S.prox++,im:id,fmt,modelo:o.modelo||'cheia',titulo:fmt==='texto'?tituloPortal(i):t,foto:0,st:o.st||'revisar',ver:1,pub:false,foi:false,mom,quem:q,data:mom==='visita'?o.data||'':'',ia:'',op:0,frase:t,env:false,por:S.eu,cliques:0,vid:{...S.criar.vid,ord:null,capa:null,ia:null,...(o.vid||{})},ant:[],f:{...i,fotos:i.fotos.map(f=>({...f}))}};
 p.texto=legenda(p.f,t,{mom,quem:q,data:p.data,fmt,op:0});S.pecas.push(p);return p}
nova(1,'video');nova(1,'carrossel',{modelo:'moldura'});nova(2,'post',{modelo:'cartao'});nova(2,'story',{modelo:'mosaico'});
[['post','manchete',9],['texto','cheia',3]].forEach(([a,b,c])=>{const p=nova(3,a,{modelo:b,st:'aprovada'});p.pub=p.foi=true;p.cliques=c});
{const i=im(3);i.ant=1150000;i.preco=1090000}

/* conferência antes do OK */
function conferir(p){const i=im(p.im),f=p.f,m=S.marca,a=ass(p.quem),off=['reservado','fechado'].includes(p.mom),ns=s=>(String(s).match(/\d[\d.,]*/g)||[]).map(dig).filter(Boolean),
 ok=new Set([f.preco,f.ant,f.cond,f.q,f.v,f.m,2].map(String).concat(...[a.fone,a.creci,m.creci,f.det,f.dest,f.bairro,p.data].map(ns))),fora=[...ns(p.texto),...ns(p.titulo)].filter(x=>!ok.has(x)&&!ok.has(String(+x))),lim=p.fmt==='texto'?90:60,ruim=p.fmt==='texto'?null:usadas(p).find(x=>x.marca),df=difer(p);
 return [[!df.length,'Dados iguais aos da ficha',df.includes('preço')?`Preço mudou na ficha: agora é ${preco(i)}`:`A ficha mudou (${df.join(', ')}). Refaça a peça.`],[!fora.length,'Todo número veio da ficha',`Número fora da ficha: ${fora.join(', ')}`],[!!m.creci&&p.texto.includes(m.creci),'CRECI presente','Falta o CRECI no texto'],[i.aut,'Contrato de intermediação assinado','Sem contrato de intermediação'],[p.titulo.length<=lim,p.fmt==='texto'?'Título cabe no portal':'Título cabe na peça',`Título passou de ${lim} letras`],...(ruim?[[false,'',`A foto "${ruim.amb}" parece ter marca de outro site. Troque a foto.`]]:[]),...(p.fmt==='texto'?[[!/\(?\d{2}\)?\s?9?\d{4}-?\d{4}|wa\.me|https?:/.test(p.texto),'Sem telefone nem link no texto','Portal costuma barrar telefone ou link no texto']]:/https?:|www\./.test(p.texto)?[[false,'','Tem link na legenda. Tire o link.']]:[])]}
const passa=p=>conferir(p).every(c=>c[0]);

/* arte de uma peça */
function selo(p){return {visita:'Visita aberta',preco:'Preço novo',reservado:'Reservado',fechado:vendido(p.f)}[p.mom]||nomeIm(p.f)}
function arte(p,o={}){const f=p.f,m=o.marca||S.marca,a=o.marca?o.marca:ass(p.quem??-1),v=['video','story'].includes(p.fmt),n=f.fotos.length,st=`style="--m:${esc(m.cor)}"`,g=k=>f.fotos[(p.foto+k)%(n||1)],foto=o.fx||g(o.foto||0),off=['reservado','fechado'].includes(p.mom),fn=m.fonte&&m.fonte!=='sistema'?' f-'+m.fonte:'';
 if(p.fmt==='texto')return `<div class="arte txt" ${st}><div class="cx1"><div class="tt">${esc(p.titulo)}</div><p>${esc(p.texto)}</p></div></div>`;
 if(p.fmt==='video'&&o.toca&&!o.andando&&typeof filmeArte==='function'){const h=filmeArte(p,st);if(h)return h}

 const img=(x,c='f')=>x?`<img class="${c}" src="${esc(srcDe(x))}" alt="${esc(x.amb)}">`:'',avis=x=>{const ci=x?(x.ci||(x.c?['ceu']:[])):[],t=x&&(x.ia||ci.includes('mobilia'))?'Ambiente decorado digitalmente':ci.includes('arruma')?'Foto alterada por IA':ci.includes('ceu')?'Céu alterado por IA':ci.length?'Foto tratada por IA':'';return t?`<div class="dig">${t}</div>`:''},lg=m.logo?`<img class="lg" src="${esc(m.logo)}" alt="">`:'';
 const pe=`${a!==m?`<div class="cr c2"><span>${esc(a.nome)}</span><span>${esc(a.creci)}</span></div>`:''}<div class="cr"><span>${esc(m.nome)}</span><span>${esc(m.creci)}</span></div>`;
 if(p.fmt==='carrossel'&&o.s>0){ if(o.s>=n)return `<div class="arte fim${fn}" ${st}><div class="cx1"><div class="lc">${esc(f.bairro)}</div><div class="tt">${off?esc(selo(p)):esc(preco(f))}</div><div class="lc">${esc(fatos(f).join(' · '))}</div><div class="pc" style="margin-top:6cqw;font-size:5.4cqw">WhatsApp ${esc(a.fone)}</div>${pe}</div></div>`;
  const x=g(o.s);return `<div class="arte" ${st}>${img(x)}<div class="som"></div>${/^Foto \d+$/.test(x.amb)?'':`<div class="amb">${esc(x.amb)}</div>`}${avis(x)}</div>`}
 const mo=p.modelo,pr=off?'':`<div class="pc num">${p.mom==='preco'&&f.ant>f.preco?`<s>${esc(real(f.ant))}</s> `:''}${esc(preco(f))}</div>`,lc=p.mom==='visita'&&p.data?`${f.bairro} · ${p.data}`:[f.bairro,...fatos(f)].join(' · ');
 return `<div class="arte ${v?'v':''} ${mo==='cheia'?'':mo}${fn}" ${st}>${mo==='mosaico'?`<div class="mos">${[0,1,2].map(k=>img(g(k),'')).join('')}</div>`:img(foto)}<div class="som"></div>${avis(foto)}${lg}<div class="cx1"><div class="selo">${esc(selo(p))}</div><div class="tt">${esc(p.titulo)}</div><div class="lc">${esc(lc)}</div>${pr}${v?`<div class="cta">WhatsApp ${esc(a.fone)}</div>`:''}${pe}</div>${p.fmt==='video'?(o.toca?(o.andando?'':`<button class="tocar" data-a="tocar" aria-label="Tocar a prévia do vídeo">${ic('tocar')}</button>`):`<span class="tocar">${ic('tocar')}</span>`):''}</div>`}
