# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/p5.py
# Precisa de Python com Playwright e do Chrome instalado.
import pathlib as _pl, tempfile as _tf, wave as _wv, math as _mt, struct as _st
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
def _trilha():
    c=_SAIDA+"trilha-teste.wav"; w=_wv.open(c,"wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050)
    w.writeframes(b"".join(_st.pack("<h",int(9000*_mt.sin(2*_mt.pi*330*n/22050))) for n in range(22050*20))); w.close(); return c
from playwright.sync_api import sync_playwright
U="file://"+_RAIZ+"estudio.html?exemplo"
D=_SAIDA+""
ok=lambda n,c,x="":print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
    g=b.new_page(viewport={"width":1440,"height":900},accept_downloads=True); g.on("pageerror",lambda e:er.append(str(e))); g.goto(U)
    J=g.evaluate; w=lambda t=200:g.wait_for_timeout(t)
    nav=J("[...document.querySelectorAll('#menu .nav')].filter(a=>getComputedStyle(a).display!=='none').map(a=>a.innerText.trim().replace(/\\n.*/s,''))")
    ok("1 barra lateral por função",nav==['Hoje','Imóveis','Divulgar imóvel','Vídeo das fotos','Post e story','Texto de anúncio','Tratar fotos',"Marca d'água",'Comentários','Anúncios','Para revisar','Material','Ajustes'],nav)
    ok("1 lateral cabe em 900 de altura",J("(()=>{const m=document.querySelector('#menu');return m.scrollHeight<=m.clientHeight+1})()"),J("[document.querySelector('#menu').scrollHeight,document.querySelector('#menu').clientHeight]"))
    g.screenshot(path=D+"p5-hoje.png")
    # vídeo das fotos
    g.click("#menu a[href='#video']"); w()
    ok("2 vídeo: título e item marcado",J("document.querySelector('h1').innerText")=='Vídeo das fotos' and J("document.querySelector('#menu [aria-current]').getAttribute('href')")=='#video')
    ok("2 vídeo: só o formato vídeo",J("S.criar.fmts.join()")=='video' and J("document.querySelector('[data-a=gerar]').innerText")=='Criar vídeo')
    ok("2 vídeo: ordem do passeio aparece",J("document.querySelectorAll('.cam li').length")>=2)
    ok("2 vídeo: mais opções fechado",J("!document.querySelector('[data-a=mom]')"))
    g.click("[data-a=ferMais]"); w()
    ok("2 vídeo: mais opções abre e mantém foco",J("!!document.querySelector('[data-a=mom]')&&!document.querySelector('[data-a=vidEst]')&&document.activeElement.dataset.a==='ferMais'"))
    J("S.criar.im=1;S.criar.vid.ord=null;render()"); w()
    ok("2 vídeo: prévia espera o toque para gravar",J("filmeReal(pvVideo())&&!!document.querySelector('#pv .tocar')"))
    g.screenshot(path=D+"p5-video.png")
    n0=J("S.pecas.length"); g.click(".topo [data-a=gerar]"); g.wait_for_function("()=>location.hash==='#revisar'",timeout=8000); w()
    ok("2 vídeo: cria uma peça só e vai para revisar",J("S.pecas.length")==n0+1 and J("S.pecas[S.pecas.length-1].fmt")=='video',J("S.pecas.length"))
    # post e texto
    J("location.hash='post'"); w()
    ok("3 post: três formatos",J("S.criar.fmts.join()")=='post,story,carrossel' and J("document.querySelector('[data-a=gerar]').innerText")=='Criar 3 peças')
    g.click(".fmts [data-v=carrossel]"); w(); ok("3 post: tira o carrossel",J("document.querySelector('[data-a=gerar]').innerText")=='Criar 2 peças')
    g.screenshot(path=D+"p5-post.png")
    J("S.criar.mom='fechado';location.hash='texto'"); w()
    ok("4 texto: momento volta para novo",J("S.criar.mom")=='novo' and J("document.querySelector('[data-a=gerar]').disabled")==False and J("document.querySelector('#pv .textao')!==null"))
    J("location.hash='criar'"); w()
    ok("5 kit: volta com os cinco formatos",J("S.criar.fmts.length")==5 and J("document.querySelector('h1').innerText")=='Divulgar imóvel')
    # marca d'água
    J("location.hash='marca'"); w(600)
    ok("6 marca: prévia desenhada",J("(()=>{const c=document.querySelector('#fcv');return c&&c.width>500&&!!c.dataset.ok})()"))
    px=lambda:J("(()=>{const c=document.querySelector('#fcv'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let s=0;for(let i=0;i<d.length;i+=997)s+=d[i];return s})()")
    a=px(); g.click(".pos [data-v='0']"); w(500); bb=px()
    ok("6 marca: mudar posição muda a foto",a!=bb and J("document.querySelector('.pos [aria-pressed=true]').getAttribute('aria-label')")=='No alto, à esquerda')
    g.click("[data-a=ferTam][data-v=g]"); w(500); c=px(); ok("6 marca: tamanho muda a foto",c!=bb)
    J("(()=>{const r=document.querySelector('[data-fer=op]');r.value=40;r.dispatchEvent(new Event('input',{bubbles:true}))})()"); w(500); d=px(); ok("6 marca: intensidade muda a foto",d!=c and J("S.fer.mk.op")==40)
    g.click("[data-a=ferTipo][data-v=nome]"); w(500); ok("6 marca: só o nome",px()!=d)
    J("S.fer.mk={tipo:'logo',pos:8,tam:'m',op:85};render()"); w(500); g.screenshot(path=D+"p5-marca.png")
    dl=[]; g.on("download",lambda x:dl.append(x.suggested_filename)); nf=J("ferFs().length")
    g.click(".topo [data-a=ferBaixa]"); g.wait_for_function("()=>!S.fer.ocupado",timeout=15000); w(500)
    ok("6 marca: baixa uma foto por arquivo",len(dl)==nf and dl[0].endswith('-com-marca.jpg'),dl)
    # usar nas peças e desfazer
    ok("7 marca d'água só baixa",J("!document.querySelector('[data-a=ferUsa]')")); J("location.hash='fotos'"); w(600)
    i=J("S.fer.im"); g.click(".topo [data-a=ferUsa]"); g.wait_for_function("()=>!S.fer.ocupado",timeout=15000); w(300)
    ok("7 usar nas peças: fotos trocadas e original guardado",J(f"im({i}).fotos.every(f=>f.src&&f.src.startsWith('blob:')&&f.o&&f.tr)"))
    ok("7 aviso com desfazer",'Desfazer' in J("document.querySelector('#aviso').innerText"),J("document.querySelector('#aviso').innerText"))
    ok("7 botão voltar ao original aparece",J("!!document.querySelector('[data-a=ferOrigem]')"))
    g.click("[data-a=ferOrigem]"); w(300); ok("7 voltar ao original",J(f"im({i}).fotos.every(f=>!f.o&&!f.mk&&!f.src)"))
    # subir fotos
    g.click("[data-a=ferOrg][data-v=sub]"); w(); ok("8 subir: botão de escolher",J("document.querySelector('.solta b').innerText")=='Escolher fotos' and J("document.querySelector('[data-a=ferBaixa]').disabled"))
    R=_RAIZ+"fonte/fotos/"
    g.set_input_files("#arqsF",[R+"01-sala.jpg",R+"04-varanda.jpg"]); w(700)
    ok("8 subir: duas fotos e prévia",J("S.fer.sub.length")==2 and J("!!document.querySelector('#fcv').dataset.ok") and J("document.querySelector('[data-a=ferBaixa]').innerText.trim()")=='Baixar 2 fotos',J("document.querySelector('[data-a=ferBaixa]').innerText"))
    ok("8 subir: sem botão de usar nas peças",J("!document.querySelector('[data-a=ferUsa]')"))
    # tratar fotos
    J("location.hash='fotos'"); w(700); t1=px()
    g.click("[data-a=ferAntes][data-v='1']"); w(500); t0=px(); ok("9 tratar: antes e depois diferem",t0!=t1)
    g.click("[data-a=ferEst][data-v=luz]"); w(500); t2=px(); ok("9 tratar: mais luz clareia",t2>t1 and J("S.fer.antes")==False,[t1,t2])
    g.click("[data-a=ferEst][data-v=vivas]"); w(500); ok("9 tratar: cores vivas muda",px()!=t2)
    g.screenshot(path=D+"p5-fotos.png")
    dl.clear(); g.click(".topo [data-a=ferBaixa]"); g.wait_for_function("()=>!S.fer.ocupado",timeout=15000); w(500)
    ok("9 tratar: baixa tratadas",len(dl)==2 and dl[0]=='01-foto-1-tratada.jpg',dl)
    J("document.documentElement.dataset.tema='escuro';location.hash='marca'"); w(600); g.screenshot(path=D+"p5-escuro.png")
    ok("10 computador sem sobra horizontal",J("document.documentElement.scrollWidth<=innerWidth"))
    # celular
    m=b.new_page(viewport={"width":390,"height":844},has_touch=True,is_mobile=True); m.on("pageerror",lambda e:er.append(str(e))); m.goto(U); M=m.evaluate; m.wait_for_timeout(300)
    nv=M("[...document.querySelectorAll('#menu .nav')].filter(a=>getComputedStyle(a).display!=='none').map(a=>a.querySelector('span').innerText.trim())")
    ok("11 celular: cinco botões embaixo",nv==['Hoje','Imóveis','Criar','Revisar','Material'],nv)
    m.tap("#menu a.hub"); m.wait_for_timeout(300); ok("11 celular: Criar abre as seis funções, mais Comentários e Anúncios",M("document.querySelectorAll('.hubc').length")==8 and M("location.hash")=='#ferramentas')
    m.screenshot(path=D+"p5-m-hub.png")
    for h in ['video','post','texto','fotos','marca','ferramentas']:
        M(f"location.hash='{h}'"); m.wait_for_timeout(600)
        ok(f"11 celular {h}: sem sobra",M("document.documentElement.scrollWidth<=innerWidth"),M("document.documentElement.scrollWidth"))
        pq=M("[...document.querySelectorAll('#tela button,#tela a.bt,#tela select,#tela a.hubc,#tela input')].filter(e=>e.offsetParent&&(e.getBoundingClientRect().height<43.5)).map(e=>e.outerHTML.slice(0,70)+' '+Math.round(e.getBoundingClientRect().height))")
        ok(f"11 celular {h}: toque de 44",not pq,pq[:4])
        ok(f"11 celular {h}: Criar marcado",M("document.querySelector('#menu a.hub').hasAttribute('aria-current')"))
        m.screenshot(path=D+f"p5-m-{h}.png")
    print("erros",er); b.close()
