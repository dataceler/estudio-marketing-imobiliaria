# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/r6.py
# Precisa de Python com Playwright e do Chrome instalado.
import pathlib as _pl, tempfile as _tf, wave as _wv, math as _mt, struct as _st
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
def _trilha():
    c=_SAIDA+"trilha-teste.wav"; w=_wv.open(c,"wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050)
    w.writeframes(b"".join(_st.pack("<h",int(9000*_mt.sin(2*_mt.pi*330*n/22050))) for n in range(22050*20))); w.close(); return c
import json,base64,io,time
from PIL import Image
from playwright.sync_api import sync_playwright
U="file://"+_RAIZ+"estudio.html?exemplo"
R=_RAIZ+"fonte/fotos/"
O=_SAIDA+""
ok=lambda n,c,x="":print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
open(O+"nao-e-foto.jpg","w").write("isto nao e imagem"); open(O+"doc.pdf","wb").write(b"%PDF-1.4 nada")
def png(w,h):
    b=io.BytesIO(); Image.new("RGB",(w,h),(60,120,220)).save(b,"PNG"); return base64.b64encode(b.getvalue()).decode()
ped=[]; forma={"wh":(1536,1024)}
def oai(route,req):
    h={"access-control-allow-origin":"*","content-type":"application/json"}
    if req.method=="OPTIONS": return route.fulfill(status=204,headers={"access-control-allow-origin":"*","access-control-allow-headers":"*"})
    if "/v1/models" in req.url: return route.fulfill(status=200,headers=h,body=json.dumps({"data":[{"id":"gpt-6.3-astra"}]}))
    if "/v1/images/edits" in req.url: b=json.loads(req.post_data); ped.append(b); return route.fulfill(status=200,headers=h,body=json.dumps({"data":[{"b64_json":png(*forma["wh"])}]}))
    route.fulfill(status=200,headers=h,body=json.dumps({"output":[{"type":"message","content":[{"type":"output_text","text":"{}"}]}]}))
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
    cx=b.new_context(viewport={"width":1440,"height":900},accept_downloads=True); cx.route("https://api.openai.com/**",oai); cx.grant_permissions(["clipboard-read","clipboard-write"])
    g=cx.new_page(); g.on("pageerror",lambda e:er.append(str(e))); g.goto(U+"#fotos"); J=g.evaluate; w=lambda t=300:g.wait_for_timeout(t)
    g.wait_for_function("gPronto",timeout=8000); w(400)
    t=J("document.querySelector('.topo [data-a=ferBaixa]').innerText.trim()"); ok("1 primeiro toque em Tratar fotos já vem pronto",t=="Baixar 5 fotos" and not J("document.querySelector('.topo [data-a=ferBaixa]').disabled") and J("!!document.querySelector('[data-a=ferUsa]')"),t)
    ok("0 título da aba por tela",J("document.title")=="Tratar fotos · Marketing da imobiliária",J("document.title"))
    # 2 arquivo que não é foto
    g.click("[data-a=ferOrg][data-v=sub]"); w(); g.set_input_files("#arqsF",[R+"01-sala.jpg",O+"nao-e-foto.jpg",O+"doc.pdf"]); w(900); av=J("document.querySelector('#aviso').innerText")
    ok("2 só a foto de verdade entra, e o aviso diz o nome",J("S.fer.sub.length")==1 and "nao-e-foto.jpg" in av and "doc.pdf" in av,av); ok("2 foto subida não vira nome de arquivo",J("S.fer.sub[0].amb")=="Foto 1")
    J("location.hash='imovel/6'"); w(); n0=J("im(6).fotos.length"); J("document.querySelector('#arqs').dataset.p=6"); g.set_input_files("#arqs",[O+"doc.pdf"]); w(800)
    ok("2 na ficha o arquivo ruim não entra",J("im(6).fotos.length")==n0 and "doc.pdf" in J("document.querySelector('#aviso').innerText"),J("document.querySelector('#aviso').innerText"))
    # 3 céu
    J("Object.assign(S.fer,{org:'im',im:1,n:0});location.hash='fotos'"); w(500); ok("3 céu não aparece em foto de sala",J("!!document.querySelector('.iaf')&&!document.querySelector('[data-a=ferCeuFaz]')"),J("ferFs()[0].amb"))
    J("S.fer.n=4;render()"); w(400); ok("3 céu aparece na fachada",J("!!document.querySelector('.iaf')"),J("ferFs()[4].amb"))
    J("LS.poe('chave.chatgpt','sk-x-0000');liga('chatgpt','chave');render()"); w(); ok("3 por chave avisa a cobrança",'cobrada na sua conta da OpenAI' in J("document.querySelector('.iaf').innerText"))
    forma["wh"]=(1024,1536); g.click("[data-a=ferCeuFaz]"); g.wait_for_function("!S.fer.ceu",timeout=15000); w()
    ok("3 resposta em outro formato é recusada",J("!im(1).fotos[4].c") and 'outro formato' in J("document.querySelector('#aviso').innerText"),J("document.querySelector('#aviso').innerText")); ok("3 tamanho pedido segue a foto",ped[-1]["size"]=="1536x1024",ped[-1]["size"])
    forma["wh"]=(1536,1152); g.click("[data-a=ferCeuFaz]"); g.wait_for_function("!S.fer.ceu",timeout=15000); w(); ok("3 resposta na proporção certa entra",J("!!im(1).fotos[4].c"))
    g.click(".topo [data-a=ferUsa]"); g.wait_for_function("!S.fer.ocupado",timeout=15000); w(); J("location.hash='revisar'"); w(); car=J("S.pecas.find(p=>p.im===1&&p.fmt==='carrossel').id"); J(f"S.rev={car};S.slide=5;render()"); w()
    ok("3 a peça avisa que o céu foi alterado por IA",'Céu alterado por IA' in J("S.pecas.find(p=>p.im===1&&p.fmt==='carrossel').f.fotos.map((x,k)=>arte(pc(S.rev),{s:k+1})).join('')"))
    J("desliga('chatgpt')")
    # 10 desfazer some depois de outra edição
    J("location.hash='imovel/6'"); w(); ok("10 desfazer disponível logo depois",J("!!S.desf")); g.fill("[data-ficha=dest]","Novo ponto forte"); w(); ok("10 desfazer some depois de editar outra coisa",J("!S.desf") and J("im(6).dest")=="Novo ponto forte")
    # 4 vídeo: pedir outro cancela o anterior; 14 fica guardado
    J("location.hash='video'"); w(); J("S.criar.im=2;S.criar.vid.ord=null;render()"); w(); t0=time.time(); g.click("#pv .tocar"); w(2500); g.click(".cam li:first-child [data-v='1']"); w(300); g.click("#pv .tocar"); w(400)
    ok("4 um vídeo por vez",J("[...FILMES.values()].filter(e=>e.st==='montando').length")==1); ok("4 frase diz quanto leva",'Leva uns 15 segundos' in J("document.querySelector('#pv').innerText"),J("document.querySelector('#pv').innerText"))
    g.wait_for_selector("#pv video",timeout=40000); dt=time.time()-t0; ok("4 o segundo não espera o primeiro acabar",dt<24,round(dt,1)); w(500)
    ok("13 baixar vídeo direto na tela",J("!!document.querySelector('[data-a=dirBaixa]')"))
    with g.expect_download(timeout=15000) as d: g.click("[data-a=dirBaixa]")
    ok("13 arquivo do vídeo",d.value.suggested_filename=="no-118-video.mp4",d.value.suggested_filename)
    J("location.hash='texto'"); w(); g.click("[data-a=dirCopia]"); w(); ok("13 copiar texto direto",'Texto copiado' in J("document.querySelector('#aviso').innerText"))
    J("location.hash='post'"); w()
    with g.expect_download(timeout=15000) as d: g.click("[data-a=dirBaixa]")
    ok("13 baixar post direto",d.value.suggested_filename.endswith("-post.png"),d.value.suggested_filename)
    ok("24 um botão principal só no computador",J("getComputedStyle(document.querySelector('.acao')).display")=="none")
    J("location.hash='video'"); w(1500); g.reload(); g.wait_for_function("gPronto",timeout=8000); w(600)
    ok("14 vídeo continua pronto depois de recarregar",J("!!document.querySelector('#pv video')"),J("document.querySelector('#pv').innerHTML.slice(0,120)"))
    # 8 agente e 9 rótulo
    J("pedir('tira a marca d\\'água do Noroeste')"); f=J("S.conversa[S.conversa.length-1].t"); ok("8 agente não diz que fez o que não fez","só entra nas fotos que você baixa" in f,f)
    J("pedir('deixa as fotos do Guará mais claras')"); f=J("S.conversa[S.conversa.length-1]"); ok("8 agente entende fotos mais claras",f.get("bt",[0,0])[1]=="fotos" and f["t"].startswith("Abri Tratar fotos"),f)
    ok("9 sem IA a peça não diz que a IA escreveu",J("S.pecas.every(p=>!p.ia)"))
    # 12 apagar imóvel, desfazer, começar sem exemplos
    J("location.hash='imovel/5'"); w(); g.click("[data-a=apagaIm]"); w(); ok("23 foco começa em Cancelar",J("document.activeElement.textContent")=="Cancelar",J("document.activeElement.textContent")); g.click("[data-a=apagaImJa]"); w()
    ok("12 imóvel apagado com as peças",J("!im(5)&&!S.pecas.some(p=>p.im===5)&&location.hash==='#imoveis'")); g.click("#aviso [data-a=desfaz]"); w(); ok("12 desfazer devolve o imóvel",J("!!im(5)"))
    J("location.hash='ajustes'"); w(); g.click("[data-a=recomeca]"); w(); ok("23 Recomeçar abre com o foco em Cancelar",J("document.activeElement.textContent")=="Cancelar"); J("J.close();A.recomecaVazio()"); w(800)
    ok("12 começa sem os exemplos",J("S.imoveis.length===0&&S.pecas.length===0"))
    for h in ['hoje','imoveis','criar','video','post','texto','fotos','marca','revisar','material','ajustes','ferramentas']:
        J(f"location.hash='{h}'"); w(250)
    ok("12 todas as telas abrem sem imóvel nenhum",not er,er); g.reload(); g.wait_for_function("gPronto",timeout=8000); w(400); ok("12 continua vazio depois de recarregar",J("S.imoveis.length")==0)
    # celular: Ajustes tem o que saiu da barra
    m=cx.new_page(); m.set_viewport_size({"width":390,"height":844}); m.goto(U+"#ajustes"); m.wait_for_function("gPronto",timeout=8000); m.wait_for_timeout(400)
    ok("20 celular: tema e recomeçar estão em Ajustes",m.evaluate("!!document.querySelector('#tela [data-a=tema]')&&!!document.querySelector('#tela [data-a=recomeca]')") and m.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    print("erros",er); b.close()
