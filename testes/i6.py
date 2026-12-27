# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/i6.py
# Precisa de Python com Playwright e do Chrome instalado.
import pathlib as _pl, tempfile as _tf, wave as _wv, math as _mt, struct as _st
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
def _trilha():
    c=_SAIDA+"trilha-teste.wav"; w=_wv.open(c,"wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050)
    w.writeframes(b"".join(_st.pack("<h",int(9000*_mt.sin(2*_mt.pi*330*n/22050))) for n in range(22050*20))); w.close(); return c
from playwright.sync_api import sync_playwright
U="file://"+_RAIZ+"estudio.html"
O=_SAIDA+""
ok=lambda n,c,x="":print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
    cx=b.new_context(viewport={"width":1440,"height":900}); g=cx.new_page(); g.on("pageerror",lambda e:er.append(str(e))); g.goto(U); J=g.evaluate; w=lambda t=350:g.wait_for_timeout(t)
    g.wait_for_function("()=>gPronto",timeout=8000); w()
    ok("1 primeira vez abre a boas-vindas, sem menu",J("location.hash==='#inicio'&&document.body.classList.contains('sem')") and J("document.querySelector('h1').innerText")=="Bem-vindo")
    g.screenshot(path=O+"i6-1.png")
    g.fill("[name=voce]","Marta Dias"); g.fill("[name=nome]","Imobiliária Lago Sul"); g.fill("[name=creci]","CRECI-DF 12345 J"); g.fill("[name=fone]","(61) 91234-0000"); g.click(".cores [data-v='#1F4E9E']"); w()
    ok("1 escolher a cor não apaga o que foi digitado",J("document.querySelector('[name=nome]').value")=="Imobiliária Lago Sul" and J("S.marca.cor")=="#1F4E9E")
    g.click("form[data-f=ini1] button.p"); w(); ok("1 marca e nome guardados",J("S.marca.nome==='Imobiliária Lago Sul'&&S.marca.creci==='CRECI-DF 12345 J'&&S.dono.nome==='Marta Dias'") and 'Passo 2 de 4' in J("document.querySelector('#tela').innerText"))
    ok("1 as peças de exemplo já assinam com a marca nova",J("S.pecas.every(p=>p.fmt==='texto'||p.texto.includes('CRECI-DF 12345 J'))"))
    g.fill("[name=s1]","segredo1"); g.fill("[name=s2]","segredo1"); g.click("form[data-f=ini2] button.p"); g.wait_for_function("()=>Math.round(S.ini)===3",timeout=8000); w()
    ok("2 senha criada no primeiro acesso",J("temSenhas()&&!S.tranca&&S.eu===-1")); ok("3 passo da IA mostra as duas IAs",J("document.querySelectorAll('.ini .pl-b[data-a=iaVer]').length")==2 and J("document.querySelector('.ini [data-a=iniVai]').innerText")=="Agora não")
    g.screenshot(path=O+"i6-3.png"); g.click(".ini [data-a=iniVai]"); w(); g.screenshot(path=O+"i6-4.png")
    g.click("[data-a=iniFim][data-v=zero]"); w(500)
    ok("4 começar com os meus imóveis apaga os exemplos",J("S.imoveis.length===0&&S.pecas.length===0&&location.hash==='#imoveis'") and J("localStorage.getItem('mkt.pronto')")=="1")
    w(1000); g.reload(); g.wait_for_function("()=>gPronto",timeout=8000); w(); ok("5 da segunda vez não mostra a boas-vindas",J("!document.querySelector('.ini')&&S.tranca&&document.querySelector('.entrar b').textContent==='Imobiliária Lago Sul'"),J("location.hash"))
    # outro aparelho: pular e olhar o exemplo, depois apagar os exemplos
    c2=b.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True); m=c2.new_page(); m.on("pageerror",lambda e:er.append(str(e))); m.goto(U); m.wait_for_function("()=>gPronto",timeout=8000); m.wait_for_timeout(400); M=m.evaluate
    ok("6 celular: boas-vindas sem sobra e com toque de 44",M("document.documentElement.scrollWidth<=innerWidth") and not M("[...document.querySelectorAll('#tela button,#tela input')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<43.5).map(e=>e.outerHTML.slice(0,60))"),M("[...document.querySelectorAll('#tela button,#tela input')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<43.5).map(e=>e.outerHTML.slice(0,60)+' '+Math.round(e.getBoundingClientRect().height))"))
    m.screenshot(path=O+"i6-m1.png"); m.tap("[data-a=iniFim][data-v=exemplo]"); m.wait_for_timeout(500)
    ok("6 pular leva ao exemplo, com a faixa",M("location.hash==='#hoje'&&!!document.querySelector('.faixa-ex')&&S.imoveis.length===6"))
    M("(()=>{salvaIm({tipo:'Casa',neg:'venda',bairro:'Lago Norte',preco:900000,q:3,v:2,m:200,dest:'Quintal grande',det:'Casa térrea.'},[],{aut:true,quem:-1})})()"); m.tap("[data-a=apagaExemplos]"); m.wait_for_timeout(500)
    ok("6 apagar os exemplos deixa só o imóvel da pessoa",M("S.imoveis.length===1&&S.imoveis[0].bairro==='Lago Norte'&&!document.querySelector('.faixa-ex')"),M("S.imoveis.map(i=>i.bairro)"))
    m.tap("#aviso [data-a=desfaz]"); m.wait_for_timeout(400); ok("6 desfazer devolve os exemplos",M("S.imoveis.length")==7)
    print("erros",er); b.close()
