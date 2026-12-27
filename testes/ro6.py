# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/ro6.py
# A IA escolhe a capa e a ordem das fotos do vídeo: o pedido que sai, o que a tela faz com a resposta, a capa no vídeo gravado
# e a capa do Reels na publicação. Usa uma IA e uma Meta de mentira nesta máquina: nada sai para as contas de verdade.
# Precisa de Python com Playwright e do Chrome instalado. O trecho do vídeo grava de verdade e leva uns vinte segundos.
from entrada import ENTRADA, ABRE, com_ia
import pathlib as _pl, tempfile as _tf, json, os, shutil, subprocess, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
CASA=_tf.mkdtemp(prefix="mkt-casa-")+"/"; PORTA="5184"; SV=f"http://127.0.0.1:{PORTA}"; META_PORTA=5185; META=f"http://127.0.0.1:{META_PORTA}"
falhas=[0]
def ok(n,c,x=""):
    print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
    if not c: falhas[0]+=1
ped=[]; prox={"r":None}
def anth(route,req):
    h={"access-control-allow-origin":"*","content-type":"application/json"}
    if req.method=="OPTIONS": return route.fulfill(status=204,headers={"access-control-allow-origin":"*","access-control-allow-headers":"*"})
    if "/v1/models" in req.url: return route.fulfill(status=200,headers=h,body=json.dumps({"data":[{"id":"claude-opus-5-6"}]}))
    b=json.loads(req.post_data); ped.append(b)
    if prox["r"]=="ERRO": return route.fulfill(status=429,headers=h,body=json.dumps({"type":"error","error":{"type":"rate_limit_error","message":"rate"}}))
    route.fulfill(status=200,headers=h,body=json.dumps({"stop_reason":"end_turn","content":[{"type":"text","text":json.dumps(prox["r"])}]}))
