# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/ig6.py
# Precisa de Python com Playwright e do Chrome instalado.
import pathlib as _pl, tempfile as _tf, wave as _wv, math as _mt, struct as _st
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
def _trilha():
    c=_SAIDA+"trilha-teste.wav"; w=_wv.open(c,"wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050)
    w.writeframes(b"".join(_st.pack("<h",int(9000*_mt.sin(2*_mt.pi*330*n/22050))) for n in range(22050*20))); w.close(); return c
from playwright.sync_api import sync_playwright
U="file://"+_RAIZ+"estudio.html?exemplo"
O=_SAIDA+""
ok=lambda n,c,x="":print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
    g=b.new_page(viewport={"width":1440,"height":1000}); g.on("pageerror",lambda e:er.append(str(e))); g.goto(U+"#ajustes"); J=g.evaluate; w=lambda t=350:g.wait_for_timeout(t)
    g.wait_for_function("()=>gPronto",timeout=8000); J("S.aba='ia';render()"); w()
    ok("cartão do Instagram em Ajustes",'Instagram' in J("document.querySelector('#tela').innerText") and J("typeof AIG==='object'&&A.instaPublica===AIG.instaPublica"))
    g.screenshot(path=O+"ig6-ajustes.png",full_page=True)
    J("(()=>{S.pecas.filter(p=>p.im===1).forEach(p=>{p.st='aprovada'});S.fMat='aprovada';location.hash='material'})()"); w(500)
    ok("botão do Instagram nas peças aprovadas",J("document.querySelectorAll('[data-a^=insta]').length")>=1,J("document.querySelector('#tela').innerText")[:200])
    g.screenshot(path=O+"ig6-material.png")
    print("  rótulos:",J("[...document.querySelectorAll('[data-a^=insta]')].map(b=>b.textContent.trim())"))
    print("erros",er); b.close()
