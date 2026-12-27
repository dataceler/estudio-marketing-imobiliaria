# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/ceu6.py
# Precisa de Python com Playwright e do Chrome instalado.
from entrada import ENTRADA, ABRE, espera
import pathlib as _pl, tempfile as _tf, wave as _wv, math as _mt, struct as _st
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
def _trilha():
    c=_SAIDA+"trilha-teste.wav"; w=_wv.open(c,"wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050)
    w.writeframes(b"".join(_st.pack("<h",int(9000*_mt.sin(2*_mt.pi*330*n/22050))) for n in range(22050*20))); w.close(); return c
import subprocess,time
from playwright.sync_api import sync_playwright
D=_RAIZ+""
O=_SAIDA+""
ok=lambda n,c,x="":print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
sv=subprocess.Popen(["node","servidor.mjs"],cwd=D,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
try:
    espera(5191)
    with sync_playwright() as p:
        b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
        g=b.new_page(viewport={"width":1440,"height":900}); g.on("pageerror",lambda e:er.append(str(e))); g.goto("http://127.0.0.1:5191"+ABRE); J=g.evaluate; w=lambda t=300:g.wait_for_timeout(t)
        g.wait_for_function("() => (gPronto)",timeout=8000); J("Object.assign(S.fer,{org:'im',im:3,n:0});location.hash='fotos'"); w(600)
        ok("sem ChatGPT: oferece conectar",J("!!document.querySelector('.iaf [data-a=vaiIA]')"))
        g.click(".iaf [data-a=vaiIA]"); w(); ok("vai para a aba de IA",J("location.hash==='#ajustes'&&S.aba==='ia'")); g.click("[data-a=iaAssina][data-k=chatgpt]"); w(1500)
        J("location.hash='fotos'"); w(600); g.click("[data-a=ferCeuFaz]"); t0=time.time(); g.wait_for_function("() => (!S.fer.ceu)",timeout=290000); print("  segundos",round(time.time()-t0), "| aviso:",J("document.querySelector('#aviso').innerText")); w(800)
        ok("céu trocado pela assinatura do ChatGPT",J("!!im(3).fotos[0].c"))
        g.screenshot(path=O+"ceu6-depois.png"); g.click("[data-a=ferAntes][data-v='1']"); w(700); g.screenshot(path=O+"ceu6-antes.png")
        ok("botão de voltar o céu original",J("!!document.querySelector('[data-a=ferCeuTira]')"))
        print("erros",er); b.close()
finally:
    sv.terminate()