U=com_ia(5162,anth=anth)
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
    cx=b.new_context(viewport={"width":1440,"height":900});
    g=cx.new_page(); g.on("pageerror",lambda e:er.append(str(e))); g.goto(U); J=g.evaluate; w=lambda t=250:g.wait_for_timeout(t)
    W=lambda e,timeout=20000: g.wait_for_function("() => ("+e+")",timeout=timeout)
    W("gPronto",8000); J("S.criar.im=1;location.hash='video'"); w(500)
    cam=lambda: J("[...document.querySelectorAll('.cam li b')].map(b=>b.textContent)"); capa=lambda: J("document.querySelector('.cam li.capa b')?.textContent")
    tela=lambda: J("document.querySelector('#tela').innerText")
    ok("1 a ordem sugerida vem de fora para dentro e a capa é a primeira foto",cam()==['Fachada','Sala','Cozinha','Varanda','Suíte'] and capa()=='Fachada' and J("document.querySelectorAll('.cam .tagc').length")==1,(cam(),capa()))
    ok("1 sem IA conectada, a tela oferece conectar em vez do botão",J("!document.querySelector('[data-a=camIA]')") and 'Conectar uma IA' in tela())
    g.click(".cam li:nth-child(3) .ft"); w(); ok("2 tocar numa foto faz dela a capa, sem mexer na ordem",capa()=='Cozinha' and cam()==['Fachada','Sala','Cozinha','Varanda','Suíte'] and J("S.criar.vid.capa")==1 and J("document.querySelector('.cam li.capa .ft').getAttribute('aria-pressed')")=='true')
    g.click("[data-a=camAuto]"); w(); ok("2 voltar à ordem sugerida desfaz a capa escolhida",capa()=='Fachada' and J("S.criar.vid.capa===null&&S.criar.vid.ord===null"))
    J("LS.poe('chave.claude','sk-ant-teste-0000');liga('claude','chave');render()"); w()
    ok("3 com IA conectada aparece o botão",J("document.querySelector('[data-a=camIA]')?.innerText.trim()")=='Deixar a IA escolher a capa e a ordem')
    # as fotos do imóvel 1, na ordem da ficha: 1 Sala, 2 Cozinha, 3 Suíte, 4 Varanda, 5 Fachada
    prox["r"]={"capa":4,"motivo_capa":"Varanda ampla, clara e com vista livre.","ordem":[4,5,1,2],"fora":[{"numero":3,"motivo":"quase igual à sala"}]}
    g.click("[data-a=camIA]"); W("!camIAon"); w()
    m=ped[-1]; c=m["messages"][0]["content"]; tx=c[-1]["text"]
    ok("4 o pedido leva as cinco fotos pequenas em JPEG e o ambiente de cada uma",[x["type"] for x in c]==["image"]*5+["text"] and all(x["source"]["media_type"]=="image/jpeg" and len(x["source"]["data"])<90000 for x in c[:5]) and '1 Sala; 2 Cozinha; 3 Suíte; 4 Varanda; 5 Fachada' in tx,tx[:300])
    ok("4 o pedido diz a duração, quantas fotos cabem e proíbe inventar",'15 segundos e comporta até 10 fotos' in tx and 'não invente' in tx and 'Apartamento, Águas Claras' in tx,tx)
    ok("4 a resposta é pedida em formato fechado",m["output_config"]["format"]["schema"]["required"]==['capa','motivo_capa','ordem','fora'])
    ok("5 a tela passa a usar a ordem e a capa da IA",cam()==['Varanda','Fachada','Sala','Cozinha'] and capa()=='Varanda' and J("S.criar.vid.ord")==[3,4,0,1] and J("S.criar.vid.capa")==3,(cam(),capa()))
    ok("5 a tela conta o motivo da capa e lembra que a decisão é da pessoa",'Escolha da IA. Capa: Varanda. Varanda ampla, clara e com vista livre.' in tela() and 'a decisão final é sua' in tela(),tela()[-500:])
    ok("5 a foto que ficou de fora aparece com o motivo",J("document.querySelector('.camfora li').innerText").replace('\n',' ').startswith('Suíte fora do vídeo: quase igual à sala'),J("document.querySelector('.camfora')?.innerText"))
    g.screenshot(path=_SAIDA+"ro6-ia.png",full_page=True)
    g.click(".camfora [data-a=camVolta]"); w(); ok("6 trazer de volta põe a foto no fim do vídeo",cam()==['Varanda','Fachada','Sala','Cozinha','Suíte'] and J("!document.querySelector('.camfora')"))
    g.click(".cam li:nth-child(2) .ft"); w(); ok("6 a pessoa troca a capa da IA e o motivo antigo some",capa()=='Fachada' and 'Varanda ampla' not in tela() and 'A capa você trocou para Fachada.' in tela(),tela()[-300:])
    # resposta torta: número repetido, fora da faixa, capa fora do vídeo, marcação no texto, foto esquecida
    prox["r"]={"capa":9,"motivo_capa":"<img src=x onerror=alert(1)> melhor foto","ordem":[2,2,99,0,1],"fora":[{"numero":1,"motivo":"x"},{"numero":77,"motivo":"y"},{"numero":5,"motivo":"<b>escura</b>"}]}
    g.click("[data-a=camIA]"); W("!camIAon"); w()
    ok("7 resposta torta é limpa: sem repetido, sem número de fora, foto esquecida continua",J("S.criar.vid.ord")==[1,0,2,3] and J("S.criar.vid.capa")==1 and J("S.criar.vid.ia.fora.map(x=>x.k)")==[4],J("JSON.stringify(S.criar.vid)"))
    ok("7 texto da IA entra como texto, nunca como marcação",J("!document.querySelector('.camia img')&&!document.querySelector('.camfora b b')") and '<b>escura</b>' in J("document.querySelector('.camfora').innerText") and not er,er)
    antes=J("JSON.stringify(S.criar.vid.ord)"); prox["r"]={"capa":1,"motivo_capa":"","ordem":[3],"fora":[]}
    g.click("[data-a=camIA]"); W("!camIAon"); w(); ok("8 ordem com uma foto só é recusada e a anterior continua",J("JSON.stringify(S.criar.vid.ord)")==antes and 'não devolveu uma ordem' in J("document.querySelector('#aviso').innerText"),J("document.querySelector('#aviso').innerText"))
    prox["r"]="ERRO"; g.click("[data-a=camIA]"); W("!camIAon",60000); w(); ok("8 IA fora do ar: aviso claro e nada muda",J("JSON.stringify(S.criar.vid.ord)")==antes and 'continua valendo' in J("document.querySelector('#aviso').innerText"),J("document.querySelector('#aviso').innerText"))
    J("S.criar.vid.dur=30;render()"); w(); prox["r"]={"capa":5,"motivo_capa":"Fachada bem iluminada.","ordem":[5,1,2,4,3],"fora":[]}
    g.click("[data-a=camIA]"); W("!camIAon"); w(); ok("9 em 30 segundos o pedido fala em 22 fotos",'30 segundos e comporta até 22 fotos' in ped[-1]["messages"][0]["content"][-1]["text"] and capa()=='Fachada')
    J("document.querySelector('[data-criar=im]').value='3';document.querySelector('[data-criar=im]').dispatchEvent(new Event('change',{bubbles:true}))"); w(400)
    ok("10 trocar de imóvel zera a escolha",J("S.criar.vid.ord===null&&S.criar.vid.capa===null&&S.criar.vid.ia===null") and 'Escolha da IA' not in tela())
    # o vídeo gravado: a capa é o momento da foto escolhida, não o começo
    J("S.criar.vid.dur=15;document.querySelector('[data-criar=im]').value='1';document.querySelector('[data-criar=im]').dispatchEvent(new Event('change',{bubbles:true}))"); w(400)
    prox["r"]={"capa":4,"motivo_capa":"Varanda com vista.","ordem":[5,1,4,2],"fora":[{"numero":3,"motivo":"repetida"}]}
    g.click("[data-a=camIA]"); W("!camIAon"); w(); g.click(".topo [data-a=gerar]"); W("location.hash==='#revisar'",30000); w(400)
    pid=J("S.rev"); ok("11 a peça guarda a ordem e a capa escolhidas",J(f"pc({pid}).vid.ord")==[4,0,3,1] and J(f"pc({pid}).vid.capa")==3 and 'Capa' in J("document.querySelector('.trechos')?.innerText||''"),J(f"JSON.stringify(pc({pid}).vid)"))
    ok("11 na revisão, a capa aparece marcada na foto certa",J("[...document.querySelectorAll('.trechos li')].find(l=>l.querySelector('.tagc'))?.querySelector('b').textContent")=='3. Varanda')
    g.click("#pv .tocar"); W(f"FILMES.get(filmeChave(pc({pid})))?.st==='pronto'",90000)
    e=J(f"(()=>{{const e=FILMES.get(filmeChave(pc({pid})));return {{seg:e.capaSeg,capa:e.capaB?e.capaB.size:0,ext:e.ext}}}})()")
    passo=(15-2.7)/4; ok("12 a capa do vídeo sai do trecho da foto escolhida (a terceira)",2*passo+.5<e["seg"]<3*passo and e["capa"]>20000,e)
    f=J(f"filmePeca(pc({pid})).then(v=>({{seg:v.capaSeg,ext:v.ext}}))"); ok("12 quem publica recebe o momento da capa junto com o vídeo",f["seg"]==e["seg"],f)
    g.set_viewport_size({"width":390,"height":844}); J("location.hash='video'"); w(500); J("S.criar.vid.ord=[3,4,0];S.criar.vid.ia={capa:3,motivo:'m',fora:[{k:2,motivo:'quase igual à outra foto do quarto'}]};render()"); w(300)
    ok("13 no celular a lista, a capa e as fotos de fora não estouram a largura",J("document.documentElement.scrollWidth<=window.innerWidth+1") and J("[...document.querySelectorAll('.cam .bola,.cam .ft')].every(b=>b.getBoundingClientRect().height>=44||b.classList.contains('ft'))"),J("document.documentElement.scrollWidth"))
    g.screenshot(path=_SAIDA+"ro6-celular.png",full_page=True)
    ok("sem erro de JavaScript",not er,er); b.close()

