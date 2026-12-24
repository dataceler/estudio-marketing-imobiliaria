# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/fi6.py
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
ok=lambda n,c,x="":print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
def png(w,h):
    b=io.BytesIO(); Image.new("RGB",(w,h),(60,120,220)).save(b,"PNG"); return base64.b64encode(b.getvalue()).decode()
ped=[]
def oai(route,req):
    h={"access-control-allow-origin":"*","content-type":"application/json"}
    if req.method=="OPTIONS": return route.fulfill(status=204,headers={"access-control-allow-origin":"*","access-control-allow-headers":"*"})
    if "/v1/models" in req.url: return route.fulfill(status=200,headers=h,body=json.dumps({"data":[{"id":"gpt-6.3-astra"}]}))
    if "/v1/images/edits" in req.url: b=json.loads(req.post_data); ped.append(b); return route.fulfill(status=200,headers=h,body=json.dumps({"data":[{"b64_json":png(1536,1152)}]}))
    route.fulfill(status=200,headers=h,body=json.dumps({"output":[{"type":"message","content":[{"type":"output_text","text":"{}"}]}]}))
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
    cx=b.new_context(viewport={"width":1440,"height":900}); cx.route("https://api.openai.com/**",oai)
    g=cx.new_page(); g.on("pageerror",lambda e:er.append(str(e))); g.goto(U+"#fotos"); J=g.evaluate; w=lambda t=300:g.wait_for_timeout(t)
    g.wait_for_function("gPronto",timeout=8000); J("Object.assign(S.fer,{org:'im',im:1,n:0});render()"); w(500)
    bts=lambda: J("[...document.querySelectorAll('.iaf [data-v]')].map(b=>b.dataset.v)"); caixa=lambda: J("document.querySelector('.iaf').innerText")
    ok("1 sem ChatGPT: a caixa de IA só oferece conectar",'Melhorar com IA' in caixa() and J("!!document.querySelector('.iaf [data-a=vaiIA]')") and bts()==[],caixa())
    J("LS.poe('chave.chatgpt','sk-x-0000');liga('chatgpt','chave');LS.poe('chave.claude','sk-y');liga('claude','chave');S.ia.padrao='claude';render()"); w()
    ok("2 sala: luz, arrumar e mobiliar, sem céu",bts()==['luz','arruma','mobilia'],bts()); ok("2 a IA padrão é o Claude, mas a imagem vai pelo ChatGPT",J("iaAtiva()")=="claude" and 'ChatGPT' in caixa())
    J("S.fer.n=4;render()"); w(300); ok("2 fachada: luz, céu e arrumar, sem mobiliar",bts()==['luz','ceu','arruma'],bts())
    J("Object.assign(S.fer,{im:2,n:2});render()"); w(300); ok("2 banheiro: não oferece mobiliar",bts()==['luz','arruma'],(J("ferFs()[2].amb"),bts()))
    J("Object.assign(S.fer,{im:1,n:0});render()"); w(300); g.click(".iaf [data-v=luz]"); g.wait_for_function("!S.fer.ceu",timeout=15000); w()
    ok("3 luz aplicada: pedido certo para a OpenAI e foto guardada",len(ped)==1 and 'fotógrafo de imóveis' in ped[0]["prompt"] and 'Não acrescente' in ped[0]["prompt"] and J("!!im(1).fotos[0].c") and J("im(1).fotos[0].ci")==['luz'],ped and ped[0]["prompt"][:120])
    ok("3 a tela marca a foto como alterada por IA e a opção como aplicada",'Foto alterada por IA: luz e cor de fotógrafo' in caixa() and 'não vai para portal' in caixa() and 'Aplicada' in caixa() and bts()==['arruma','mobilia'],caixa())
    base=ped[0]["images"][0]["image_url"]; g.click(".iaf [data-v=arruma]"); g.wait_for_function("!S.fer.ceu",timeout=15000); w()
    ok("4 a segunda melhoria parte da foto já melhorada",len(ped)==2 and 'bagunça solta' in ped[1]["prompt"] and ped[1]["images"][0]["image_url"]!=base and J("im(1).fotos[0].ci")==['luz','arruma'],J("im(1).fotos[0].ci"))
    J("A.ferIA({v:'inventada'});A.ferIA({v:'ceu'})"); w(400); ok("5 pedido desconhecido ou que não cabe na foto é ignorado",len(ped)==2 and J("!S.fer.ceu"))
    orig=J("orig(im(1).fotos[0])"); g.click("[data-a=ferCeuTira]"); w(); ok("6 voltar a foto original tira a versão da IA",J("!im(1).fotos[0].c&&!im(1).fotos[0].ci") and J("orig(im(1).fotos[0])")==orig and bts()==['luz','arruma','mobilia'])
    J("im(1).fotos[4].c=orig(im(1).fotos[4]);S.fer.n=4;render()"); w(300); ok("7 foto antiga só com o céu trocado continua reconhecida",'Foto alterada por IA: céu azul' in caixa() and bts()==['luz','arruma'],caixa())
    g.set_viewport_size({"width":390,"height":844}); w(300); ok("8 no celular nada estoura a largura",J("document.documentElement.scrollWidth<=window.innerWidth+1")); g.screenshot(path=_SAIDA+"fi6-celular.png",full_page=True)
    print("erros",er); ok("sem erro de JavaScript",not er,er); b.close()
