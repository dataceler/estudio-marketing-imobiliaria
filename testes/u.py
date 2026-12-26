# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/u.py
# Precisa de Python com Playwright e do Chrome instalado.
import pathlib as _pl, tempfile as _tf, wave as _wv, math as _mt, struct as _st
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
def _trilha():
    c=_SAIDA+"trilha-teste.wav"; w=_wv.open(c,"wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050)
    w.writeframes(b"".join(_st.pack("<h",int(9000*_mt.sin(2*_mt.pi*330*n/22050))) for n in range(22050*20))); w.close(); return c
from playwright.sync_api import sync_playwright
U="file://"+_RAIZ+"estudio.html?exemplo"
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
    m=b.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True); m.on("pageerror",lambda e:er.append(str(e))); m.goto(U)
    for eu in (-1,0):
        m.evaluate(f"S.eu={eu};location.hash='revisar';render()"); m.wait_for_timeout(200)
        print(eu,m.evaluate("[...document.querySelectorAll('.acao .bt')].map(b=>{const r=b.getBoundingClientRect();return [b.textContent.trim(),Math.round(r.left),Math.round(r.right),Math.round(r.height),b.scrollWidth>b.clientWidth]})"))
    m.screenshot(path=_SAIDA+"u.png")
    g=b.new_page(viewport={"width":1440,"height":900}); g.on("pageerror",lambda e:er.append(str(e))); g.goto(U)
    for h in ["hoje","imoveis","imovel/3","criar","revisar","material","relatorio/3","ajustes","inicio"]:
        g.evaluate(f"location.hash='{h}'"); g.wait_for_timeout(100); o=g.evaluate("document.documentElement.scrollWidth-innerWidth")
        if o: print("sobra",h,o)
    print("Clara no código:",g.evaluate("document.documentElement.outerHTML.replaceAll('Águas Claras','').includes('Clara')"),"| erros",er); b.close()