# ---- a capa do Reels na publicação: o programa local manda o momento da capa para a Meta
vistos=[]
class Meta(BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_POST(self):
        n=int(self.headers.get("content-length") or 0); vistos.append((self.path,json.loads(self.rfile.read(n) or b"{}")))
        b=json.dumps({"id":"17900000000000001"}).encode(); self.send_response(200); self.send_header("content-type","application/json"); self.send_header("content-length",str(len(b))); self.end_headers(); self.wfile.write(b)
ms=ThreadingHTTPServer(("127.0.0.1",META_PORTA),Meta); threading.Thread(target=ms.serve_forever,daemon=True).start()
amb={"HOME":CASA,"PATH":os.path.dirname(shutil.which("node"))+":/usr/bin:/bin","PORTA":PORTA,"MKT_ENTRADA":ENTRADA,"MKT_DADOS":CASA+"estudio","IG_GRAFO":META,"IG_GRAFO_IG":META,"IG_ENVIO":META}
sv=subprocess.Popen(["node",_RAIZ+"servidor.mjs"],cwd=_RAIZ,env=amb,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
try:
    for _ in range(40):
        try: urllib.request.urlopen(SV+"/estado",timeout=1); break
        except Exception: time.sleep(.25)
    def cria(**k):
        q=urllib.request.Request(SV+"/instagram/cria",data=json.dumps({"chave":"x"*40,"tipo":"facebook","conta":"17841400000000001","legenda":"Apartamento",**k}).encode(),headers={"content-type":"application/json","origin":SV})
        urllib.request.urlopen(q,timeout=10); return vistos[-1][1]
    a=cria(capaMs=6650); ok("14 com capa escolhida, a publicação leva o momento dela em milissegundos",a.get("thumb_offset")==6650 and a.get("media_type")=="REELS",a)
    a=cria(capaMs=0); ok("14 capa no começo não manda nada a mais",'thumb_offset' not in a,a)
    a=cria(capaMs="900;x"); a2=cria(capaMs=9999999); ok("14 valor estranho é ignorado",'thumb_offset' not in a and 'thumb_offset' not in a2,(a,a2))
finally:
    sv.terminate(); ms.shutdown()
print("capturas em",_SAIDA); print(falhas[0],"falha(s)")
