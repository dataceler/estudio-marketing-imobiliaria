# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/g6.py
# Precisa de Python com Playwright e do Chrome instalado.
import pathlib as _pl, tempfile as _tf, wave as _wv, math as _mt, struct as _st
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
def _trilha():
    c=_SAIDA+"trilha-teste.wav"; w=_wv.open(c,"wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050)
    w.writeframes(b"".join(_st.pack("<h",int(9000*_mt.sin(2*_mt.pi*330*n/22050))) for n in range(22050*20))); w.close(); return c
from playwright.sync_api import sync_playwright
U="file://"+_RAIZ+"estudio.html?exemplo"
R=_RAIZ+"fonte/fotos/"
ok=lambda n,c,x="":print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
    g=b.new_page(viewport={"width":1440,"height":900}); g.on("pageerror",lambda e:er.append(str(e))); g.goto(U); J=g.evaluate; w=lambda t=300:g.wait_for_timeout(t)
    g.wait_for_function("()=>gPronto",timeout=8000)
    # agente entende as funções novas
    J("pedir('põe a marca d\\'água nas fotos do Sudoeste')"); w(); f=J("S.conversa[S.conversa.length-1]")
    ok("agente: marca d'água com imóvel",f["bt"][1]=="marca" and "Sudoeste" in f["t"] and J("S.fer.org==='im'&&S.fer.im===3"),f)
    J("pedir('trata as fotos do Noroeste')"); w(); f=J("S.conversa[S.conversa.length-1]"); ok("agente: tratar fotos",f["bt"][1]=="fotos" and J("S.fer.im===2"),f)
    J("pedir('quero colocar a logo nas fotos')"); f=J("S.conversa[S.conversa.length-1]"); ok("agente: logo nas fotos sem imóvel",f["bt"][1]=="marca",f)
    J("pedir('faz um vídeo do Noroeste')"); f=J("S.conversa[S.conversa.length-1]"); ok("agente: vídeo continua funcionando",'vídeo' in f["t"],f)
    # fotos subidas viram fotos de um imóvel
    J("location.hash='fotos'"); w(); g.click("[data-a=ferOrg][data-v=sub]"); w(); g.set_input_files("#arqsF",[R+"01-sala.jpg",R+"04-varanda.jpg"]); w(700)
    ok("guardar: botão aparece",J("!!document.querySelector('[data-a=ferGuardaEm]')")); g.click(".topo [data-a=ferGuardaEm]"); w(); n0=J("im(5).fotos.length"); g.select_option("#janela [name=im]","5"); g.click("#janela button.p"); g.wait_for_function("()=>!document.querySelector('#janela').open",timeout=15000); w()
    ok("guardar: fotos entram no imóvel já tratadas",J("im(5).fotos.length")==n0+2 and J(f"im(5).fotos.slice({n0}).every(f=>f.tr&&f.o&&f.src.startsWith('blob:')&&f.src!==f.o)"),J(f"JSON.stringify(im(5).fotos.slice({n0}).map(f=>[!!f.mk,!!f.o]))"))
    ok("guardar: tela passa a mostrar o imóvel",J("S.fer.org==='im'&&S.fer.im===5&&S.fer.sub.length===0"))
    w(1200); g.reload(); g.wait_for_function("()=>gPronto",timeout=8000); w(500)
    ok("guardar: depois de recarregar a foto com marca abre",J(f"(async()=>{{const f=im(5).fotos[{n0}],a=new Image();a.src=f.src;await a.decode();const b=new Image();b.src=f.o;await b.decode();return a.naturalWidth>100&&b.naturalWidth>100}})()"))
    ok("nota dos portais na marca d'água",'não aceitam logotipo' in J("(location.hash='marca',render(),document.querySelector('#tela').innerText)"))
    ok("lateral cabe em 900",J("(()=>{const m=document.querySelector('#menu');return m.scrollHeight<=m.clientHeight+1})()"),J("[document.querySelector('#menu').scrollHeight,document.querySelector('#menu').clientHeight]"))
    g.screenshot(path=_SAIDA+"g6-marca.png")
    J("S.aba='ia';location.hash='ajustes'"); w(); g.screenshot(path=_SAIDA+"g6-ia.png")
    print("erros",er); b.close()
