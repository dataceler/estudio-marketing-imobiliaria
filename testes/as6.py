# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/as6.py
# Precisa de Python com Playwright e do Chrome instalado.
from entrada import ENTRADA, ABRE, espera
import pathlib as _pl, tempfile as _tf, wave as _wv, math as _mt, struct as _st
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
def _trilha():
    c=_SAIDA+"trilha-teste.wav"; w=_wv.open(c,"wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050)
    w.writeframes(b"".join(_st.pack("<h",int(9000*_mt.sin(2*_mt.pi*330*n/22050))) for n in range(22050*20))); w.close(); return c
import subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
D=_RAIZ+""
R=D+"fonte/fotos/"
ok=lambda n,c,x="":print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
sv=subprocess.Popen(["node","servidor.mjs"],cwd=D,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
try:
    espera(5191); est=json.load(urllib.request.urlopen("http://127.0.0.1:5191/estado")); print("estado",est)
    # pedido de fora (sem origem certa) é recusado
    try:
        q=urllib.request.Request("http://127.0.0.1:5191/ia",data=b'{"ia":"claude"}',headers={"content-type":"application/json","origin":"http://evil.example"}); urllib.request.urlopen(q); ok("pedido de outra origem recusado",False)
    except Exception as e: ok("pedido de outra origem recusado",'403' in str(e),str(e))
    with sync_playwright() as p:
        b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
        g=b.new_page(viewport={"width":1440,"height":900}); g.on("pageerror",lambda e:er.append(str(e))); g.goto("http://127.0.0.1:5191"+ABRE); J=g.evaluate; w=lambda t=300:g.wait_for_timeout(t)
        W=lambda e,timeout=30000: g.wait_for_function("() => ("+e+")",timeout=timeout)
        W("gPronto",timeout=8000); ok("aplicativo abre pelo programa local",J("temPonte()&&!!S.ia.ponte"))
        J("S.aba='ia';location.hash='ajustes'"); w()
        for k in ["claude","chatgpt"]:
            if not est[k]["assinatura"]: print("pulei",k,"(sem assinatura logada nesta máquina)"); continue
            ok(f"{k}: conta encontrada neste computador",'Encontradas neste computador' in J("document.querySelector('#tela').innerText")); g.click(f".pl [data-a=iaAssina][data-k={k}]"); W(f"S.con.{k}"); w(); g.click(f".pl-b[data-k={k}]"); W("/Conectado pela assinatura/.test(document.querySelector('#tela').innerText)")
            ok(f"{k}: conectado pela assinatura",J(f"S.con.{k}&&S.ia.modo.{k}==='assinatura'") and 'Conectado pela assinatura' in J("document.querySelector('#tela').innerText"),J("document.querySelector('#tela').innerText")[:300])
            g.click(f"[data-a=iaTesta][data-k={k}]"); W(f"S.ia.teste.{k}&&!S.ia.teste.{k}.rodando",timeout=150000)
            t=J(f"S.ia.teste.{k}"); ok(f"{k}: pedido real pela assinatura",t.get("ok"),t); print("  ",t)
            if k=="claude":
                nf=J("im(6).fotos.length"); J("(()=>{location.hash='imovel/6';})()"); w(); J("document.querySelector('#arqs').dataset.p=6"); g.set_input_files("#arqs",[R+"04-varanda.jpg",R+"07-banheiro.jpg"])
                W(f"/reconhec|Não deu|Dê o nome/.test(document.querySelector('#aviso').innerText)",timeout=170000); print("  aviso:",J("document.querySelector('#aviso').innerText")); a=J(f"im(6).fotos.slice({nf}).map(f=>f.amb)")
                ok("claude: ambientes lidos pela imagem, de verdade",a==["Varanda","Banheiro"],a)
                J("S.criar.im=1;location.hash='video'"); w(700); g.click("[data-a=camIA]"); W("!camIAon",timeout=175000); v=J("S.criar.vid"); print("  aviso:",J("document.querySelector('#aviso').innerText"),"| motivo:",(v.get("ia") or {}).get("motivo"))
                ok("claude: capa e ordem do vídeo escolhidas olhando as fotos, de verdade",bool(v.get("ia")) and isinstance(v.get("ord"),list) and len(v["ord"])>=2 and v.get("capa") in v["ord"],v)
                J("S.aba='ia';location.hash='ajustes'"); w(); J("S.ia.ver='claude';render()"); w(); g.click("[data-a=desc][data-k=claude]"); w(); g.click("[data-a=iaVer][data-k='']"); w()
        cons=[]; g.on("console",lambda m:cons.append(m.text) if m.type=="error" else None)
        J("location.hash='revisar'"); w(); vid=J("S.pecas.find(p=>p.fmt==='video').id"); J(f"S.rev={vid};render()"); w(); g.click("#pv .tocar"); g.wait_for_selector("#pv video",timeout=60000)
        ok("vídeo grava com a proteção do programa local ligada",True); ok("sem erro de política de segurança",not [c for c in cons if 'Content Security' in c or 'CSP' in c],cons[:3])
        import urllib.request
        for corpo,nome in [(b'{"ia":"chatgpt","pedido":"constructor","imagem":"x"}',"pedido herdado é recusado")]:
            try:
                q=urllib.request.Request("http://127.0.0.1:5191/imagem",data=corpo,headers={"content-type":"application/json","origin":"http://127.0.0.1:5191"}); urllib.request.urlopen(q); ok(nome,False)
            except Exception as e: ok(nome,'400' in str(e),str(e))
        try:
            urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:5191/estado",headers={"origin":"http://outro.example"})); ok("estado não responde a outro site",False)
        except Exception as e: ok("estado não responde a outro site",'403' in str(e),str(e))
        print("erros",er); b.close()
finally:
    sv.terminate()
