# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/ia6.py
# Precisa de Python com Playwright e do Chrome instalado.
from entrada import com_ia
import pathlib as _pl, tempfile as _tf, wave as _wv, math as _mt, struct as _st
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
def _trilha():
    c=_SAIDA+"trilha-teste.wav"; w=_wv.open(c,"wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050)
    w.writeframes(b"".join(_st.pack("<h",int(9000*_mt.sin(2*_mt.pi*330*n/22050))) for n in range(22050*20))); w.close(); return c
import json
from playwright.sync_api import sync_playwright
R=_RAIZ+"fonte/fotos/"
ok=lambda n,c,x="":print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
ped=[]
def resp(schema):
    p=schema.get("properties",{})
    if "aberturas" in p: return {"aberturas":["Acorde com a cidade inteira na janela. A varanda vira a segunda sala da casa.","Churrasco no fim de semana sem sair de casa. A suíte tem closet e a cozinha já vem com armários.","Três quartos e vista livre em Águas Claras. Espaço para a família crescer."],"descricao":"Apartamento com vista livre em Águas Claras. A varanda com churrasqueira recebe a família, a cozinha já tem armários e a suíte tem closet."}
    if "texto" in p: return {"texto":"Varanda grande para receber a família no fim de semana."}
    if "fotos" in p: return {"fotos":[{"numero":1,"ambiente":"Varanda"},{"numero":2,"ambiente":"Lazer"}]}
    return {"frase":"Seja bem-vindo à nossa imobiliária."}
def anth(route,req):
    if req.method=="OPTIONS": return route.fulfill(status=204,headers={"access-control-allow-origin":"*","access-control-allow-headers":"*"})
    h={"access-control-allow-origin":"*","content-type":"application/json"}
    if "/v1/models" in req.url: ped.append(("a-models",dict(req.headers),None)); return route.fulfill(status=200,headers=h,body=json.dumps({"data":[{"id":"claude-opus-5-6"}]}))
    b=json.loads(req.post_data); ped.append(("a-msg",dict(req.headers),b))
    if b["system"].startswith("ERRO"): return route.fulfill(status=429,headers=h,body=json.dumps({"type":"error","error":{"type":"rate_limit_error","message":"rate"}}))
    route.fulfill(status=200,headers=h,body=json.dumps({"stop_reason":"end_turn","content":[{"type":"thinking","thinking":""},{"type":"text","text":json.dumps(resp(b["output_config"]["format"]["schema"]))}]}))
def oai(route,req):
    if req.method=="OPTIONS": return route.fulfill(status=204,headers={"access-control-allow-origin":"*","access-control-allow-headers":"*"})
    h={"access-control-allow-origin":"*","content-type":"application/json"}
    if "/v1/models" in req.url: ped.append(("o-models",dict(req.headers),None)); return route.fulfill(status=200,headers=h,body=json.dumps({"data":[{"id":"modelo-x"}]}))
    b=json.loads(req.post_data); ped.append(("o-msg",dict(req.headers),b))
    route.fulfill(status=200,headers=h,body=json.dumps({"output":[{"type":"reasoning"},{"type":"message","content":[{"type":"output_text","text":json.dumps(resp(b["text"]["format"]["schema"]))}]}]}))
U=com_ia(5160,anth=anth,oai=oai)
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
    cx=b.new_context(viewport={"width":1440,"height":900});
    g=cx.new_page(); g.on("pageerror",lambda e:er.append(str(e))); g.goto(U); J=g.evaluate; w=lambda t=250:g.wait_for_timeout(t)
    ok("0 começa sem IA conectada",J("!temIA()")); J("S.aba='ia';location.hash='ajustes'"); w()
    ok("0 lista com as duas IAs, sem conta ainda",J("document.querySelectorAll('.pl-b[data-a=iaVer]').length")==2 and J("document.querySelector('#tela').innerText").count('Programa oficial não baixado')==2)
    # aberto direto pelo arquivo, sem o programa local: explica o caminho e não aceita chave, que ficaria guardada no navegador
    gf=b.new_page(); gf.goto("file://"+_RAIZ+"estudio.html?exemplo"); gf.wait_for_function("()=>typeof gPronto!=='undefined'&&gPronto"); g0,g=g,gf; J=g.evaluate; J("S.aba='ia';location.hash='ajustes'"); w()
    g.click(".pl-b[data-k=claude]"); w(); ok("0 página da IA oferece assinatura e chave",J("document.querySelectorAll('[data-a=iaAssina][data-k=claude]').length")==1 and J("document.querySelectorAll('[data-a=iaChave][data-k=claude]').length")==1)
    g.click("[data-a=iaAssina][data-k=claude]"); w(); ok("1 assinatura sem o programa explica o caminho",'atalho "abrir"' in J("document.querySelector('#janela').innerText")); J("J.close();A.iaChave({k:'claude'})"); w(); ok("1 sem o programa, a tela não pede a chave",not J("!!document.querySelector('#janela [name=chave]')") and 'fora do alcance do navegador' in J("document.querySelector('#janela').innerText"))
    gf.close(); g=g0; J=g.evaluate; J("S.ia.ver='claude';render()"); w(); g.click("[data-a=iaChave][data-k=claude]"); w()
    ok("2 campo da chave é senha",J("document.querySelector('#janela [name=chave]').type")=='password')
    g.fill("#janela [name=chave]","sk-ant-teste-1234"); g.click("#janela button.p"); g.wait_for_function("()=>!document.querySelector('#janela').open",timeout=8000); w()
    ok("2 conectado por chave",J("S.con.claude&&S.ia.modo.claude==='chave'") and 'Conectado por chave de API' in J("document.querySelector('#tela').innerText") and 'termina em 1234' in J("document.querySelector('#tela').innerText"))
    ok("2 a chave não aparece na tela nem no estado",'sk-ant-teste' not in J("document.body.innerHTML") and 'sk-ant-teste' not in J("JSON.stringify(S)"))
    hm=[x for x in ped if x[0]=="a-models"][0][1]; ok("2 cabeçalhos da conferência",hm.get("x-api-key")=="sk-ant-teste-1234" and hm.get("anthropic-version")=="2026-10-21" and "anthropic-dangerous-direct-browser-access" not in hm,hm)
    g.click("[data-a=iaTesta][data-k=claude]"); g.wait_for_function("()=>S.ia.teste.claude&&!S.ia.teste.claude.rodando",timeout=8000); w()
    ok("3 testar agora mostra a frase",'bem-vindo' in J("document.querySelector('#tela').innerText"),J("JSON.stringify(S.ia.teste)"))
    m=[x for x in ped if x[0]=="a-msg"][-1]; bd=m[2]
    ok("3 corpo do pedido",bd["model"]=="claude-opus-5-6" and bd["max_tokens"]==16000 and bd["fallbacks"]=="default" and bd["output_config"]["effort"]=="low" and bd["output_config"]["format"]["type"]=="json_schema" and "thinking" not in bd and "temperature" not in bd,bd)
    ok("3 beta do fallback",m[1].get("anthropic-beta")=="server-side-fallback-2026-07-01")
    g.select_option("[data-iamod=claude]","claude-haiku-5-5"); w(); g.click("[data-a=iaTesta][data-k=claude]"); g.wait_for_function("()=>S.ia.teste.claude&&!S.ia.teste.claude.rodando",timeout=8000)
    m=[x for x in ped if x[0]=="a-msg"][-1]; ok("3 haiku vai sem fallback",m[2]["model"]=="claude-haiku-5-5" and "fallbacks" not in m[2] and "anthropic-beta" not in m[1])
    g.select_option("[data-iamod=claude]","claude-opus-5-6"); w()
    # texto das peças pela IA
    J("location.hash='criar'"); w(); J("S.criar.im=1;render()"); w(); n0=J("S.pecas.length"); g.click(".topo [data-a=gerar]"); g.wait_for_function("()=>location.hash==='#revisar'",timeout=15000); w()
    ok("4 cinco peças com o texto da IA",J(f"S.pecas.slice({n0}).length")==5 and J(f"S.pecas.slice({n0}).every(p=>p.iaTxt&&p.ia==='Claude')"))
    leg=J(f"S.pecas.slice({n0}).find(p=>p.fmt==='post').texto"); ok("4 legenda abre com a IA e fecha com a ficha",leg.startswith("Acorde com a cidade inteira") and "CRECI-DF 00000 J" in leg and "R$ 890.000" in leg and "(61) 90000-0001" in leg,leg)
    tx=J(f"S.pecas.slice({n0}).find(p=>p.fmt==='texto').texto"); ok("4 portal usa a descrição da IA sem telefone",'recebe a família' in tx and '90000' not in tx,tx)
    ok("4 todas passam na conferência",J(f"S.pecas.slice({n0}).every(passa)"),J(f"S.pecas.slice({n0}).map(p=>[p.fmt,conferir(p).filter(c=>!c[0]).map(c=>c[2])])"))
    pm=[x for x in ped if x[0]=="a-msg"][-1][2]; ok("4 pedido leva a ficha e as regras",'Águas Claras' in pm["messages"][0]["content"][-1]["text"] and 'Não invente' in pm["system"] and '890' not in pm["messages"][0]["content"][-1]["text"])
    J(f"(()=>{{const p=S.pecas.slice({n0}).find(p=>p.fmt==='post');p.op=1;refaz(p)}})()"); ok("4 outra abertura troca o miolo",J(f"S.pecas.slice({n0}).find(p=>p.fmt==='post').texto").startswith("Churrasco no fim de semana"))
    idp=J(f"S.pecas.slice({n0}).find(p=>p.fmt==='post').id"); v0=J(f"pc({idp}).ver"); J(f"iaAjusta(pc({idp}),'mais curto, falando da varanda')"); g.wait_for_function(f"()=>pc({idp}).texto.startsWith('Varanda grande')",timeout=8000)
    ok("4 pedir ajuste refaz o texto pela IA e sobe a versão",J(f"pc({idp}).ver")==v0+1 and "CRECI-DF 00000 J" in J(f"pc({idp}).texto") and J(f"passa(pc({idp}))"))
    ok("4 o pedido de ajuste vai no corpo",'falando da varanda' in [x for x in ped if x[0]=="a-msg"][-1][2]["messages"][0]["content"][-1]["text"])
    # ambiente pela imagem
    J("location.hash='imovel/6'"); w(); nf=J("im(6).fotos.length"); g.set_input_files("#arqs",[R+"04-varanda.jpg",R+"09-lazer.jpg"]) if J("(()=>{const a=document.querySelector('#arqs');a.dataset.p=6;return true})()") else None
    g.wait_for_function(f"()=>im(6).fotos.length==={nf+2}&&im(6).fotos[{nf}].amb==='Varanda'",timeout=10000)
    ok("5 ambientes lidos pela imagem",J(f"im(6).fotos.slice({nf}).map(f=>f.amb).join()")=="Varanda,Lazer")
    im=[x for x in ped if x[0]=="a-msg"][-1][2]["messages"][0]["content"]; ok("5 duas imagens pequenas em base64",[c["type"] for c in im]==["image","image","text"] and im[0]["source"]["media_type"]=="image/jpeg" and len(im[0]["source"]["data"])<200000,[c["type"] for c in im])
    # erro da IA não trava
    J("window._r=IA_REGRAS");
    # guardar e recarregar
    w(1200); g.reload(); g.wait_for_function("()=>gPronto",timeout=8000); w(400)
    ok("6 recarregou e continua conectado",J("S.con.claude&&S.ia.modo.claude==='chave'&&S.ia.fim.claude==='1234'"))
    ok("6 peças e fotos continuam lá",J("S.pecas.length")==n0+5 and J(f"im(6).fotos.length")==nf+2)
    ok("6 foto enviada volta a abrir",J(f"(async()=>{{const g=new Image();g.src=im(6).fotos[{nf}].src;await g.decode();return g.naturalWidth}})()")>100)
    ok("6 foto da ficha e da peça continuam a mesma",J(f"S.pecas.filter(p=>p.im===6&&p.st==='revisar').every(p=>p.f.fotos[{nf}]===undefined||p.f.fotos[{nf}].src===im(6).fotos[{nf}].src)"))
    # desconectar apaga a chave
    J("S.aba='ia';location.hash='ajustes'"); w(); ok("7 a lista mostra o fim da chave embaixo do nome",'Chave de API que termina em 1234' in J("document.querySelector('#tela').innerText")); g.click(".pl-b[data-k=claude]"); w(); g.click("[data-a=desc][data-k=claude]"); w(); ok("7 desconectar apaga a chave",J("!S.con.claude&&!localStorage.getItem('mkt.chave.claude')"))
    # OpenAI
    J("IAS.chatgpt.padrao='modelo-x';S.ia.modelo.chatgpt='modelo-x';S.ia.ver='chatgpt';render()"); w(); g.click("[data-a=iaChave][data-k=chatgpt]"); w(); g.fill("#janela [name=chave]","sk-oai-teste-9876"); g.click("#janela button.p"); g.wait_for_function("()=>!document.querySelector('#janela').open",timeout=8000); w()
    g.click("[data-a=iaTesta][data-k=chatgpt]"); g.wait_for_function("()=>S.ia.teste.chatgpt&&!S.ia.teste.chatgpt.rodando",timeout=8000)
    o=[x for x in ped if x[0]=="o-msg"][-1]; ok("8 ChatGPT por chave responde",J("S.ia.teste.chatgpt.ok") and o[1].get("authorization")=="Bearer sk-oai-teste-9876" and o[2]["text"]["format"]["type"]=="json_schema",J("JSON.stringify(S.ia.teste)"))
    # recomeçar
    g.click("[data-a=recomeca]"); w(); g.fill("#janela [name=palavra]","apagar"); g.click("[data-a=recomecaJa]"); g.wait_for_function("()=>typeof gPronto!=='undefined'&&gPronto&&S.pecas.length<10",timeout=8000); w()
    ok("9 recomeçar volta ao exemplo e apaga também as chaves",J("S.pecas.length")==n0 and J("!S.con.chatgpt&&!S.con.claude&&!Object.keys(localStorage).some(k=>/chave/.test(k))"),J("S.pecas.length"))
    print("erros",er); b.close()
