# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/s6.py
# Precisa de Python com Playwright e do Chrome instalado.
import pathlib as _pl, tempfile as _tf, wave as _wv, math as _mt, struct as _st
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
def _trilha():
    c=_SAIDA+"trilha-teste.wav"; w=_wv.open(c,"wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050)
    w.writeframes(b"".join(_st.pack("<h",int(9000*_mt.sin(2*_mt.pi*330*n/22050))) for n in range(22050*20))); w.close(); return c
import subprocess,zipfile,os
from playwright.sync_api import sync_playwright
U="file://"+_RAIZ+"estudio.html?exemplo"
O=_SAIDA+"s6/"; os.makedirs(O,exist_ok=True)
ok=lambda n,c,x="":print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
    g=b.new_page(viewport={"width":1440,"height":900},accept_downloads=True); g.on("pageerror",lambda e:er.append(str(e))); g.goto(U); J=g.evaluate; w=lambda t=300:g.wait_for_timeout(t)
    g.wait_for_function("()=>gPronto",timeout=8000); ok("ações de saída ligadas",J("typeof AS==='object'&&A.baixar===AS.baixar&&A.baixarTudo===AS.baixarTudo&&A.partilha===AS.partilha"))
    # aprova as peças do imóvel 1 (vídeo e carrossel) e cria post e texto
    J("(()=>{['post','texto','story'].forEach(f=>nova(1,f));S.pecas.filter(p=>p.im===1).forEach(p=>{p.st='aprovada'});S.fMat='aprovada';location.hash='material'})()"); w(500)
    g.screenshot(path=O+"material.png")
    def baixa(sel,tmo=60000):
        with g.expect_download(timeout=tmo) as d: g.click(sel)
        x=d.value; c=O+x.suggested_filename; x.save_as(c); return c
    pid=J("S.pecas.find(p=>p.im===1&&p.fmt==='post').id"); btn=J(f"(()=>{{const c=[...document.querySelectorAll('[data-a=baixar]')];return c.length}})()"); print("  botões baixar:",btn)
    # botão baixar do cartão do post
    J(f"(()=>{{const e=[...document.querySelectorAll('[data-id=\"{pid}\"]')][0];const c=e.closest('.mini,.cartao,article,div');window._b=(c.parentElement.querySelector('[data-a=baixar]')||document.querySelector('[data-a=baixar]'));window._b.setAttribute('data-teste','1')}})()")
    c=baixa("[data-teste='1']"); tam=subprocess.run(["python3","-c",f"from PIL import Image;print(Image.open('{c}').size)"],capture_output=True,text=True).stdout.strip(); print("  ",os.path.basename(c),tam)
    ok("baixar uma peça devolve arquivo de verdade",os.path.getsize(c)>20000,c)
    c=baixa("[data-a=baixarTudo][data-id='1']",120000); z=zipfile.ZipFile(c); nomes=z.namelist(); print("  ",os.path.basename(c),nomes)
    ok("baixar tudo: zip íntegro com imagem, texto, legendas e vídeo",z.testzip() is None and any(n.endswith('.png') for n in nomes) and any(n.endswith('.txt') for n in nomes) and any(n.endswith('.mp4') or n.endswith('.webm') for n in nomes),nomes)
    z.extractall(O+"zip")
    print("erros",er); b.close()
