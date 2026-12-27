# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/pa6.py
# Segurança da tela: o que cada papel pode fazer, senhas, trava por tempo, duas janelas abertas e texto mal-intencionado
# (comentário, nome de campanha, ficha, resposta da IA) que tenta virar código. Precisa de Python com Playwright e do Chrome instalado.
import pathlib as _pl, hashlib
from playwright.sync_api import sync_playwright
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
from entrada import com_ia
U=com_ia(5164)
falhas=[]
def ok(n,c,x=""):
    print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
    if not c: falhas.append(n)
SUJA="""()=>{const P='"\\'><img src=x data-xss onerror="window.XSS=1"><b data-xss>',NAO=new Set(['fmt','st','modelo','sit','neg','mom','papel','fonte','tom','src','o','c','aba','pv','modo','mus','nar','est','mov','org','tipoMk','tam','q','k','id','fIm','fMat','ordem','plMod','padrao','classe','motivo','instalado','origem','cor','dia','de','ate','estado','objetivo','capa','analise','corr','emb','sal','senha','sig','dkt']);
 S.con={claude:true,chatgpt:true};S.ia.modo={claude:'assinatura',chatgpt:'chave'};S.ia.fim={chatgpt:'1234'};S.ia.teste={claude:{ok:true,s:1,txt:'frase'},chatgpt:{ok:false,txt:'erro'}};
 const ct=id=>({id,conta:'dona@x',plano:'max',logada:true,entrando:id==='c2',parada:null,limite:{curto:{pct:10,volta:0},semana:{pct:5,volta:0},visto:Date.now()}});
 S.ia.ponte={claude:{instalado:true,versao:'1.2.3',origem:'computador',contas:[ct('computador'),ct('c2')],assinatura:true,plano:'max',conta:'dona@x',link:'javascript:alert(1)',baixando:false,erroBaixa:'erro'},chatgpt:{instalado:true,versao:'1',origem:'estudio',contas:[ct('computador')],assinatura:true,plano:'plus',conta:'y',baixando:false}};
 const L=n=>({id:'9'+n,nome:'campanha',campanha:'mae',grupo:'g',tipo:'t',estado:'ACTIVE',objetivo:'OUTCOME_TRAFFIC',orcamento:10,gasto:1,impressoes:10,alcance:5,cliques:2,conversas:1,leads:1,conversoes:1,capa:''});
 for(const k of ['meta','google']){S.ads[k]={conta:'123',login:'',nome:'conta',quando:Date.now(),erro:'erro da plataforma',dados:{plataforma:k,conta:{id:'123',nome:'conta',moeda:'BRL',fuso:'x'},de:'2026-12-01',ate:'2026-12-20',dias:[{dia:'2026-12-02',...L(1)}],campanhas:[L(2)],anuncios:[L(3)]}}}
 S.ads.criadas=[{id:'5',nome:'criada',plataforma:'meta',conta:'123',quando:Date.now(),estado:'PAUSED'}];
 Object.assign(S.auto,{teste:'arroba',nunca:'fulano',erro:'erro',posts:[{id:'17900000000000001',tipo:'REELS',link:'https://www.instagram.com/p/x',legenda:'legenda',capa:'',quando:Date.now(),comentarios:3}],
  lista:[{id:1,nome:'auto',post:'17900000000000001',palavras:['quero'],modo:'inteira',respostas:true,umaVez:true,freio:60,dm:'oi {{link}}',link:'https://x.example',pub:['foi'],st:'ligada',desde:Date.now(),prox:0,criada:Date.now()}],
  exec:[{id:1,a:1,cid:'1',midia:'17900000000000001',autor:'autor',texto:'quero',quando:Date.now(),criada:Date.now(),feito:Date.now(),st:'falhou',motivo:'',erro:'erro',pub:'erro',teste:false}]});
 S.conversa=[{q:'eu',t:'pergunta'},{q:'ia',t:'resposta',bt:['Abrir','hoje']}];S.imoveis.forEach(i=>{i.visitas=[{d:1,ret:'Gostou',obs:'obs'}]});S.trilha='';
 const v=new Set();(function suja(o){if(!o||typeof o!=='object'||v.has(o))return;v.add(o);for(const k in o){if(typeof o[k]==='string'){if(!NAO.has(k)&&!/^(blob:|data:|https?:)/.test(o[k]))o[k]+=P}else suja(o[k])}})(S);
 IG.teste={ok:false,txt:'erro'+P};LS.poe('ig.chave','x'.repeat(30));LS.poe('ig.tipo','facebook');LS.poe('ig.conta','17841400000000001');LS.poe('ig.usuario','conta'+P);window.temPonteReal=1}"""
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",timeout=30000); er=[]
    def abre(cx=None,h=""):
        cx=cx or b.new_context(viewport={"width":1440,"height":900}); g=cx.new_page(); g.set_default_timeout(15000); g.on("pageerror",lambda e:er.append(str(e))); g.goto(U+h); g.wait_for_function("()=>typeof gPronto!=='undefined'&&gPronto"); return cx,g
    # 1. texto que tenta virar código, em todas as telas
    cx,g=abre(); J=g.evaluate; er0=len(er); J(SUJA); tem="document.querySelectorAll('[data-xss]').length+(window.XSS?1000:0)"; ruim=[]; vistas=0
    TELAS=J("Object.keys(T).filter(k=>k!=='entrar')")
    for ab in ("ia","marca","equipe"):
        J(f"S.aba='{ab}';location.hash='ajustes';render()"); vistas+=1; n=J(tem); ruim+=[("ajustes",ab,n)] if n else []
    for v in ("claude","chatgpt"):
        J(f"S.aba='ia';S.ia.ver='{v}';location.hash='ajustes';render()"); vistas+=1; n=J(tem); ruim+=[("ia",v,n)] if n else []
    J("S.ia.ver=''")
    for t in TELAS:
        for x in ("","/1","/3","/novo","/meta/92","/google/92"):
            er1=len(er); J(f"location.hash='{t}{x}'"); J("render()"); vistas+=1; n=J(tem); ruim+=[(t,x,n)] if n else []; del er[er1:]
    J("location.hash='hoje';S.aberta=true;render()"); n=J(tem); ruim+=[("agente","",n)] if n else []; J("S.aberta=false")
    for a in ("A.recomeca()","A.exemploEmail()","A.senhaDe({k:'-1'})","A.senhaDe({k:'0'})","A.parou({id:3})","A.apagaIm({id:1})","A.iaNova({k:'claude'})","A.iaChave({k:'chatgpt'})","A.auApaga({id:1})","A.auLiga({id:1})","A.auTesta({id:1})","A.instaConecta()","A.novoIm()","A.ferGuardaEm()","A.adMeta()","A.adGoogle()","adEscolhe('meta',[{id:'1',nome:'x'+S.marca.nome,moeda:'BRL'}])","igManual(S.pecas[0],'conexao')","avisa(S.marca.nome)","A.adSai({v:'meta'})"):
        er1=len(er)
        try: J(a)
        except Exception as x: pass
        vistas+=1; n=J(tem); ruim+=[(a,"",n)] if n else []; del er[er1:]
        J("J.open&&J.close()")
    ok(f"1 texto mal-intencionado aparece como texto em {vistas} telas e janelas",ruim==[] and vistas>100,(ruim[:12],vistas))
    J("location.hash='constructor/abc';render()"); ok("1 endereço estranho cai em Hoje",J("document.querySelector('#tela h1').textContent.length>0"))
    J("document.body.insertAdjacentHTML('beforeend','<img src=x onerror=\"window.SOLTO=1\">');{const s=document.createElement('script');s.textContent='window.SOLTO=2';document.body.append(s)}"); g.wait_for_timeout(300); ok("1 mesmo se um texto virasse marcação, o navegador não roda código que não é do estúdio",J("!window.SOLTO"))
    ok("1 e a página não consegue mandar dado para outro endereço",J("fetch('https://example.com/?x=1').then(()=>false,()=>true)")); cx.close(); del er[er0:]
    # 2. papéis: Marta é do marketing, Paula é corretora
    cx,g=abre(); J=g.evaluate; w=lambda t=250:g.wait_for_timeout(t)
    J("(async()=>{S.dono.nome='Marta';await poeSenha(S.dono,'girassol77');S.eu=-1;S.ultEu=-1;await poeSenha(S.equipe[0],'margarida8');S.con.claude=true;S.ia.modo.claude='chave';LS.poe('chave.claude','sk-ant-mentira-0001');LS.poe('modo.claude','chave');S.conversa=[{q:'eu',t:'assunto do marketing'}];S.agPend={id:2,v:1};await fechaTudo();await A.sair()})()"); g.wait_for_function("()=>typeof gPronto!=='undefined'&&gPronto&&S.tranca"); w()
    g.select_option("[name=quem]","0"); g.fill("[name=senha]","margarida8"); g.click("form[data-f=entrar] button.p"); g.wait_for_function("()=>!S.tranca"); w(400)
    ok("2 a conversa e o pedido pendente do marketing não passam para a corretora",J("S.eu===0&&S.conversa.length===0&&!S.agPend"))
    J("location.hash='ajustes'"); w(); t=J("document.querySelector('#tela').innerText")
    ok("2 corretora vê se está conectado, sem conta nem botão de mexer","Conexões" in t and J("!document.querySelector('#tela [data-a^=ia],#tela [data-a^=insta],#tela [data-a=desc],#tela [data-a=recomeca],#tela a[href=\"#inicio\"]')"),t[:300])
    J("location.hash='inicio'"); w(); ok("2 corretora não abre o primeiro acesso, que muda o WhatsApp da imobiliária",J("!document.querySelector('form[data-f=ini1]')"))
    antes=J("JSON.stringify([S.marca,S.con,S.equipe.length,S.imoveis.length,temChave('chave.claude'),COFRE.fim])")
    J("""()=>{const bt=(a,x={})=>{const b=document.createElement('button');b.dataset.a=a;Object.assign(b.dataset,x);document.querySelector('#tela').append(b);b.click();b.remove()},fm=(f,h)=>{const e=document.createElement('form');e.dataset.f=f;e.innerHTML=h;document.querySelector('#tela').append(e);e.requestSubmit();e.remove()},inp=(d,v)=>{const e=document.createElement('input');Object.assign(e.dataset,d);document.querySelector('#tela').append(e);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));e.remove()};
      bt('desc',{k:'claude'});bt('iaChave',{k:'claude'});bt('instaSai');bt('cor',{v:'#000000'});bt('tiraPessoa',{v:'1'});bt('addPessoa');bt('recomeca');bt('iniFim',{v:'zero'});bt('apagaExemplos');bt('adSai',{v:'meta'});bt('cpCria');bt('auSalva');
      fm('ini1','<input name=voce value=x><input name=nome value=GOLPE><input name=creci value=1><input name=fone value=61900001111>');fm('iaChave','<input name=chave value=sk-ant-dela><button>');fm('recomeca','<input name=palavra value=APAGAR>');fm('senha','<input name=s1 value=dominada99><input name=s2 value=dominada99>');
      inp({marca:'fone'},'61900001111');inp({eq:'0',k:'papel'},'aprova');inp({eu:''},'-1');inp({trava:''},'0')}"""); w(500)
    ok("2 nem com botão fabricado a corretora muda marca, equipe, conexões ou apaga tudo",J("JSON.stringify([S.marca,S.con,S.equipe.length,S.imoveis.length,temChave('chave.claude'),COFRE.fim])")==antes and J("S.eu===0&&!J.open&&S.equipe[0].papel==='corretor'"),J("[S.marca.nome,S.eu,J.open]"))
    J("(()=>{const i=S.imoveis.find(x=>x.quem===0&&S.pecas.some(p=>p.im===x.id&&p.st==='aprovada'));window.PA=S.pecas.find(p=>p.im===i.id&&p.st==='aprovada').id;const f=i.fotos[0];f.amb='LIGUE 61 90000-9999';f.ia=false;A.apagaIm({id:i.id})})()"); w()
    ok("3 peça aprovada não muda quando alguém mexe nas fotos da ficha depois",J("!JSON.stringify(pc(PA).f.fotos).includes('LIGUE')")); ok("3 corretora não apaga imóvel com peça aprovada",J("!J.open&&/marketing/.test($('#aviso').textContent)"))
    # 4. trocar senha, trava por tempo e espera por erros
    J("location.hash='ajustes'"); w(); g.click("[data-a=senhaDe][data-k='0']"); g.fill("#janela [name=s0]","naosei123"); g.fill("#janela [name=s1]","violeta99x"); g.fill("#janela [name=s2]","violeta99x"); g.click("#janela button.p"); g.wait_for_function("()=>/atual não confere/.test(document.querySelector('#senErro').textContent)"); ok("4 trocar a senha pede a atual",True)
    g.fill("#janela [name=s1]","12345678"); g.fill("#janela [name=s2]","12345678"); g.click("#janela button.p"); w(); ok("4 senha fácil é recusada",J("/adivinhar/.test(document.querySelector('#senErro').textContent)")); J("J.close()"); w()
    ok("4 fechada a janela, o que foi digitado some da página",J("document.querySelector('#janela').innerHTML===''"))
    J("window.MARCA=1;mexeu=Date.now()-31*6e4;setTimeout(trava,0)"); g.wait_for_function("()=>!window.MARCA&&typeof gPronto!=='undefined'&&gPronto"); w(); ok("4 tela parada trava e esconde tudo",J("trancada()&&!!document.querySelector('form[data-f=entrar]')&&document.body.classList.contains('sem')") and J("getComputedStyle(document.querySelector('#menu')).display")=="none")
    J("location.hash='imoveis'"); w(); ok("4 mudar o endereço não destrava",J("!!document.querySelector('form[data-f=entrar]')")); ok("4 travada, a página esquece os dados e a chave que os abre",J("!DK&&!DKr&&!!gFechado"))
    for _ in range(5): g.fill("[name=senha]","chute12345"); g.click("form[data-f=entrar] button.p"); g.wait_for_function("()=>/errada|Muitas/.test(document.querySelector('#entErro').textContent)&&!document.querySelector('form[data-f=entrar] button').disabled")
    g.fill("[name=senha]","margarida8"); g.select_option("[name=quem]","0"); g.click("form[data-f=entrar] button.p"); w(300); ok("4 depois de cinco erros, espera antes de aceitar outra",J("/Muitas senhas/.test(document.querySelector('#entErro').textContent)&&trancada()"))
    J("ERR.zera()"); g.select_option("[name=quem]","-1"); g.fill("[name=senha]","girassol77"); g.click("form[data-f=entrar] button.p"); g.wait_for_function("()=>!trancada()"); w(400); ok("4 o marketing entra na tela travada pela corretora e vê tudo de volta",J("S.eu===-1&&visiveis().length===S.imoveis.length&&temChave('chave.claude')&&COFRE.fim.claude==='0001'"))
    # 5. duas janelas
    J("salva()"); w(300); _,g2=abre(cx); g2.fill("[name=senha]","girassol77"); g2.click("form[data-f=entrar] button.p"); g2.wait_for_function("()=>!S.tranca"); g2.evaluate("(async()=>{S.marca.nome='Nome novo';await salva()})()"); J("(async()=>{S.marca.nome='Nome velho';await salva()})()"); w()
    ok("5 a janela antiga não grava por cima da nova, e avisa",J("gOutra&&/outra janela/.test($('#aviso').textContent)") and g2.evaluate("dbOp('readonly',s=>s.get(GK)).then(r=>r.porta.nome)")=="Nome novo"); g2.close(); cx.close()
    # 6. senha criada na versão anterior (só um resumo) é aceita e passa para o modo novo
    cx,g=abre(); J=g.evaluate; h=hashlib.pbkdf2_hmac("sha256",b"antiga12",b"a1b2c3",120000).hex()
    J(f"(async()=>{{S.dono={{nome:'Marta',sal:'a1b2c3',senha:'{h}'}};S.imoveis[0].det='texto de antes';await salva()}})()"); g.reload(); g.wait_for_function("()=>typeof gPronto!=='undefined'&&gPronto&&S.tranca"); g.fill("[name=senha]","antiga12"); g.click("form[data-f=entrar] button.p"); g.wait_for_function("()=>!S.tranca"); J("salva()"); g.wait_for_timeout(300)
    ok("6 a senha antiga funciona, os dados continuam e passam a ficar cifrados",J("cifrado()&&S.imoveis[0].det==='texto de antes'") and J("dbOp('readonly',s=>s.get(GK)).then(r=>r.c===1&&!r.estado)"))
    # 7. guardado que não dá para ler não é apagado nem abre sem senha
    J("dbOp('readwrite',s=>s.put({v:99,quando:5,dados:new Blob(['x'])},GK))"); g.reload(); g.wait_for_function("()=>typeof gPronto!=='undefined'&&gPronto"); g.wait_for_timeout(900)
    ok("7 dado que não abre: avisa, não entra como marketing e não grava por cima",J("S.tranca&&/Não consegui abrir/.test(document.querySelector('#tela').innerText)") and J("salva().then(()=>dbOp('readonly',s=>s.get(GK))).then(r=>r.v===99)")); cx.close()
    # 8. o que vai para a IA
    cx,g=abre(); J=g.evaluate; f=J("fichaTxt({...S.imoveis[0],det:'Sala ampla. Falar com João (61) 99999-8888 ou fulano@casa.example, www.casa.com.br. CPF 123.456.789-09. Tem 112 m2.'},'Sol da manhã')")
    ok("8 telefone, e-mail, site e CPF escritos na ficha não vão para a IA",not any(x in f for x in ("99999","@","www","123.456")) and "Tem 112 m2" in f and "Sala ampla" in f,f)
    ok("8 texto da IA com link, site ou arroba é recusado",J("['Veja em casa.com.br','Siga @corretor','chame em bit.ly/x'].every(foraDaRegra)&&!foraDaRegra('Sala com varanda. São 112 m² perto do parque.')")); ok("9 sem erro na página",er==[],er[:3]); b.close()
print(len(falhas),"falha(s)")
