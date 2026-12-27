# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/p4.py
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
    g=b.new_page(viewport={"width":1440,"height":900}); g.on("pageerror",lambda e:er.append(str(e))); g.goto(U)
    J=g.evaluate; w=lambda t=150:g.wait_for_timeout(t)
    # 1 revisar: peça de exemplo é passeio e toca o vídeo real
    J("location.hash='revisar'"); w()
    vid=J("S.pecas.find(p=>p.fmt==='video').id"); J(f"S.rev={vid};render()"); w()
    ok("1 vídeo de verdade espera o toque",J("filmeReal(pc(S.rev))&&!!document.querySelector('#pv .tocar')"))
    tr=J("[...document.querySelectorAll('.trechos li b')].map(x=>x.textContent)")
    ok("1 trechos na ordem do caminho",tr==['1. Fachada','2. Sala','3. Cozinha','4. Varanda','5. Suíte'],tr)
    ok("1 linha diz o tipo",'Passeio pelas fotos' in J("document.querySelector('#pv').parentElement.innerText"))
    g.screenshot(path=D+"p4-rev.png")
    # 2 criar: caminho sugerido e reordenar
    J("location.hash='criar'"); w()
    cam=lambda:J("[...document.querySelectorAll('.cam li b')].map(x=>x.textContent)")
    c0=cam(); ok("2 caminho sugerido do imóvel 6",c0==['Cozinha','Suíte','Banheiro'],c0)
    g.click(".cam li:first-child [data-v='1']"); w()
    c1=cam(); ok("2 mover para depois",c1==['Suíte','Cozinha','Banheiro'],c1)
    ok("2 aviso da mudança",'parada 2' in J("document.querySelector('#aviso').innerText"))
    ok("2 foco continua no botão",J("document.activeElement&&document.activeElement.dataset.a")=='camMove',J("document.activeElement&&document.activeElement.outerHTML.slice(0,80)"))
    ok("2 primeiro não sobe, último não desce",J("document.querySelector('.cam li:first-child [data-v=\"-1\"]').disabled&&document.querySelector('.cam li:last-child [data-v=\"1\"]').disabled"))
    g.screenshot(path=D+"p4-criar.png",full_page=True)
    # 5 gerar com ordem própria e tirar trecho
    g.click(".so-largo [data-a=gerar]"); w(200)
    ok("3 passo diz de onde vem",J("document.querySelector('.passos').innerText").count('Neste aparelho')>=1 and 'passeio pelas fotos' in J("document.querySelector('.passos').innerText"),J("document.querySelector('.passos').innerText"))
    g.wait_for_function("()=>!S.gerando",timeout=20000); w(300)
    np=J("(()=>{const p=S.pecas.filter(x=>x.fmt==='video').pop();S.rev=p.id;render();return [p.vid.est,p.vid.mov,p.vid.ord,p.im]})()"); w()
    ok("5 peça guarda tipo, movimento e ordem",np==['passeio','suave',[1,0,2],6],np)
    tr=J("[...document.querySelectorAll('.trechos li b')].map(x=>x.textContent)"); ok("5 trechos na ordem escolhida",tr==['1. Suíte','2. Cozinha','3. Banheiro'],tr)
    g.click(".trechos li:nth-child(2) [data-a=trechoFora]"); w()
    tr=J("[...document.querySelectorAll('.trechos li b')].map(x=>x.textContent)"); ok("5 tirar trecho",tr==['1. Suíte','2. Banheiro'],tr)
    ok("5 com dois trechos não dá para tirar mais",J("document.querySelectorAll('[data-a=trechoFora]').length")==0)
    g.click("#aviso button"); w()
    tr=J("[...document.querySelectorAll('.trechos li b')].map(x=>x.textContent)"); ok("5 desfazer devolve o trecho",len(tr)==3,tr)
    g.click("#pv [data-a=tocar]"); w(1300)
    ok("5 tocar grava o vídeo de verdade",'Montando o vídeo' in J("document.querySelector('#pv').innerText"),J("document.querySelector('#pv').innerText"))
    # 4 e 6
    J("location.hash='criar'"); w()
    ok("6 ordem própria continua ao voltar",cam()==['Suíte','Cozinha','Banheiro'],cam())
    g.click("[data-a=camAuto]"); w(); ok("6 voltar à ordem sugerida",cam()==['Cozinha','Suíte','Banheiro'],cam())
    g.click(".cam li:first-child [data-v='1']"); w(); g.select_option("[data-criar=im]","1"); w()
    ok("6 trocar de imóvel zera a ordem",J("S.criar.vid.ord")==None and cam()==['Fachada','Sala','Cozinha','Varanda','Suíte'],cam())
    # agente
    J("location.hash='hoje'"); w()
    # 8 celular
    m=b.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True); m.on("pageerror",lambda e:er.append(str(e))); m.goto(U)
    for h in ("criar","revisar"):
        m.evaluate(f"location.hash='{h}'"); m.wait_for_timeout(200)
        if h=="revisar": m.evaluate(f"S.rev={vid};render()"); m.wait_for_timeout(150)
        ok(f"8 celular sem sobra em {h}",m.evaluate("document.documentElement.scrollWidth-innerWidth")==0)
        pq=m.evaluate("[...document.querySelectorAll('.cam .bola,.trechos .bt,[data-a=vidEst]')].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]}).filter(r=>r[0]<44||r[1]<44)")
        ok(f"8 toque de 44 px em {h}",pq==[],pq)
        m.screenshot(path=D+f"p4-m-{h}.png",full_page=True)
    for h in ("criar","revisar"):
        g.evaluate(f"location.hash='{h}'"); w(); ok(f"8 computador sem sobra em {h}",J("document.documentElement.scrollWidth-innerWidth")==0)
    J("document.documentElement.dataset.tema='escuro';location.hash='criar';S.criar.vid.est='passeio';render()"); w(); g.screenshot(path=D+"p4-escuro.png",full_page=True)
    print("erros",er); b.close()
