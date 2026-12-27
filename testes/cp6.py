# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/cp6.py
# Criar campanha no Meta Ads (a partir da peça aprovada) e no Google Ads (a partir da ficha do imóvel), sempre pausada, e ativar e pausar.
# Usa uma Meta e um Google de mentira nesta máquina: nenhuma campanha é criada de verdade e nada é cobrado.
# Precisa de Python com Playwright e do Chrome instalado. O trecho do vídeo grava o vídeo do imóvel de verdade e leva meio minuto.
from entrada import ENTRADA, ABRE, espera
import pathlib as _pl, tempfile as _tf, os, shutil, subprocess, time, json, threading, urllib.parse, urllib.request, re, base64
from datetime import date, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
CASA=_tf.mkdtemp(prefix="mkt-casa-")+"/"; PORTA="5186"; U=f"http://127.0.0.1:{PORTA}"; FORA_PORTA=5187; FORA=f"http://127.0.0.1:{FORA_PORTA}"
CHAVE="chave-de-mentira-do-meta-ads-000000000000"; GID="123456789012-abcdefghij0123456789.apps.googleusercontent.com"; GSEG="segredo-de-mentira-000000"; RENOVA="renova-de-mentira-0000000000000000"
ACT="act_900100200300"; PAG="100200300400500"; IGU="17841400000000009"
M={"p":[],"falha":"","prox":23850000000000001,"video":b"","gmut":[],"gest":[],"gass":[]}      # p: pedidos que a Meta de mentira recebeu
def novo(): M["prox"]+=1; return str(M["prox"])
posts=lambda cam: [x for x in M["p"] if x["m"]=="POST" and x["c"]==cam]
class Fora(BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def manda(self,cod,j):
        b=json.dumps(j).encode(); self.send_response(cod); self.send_header("content-type","application/json"); self.send_header("content-length",str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        u=urllib.parse.urlparse(self.path); q=urllib.parse.parse_qs(u.query); c=u.path.replace("/v27.0",""); M["p"].append({"m":"GET","c":c,"q":q})
        if c==f"/{ACT}/promote_pages": return self.manda(200,{"data":[{"id":PAG,"name":"Imobiliária Exemplo"}]})
        if c==f"/{ACT}/instagram_accounts": return self.manda(200,{"data":[{"id":IGU,"username":"imobiliaria.exemplo"}]})
        if c==f"/{ACT}/minimum_budgets": return self.manda(200,{"data":[{"currency":"USD","min_daily_budget_imp":100},{"currency":"BRL","min_daily_budget_imp":600,"min_daily_budget_high_freq":600}]})
        if c==f"/{ACT}": return self.manda(200,{"name":"Imobiliária Exemplo","currency":"BRL","timezone_name":"America/Sao_Paulo"})
        if c=="/search": return self.manda(200,{"data":[{"key":"269969","name":"Brasília","type":"city","country_code":"BR","region":"Distrito Federal"},{"key":"2700001","name":"Brasília de Minas","type":"city","country_code":"BR","region":"Minas Gerais"},{"key":"99","name":"Asa Sul","type":"subcity","country_code":"BR"}]})
        if re.fullmatch(r"/\d+",c) and q.get("fields")==["status"]: return self.manda(200,{"status":{"video_status":"ready"}})
        if "/insights" in c or c.endswith("/campaigns") or c.endswith("/ads"): return self.manda(200,{"data":[]})
        self.manda(404,{"error":{"message":"não existe","code":100}})
    def do_DELETE(self):
        c=urllib.parse.urlparse(self.path).path.replace("/v27.0",""); M["p"].append({"m":"DELETE","c":c}); self.manda(200,{"success":True})
    def do_POST(self):
        c=urllib.parse.urlparse(self.path).path; bruto=self.rfile.read(int(self.headers.get("content-length") or 0)); tipo=self.headers.get("content-type","")
        if c=="/google/token": return self.manda(200,{"access_token":"acesso-dois","expires_in":3600})
        if c=="/v26/geoTargetConstants:suggest": return self.manda(200,{"geoTargetConstantSuggestions":[{"geoTargetConstant":{"resourceName":"geoTargetConstants/1001541","id":"1001541","name":"Brasília","canonicalName":"Brasília,Distrito Federal,Brasil","targetType":"City","status":"ENABLED"}},{"geoTargetConstant":{"resourceName":"geoTargetConstants/9","name":"Velha","status":"REMOVAL_PLANNED"}}]})
        if c=="/v26/customers/1112223333/assets:mutate":
            j=json.loads(bruto); M["gass"].append(j); return self.manda(200,{"results":[{"resourceName":f"customers/1112223333/assets/{9000+k}"} for k,_ in enumerate(j["operations"])]})
        if c=="/v26/customers/1112223333/googleAds:mutate":
            j=json.loads(bruto); M["gmut"].append({"j":j,"auth":self.headers.get("authorization","")})
            if M["falha"]=="politica": return self.manda(400,{"error":{"code":400,"message":"Request contains an invalid argument.","status":"INVALID_ARGUMENT","details":[{"@type":"type.googleapis.com/google.ads.googleads.v26.errors.GoogleAdsFailure","errors":[{"errorCode":{"policyFindingError":"POLICY_FINDING"},"message":"policy","details":{"policyFindingDetails":{"policyTopicEntries":[{"topic":"PUNCTUATION","type":"PROHIBITED"}]}}}]}]}})
            return self.manda(200,{"mutateOperationResponses":[{"campaignBudgetResult":{"resourceName":"customers/1112223333/campaignBudgets/55"}},{"campaignResult":{"resourceName":"customers/1112223333/campaigns/7788"}}]})
        if c=="/v26/customers/1112223333/campaigns:mutate": M["gest"].append(json.loads(bruto)); return self.manda(200,{"results":[{"resourceName":"customers/1112223333/campaigns/7788"}]})
        if c.startswith("/video-ads-upload/"):
            M["video"]=bruto; M["p"].append({"m":"POST","c":"envio","h":{k.lower():v for k,v in self.headers.items()}}); return self.manda(200,{"success":True})
        c=c.replace("/v27.0",""); j=dict(urllib.parse.parse_qsl(bruto.decode())) if "x-www-form-urlencoded" in tipo else json.loads(bruto or b"{}")
        M["p"].append({"m":"POST","c":c,"j":j,"auth":self.headers.get("authorization",""),"unica":self.headers.get("x-client-idempotent-key","")})
        if c==f"/{ACT}/adcreatives" and M["falha"]=="app": return self.manda(400,{"error":{"message":"Ads creative post was created by an app that is in development mode","code":100,"error_subcode":1885183}})
        if c==f"/{ACT}/adimages": return self.manda(200,{"images":{"bytes":{"hash":"a1b2c3d4e5f60718293a4b5c6d7e8f90","url":"https://x.example/i.jpg"}}})
        if c==f"/{ACT}/video_ads": return self.manda(200,{"video_id":"777000111222333","upload_url":"https://outro.example/x"} if j.get("upload_phase")=="start" else {"success":True})
        if c in (f"/{ACT}/campaigns",f"/{ACT}/adsets",f"/{ACT}/adcreatives",f"/{ACT}/ads") or re.fullmatch(r"/\d+",c): return self.manda(200,{"id":novo(),"success":True})
        self.manda(404,{"error":{"message":"não existe","code":100}})
fora=ThreadingHTTPServer(("127.0.0.1",FORA_PORTA),Fora); threading.Thread(target=fora.serve_forever,daemon=True).start()
amb={"HOME":CASA,"PATH":os.path.dirname(shutil.which("node"))+":/usr/bin:/bin","PORTA":PORTA,"MKT_ENTRADA":ENTRADA,"MKT_DADOS":CASA+"estudio","IG_GRAFO":FORA,"IG_ENVIO":FORA,"GG_TOKEN":FORA+"/google/token","GG_ADS":FORA,"MT_ESPERAS":"0.2,0.2"}
falhas=[]
def ok(n,c,x=""):
    print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
    if not c: falhas.append(n)
def pede(cam,corpo,origem=U): return urllib.request.urlopen(urllib.request.Request(U+cam,data=json.dumps(corpo).encode(),headers={"content-type":"application/json","origin":origem}))
def recusa(n,cam,corpo,cod,origem=U):
    try: pede(cam,corpo,origem); ok(n,False)
    except Exception as x: ok(n,str(cod) in str(x),str(x))
amanha=(date.today()+timedelta(days=8)).isoformat(); IMG="data:image/jpeg;base64,/9j/4AAQSkZJRg=="
BASE={"chave":CHAVE,"conta":"900100200300","nome":"Teste","pagina":PAG,"destino":"link","link":"https://imobiliaria.example/x","botao":"LEARN_MORE","texto":"Texto","titulo":"Título","cidade":{"key":"269969","nome":"Brasília"},"raio":25,"idadeMin":25,"idadeMax":65,"diario":20,"fim":amanha,"imagem":IMG}
sv=subprocess.Popen(["node",_RAIZ+"servidor.mjs"],cwd=_RAIZ,env=amb,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
try:
    espera(PORTA)
    recusa("0 criar campanha pedido por outro site é recusado","/anuncios/meta/cria",BASE,403,"http://evil.example")
    for nome,muda in [("valor por dia absurdo",{"diario":90000}),("sem data de fim",{"fim":""}),("data de fim no passado",{"fim":"2020-01-01"}),("fim a mais de três meses",{"fim":(date.today()+timedelta(days=200)).isoformat()}),("raio fora do que a Meta aceita",{"raio":5}),("idade abaixo de 18",{"idadeMin":13}),("link sem https",{"link":"http://x.example"}),("imagem que não é imagem",{"imagem":"data:text/html;base64,AAAA"})]:
        recusa("0 Meta recusa "+nome,"/anuncios/meta/cria",{**BASE,**muda},400)
    ok("0 nenhuma recusa chegou a criar nada na Meta",posts(f"/{ACT}/campaigns")==[])
    recusa("0 ativar com estado desconhecido é recusado","/anuncios/meta/estado",{"chave":CHAVE,"campanha":"123456","estado":"DELETED"},400)
    with sync_playwright() as p:
        b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
        g=b.new_page(viewport={"width":1440,"height":900}); g.on("pageerror",lambda x:er.append(str(x))); g.goto(U+ABRE); J=g.evaluate; w=lambda t=300:g.wait_for_timeout(t)
        tela=lambda:J("document.querySelector('#tela').innerText")
        def W(e,timeout=8000):
            fim=time.time()+timeout/1000
            while time.time()<fim:
                if J(e): return
                g.wait_for_timeout(100)
            raise Exception("não aconteceu: "+e)
        W("typeof gPronto!=='undefined'&&gPronto"); w()
        J(f"(()=>{{LS.poe('ads.meta.chave','{CHAVE}');S.ads.meta.conta='900100200300';S.ads.meta.nome='Imobiliária Exemplo';LS.poe('ads.g.id','{GID}');LS.poe('ads.g.segredo','{GSEG}');LS.poe('ads.g.renova','{RENOVA}');S.ads.google.conta='1112223333';S.ads.google.nome='Imobiliária Exemplo Google';location.hash='anuncios'}})()"); w(600)
        ok("1 o painel oferece Nova campanha e avisa que ela nasce pausada",J("!!document.querySelector('a[href=\"#anuncios/nova\"]')") and 'nasce pausada' in tela())
        g.click("a[href='#anuncios/nova']"); W("CP.apoio&&CP.apoio.paginas.length===1"); w(300); t=tela()
        ok("2 Meta: a tela parte das peças aprovadas",'Nova campanha no Meta Ads' in t and J("document.querySelectorAll('[data-cp=peca] option').length")>=2 and 'Escolha a peça' in t,t[:300])
        pid=J("S.pecas.find(p=>p.st==='aprovada'&&p.fmt==='post').id"); g.select_option("[data-cp=peca]",str(pid)); w(300)
        ok("2 Meta: a peça preenche o texto, o título e o link do WhatsApp",J("CP.n.texto===pc(+CP.n.peca).texto&&CP.n.texto.includes('CRECI')") and J("CP.n.link").startswith("https://wa.me/5561900000000?text=") and J("CP.n.titulo.includes('R$')&&CP.n.nome.length>5"),J("[CP.n.titulo,CP.n.link,CP.n.nome]"))
        ok("2 Meta: a Página única já vem escolhida e o mínimo da conta vale",J("CP.n.pagina")==PAG and J("CP.apoio.minimo")==6 and J("document.querySelectorAll('[data-cp=instagram] option').length")==2)
        g.fill("[data-cp=diario]","3"); w(200); ok("3 valor por dia abaixo do mínimo da conta é barrado",'precisa ficar entre R$\xa06,00' in J("document.querySelector('#cpres').innerText")); g.fill("[data-cp=diario]","20"); w(200)
        g.fill("[data-cp=cidadeQ]","Brasília"); g.keyboard.press("Enter"); W("CP.achados&&!CP.buscando"); w(200); ok("3 a busca de cidade mostra só cidade, com o estado",J("CP.achados.length")==2 and 'Brasília, Distrito Federal' in tela() and 'Asa Sul' not in tela())
        g.click("[data-a=cpUsaCidade][data-k='0']"); w(300); r=J("document.querySelector('#cpres').innerText")
        ok("3 o resumo mostra o valor por dia, o fim e o teto",'R$\xa020,00' in r and 'por 7 dias' in r and 'No máximo R$\xa0140,00' in r and 'Brasília, Distrito Federal, raio de 25 km, de 25 a 65 anos' in r and 'Pronta para criar' in r,r); g.screenshot(path=_SAIDA+"cp6-meta.png",full_page=True)
        g.select_option("[data-cp=instagram]",IGU); w(200); g.click("[data-a=cpCria]"); W("location.hash==='#anuncios'&&S.ads.criadas.length===1",timeout=20000); w(400)
        ca=posts(f"/{ACT}/campaigns")[0]; cj=ca["j"]; ok("4 a campanha nasce pausada, com os campos que a Meta exige",cj["status"]=="PAUSED" and cj["objective"]=="OUTCOME_TRAFFIC" and cj["special_ad_categories"]==[] and cj["is_adset_budget_sharing_enabled"] is False and ca["auth"]=="Bearer "+CHAVE and len(ca["unica"])>20,cj)
        aj=posts(f"/{ACT}/adsets")[0]["j"]; tg=aj["targeting"]
        ok("4 o conjunto leva o valor em centavos, a data de fim e o público exato",aj["daily_budget"]==2000 and aj["status"]=="ACTIVE" and aj["bid_strategy"]=="LOWEST_COST_WITHOUT_CAP" and aj["optimization_goal"]=="LINK_CLICKS" and aj["end_time"]>time.time()+6*86400 and aj["end_time"]<time.time()+8*86400 and tg["geo_locations"]=={"cities":[{"key":"269969","radius":25,"distance_unit":"kilometer"}]} and "countries" not in tg["geo_locations"] and tg["age_min"]==25 and tg["age_max"]==65 and tg["targeting_automation"]=={"advantage_audience":0} and "destination_type" not in aj,aj)
        ij=posts(f"/{ACT}/adimages")[0]["j"]; ok("4 a imagem da peça segue em JPEG",ij["bytes"].startswith("/9j/") and len(ij["bytes"])>20000,ij["bytes"][:30])
        kj=posts(f"/{ACT}/adcreatives")[0]["j"]; ld=kj["object_story_spec"]["link_data"]
        ok("4 o criativo leva a Página, o Instagram, o texto da peça e o botão com o mesmo link",kj["object_story_spec"]["page_id"]==PAG and kj["object_story_spec"]["instagram_user_id"]==IGU and ld["image_hash"]=="a1b2c3d4e5f60718293a4b5c6d7e8f90" and "CRECI" in ld["message"] and ld["link"].startswith("https://wa.me/5561900000000") and ld["call_to_action"]=={"type":"LEARN_MORE","value":{"link":ld["link"]}},kj)
        dj=posts(f"/{ACT}/ads")[0]["j"]; ok("4 o anúncio é criado dentro do conjunto",dj["adset_id"] and dj["creative"]["creative_id"] and dj["status"]=="ACTIVE")
        cid=J("S.ads.criadas[0].id"); t=tela(); ok("5 a campanha aparece como pausada, e nada foi ativado",'Criadas pelo estúdio' in t and 'Pausada: não está gastando' in t and 'R$\xa020,00 por dia' in t and posts("/"+cid)==[] and J("!JSON.stringify(S).includes('chave-de-mentira')"),t[:600]); g.screenshot(path=_SAIDA+"cp6-criada.png",full_page=True)
        g.click("[data-a=cpEstado][data-v=ACTIVE]"); w(); d=J("document.querySelector('#janela').innerText"); ok("6 ativar pede confirmação com o valor",'gasta dinheiro de verdade' in d and 'R$\xa020,00 por dia' in d and J("document.querySelector('#janela [name=ciente]').required") and posts("/"+cid)==[],d)
        g.check("#janela [name=ciente]"); g.click("#janela button.p"); W("S.ads.criadas[0].estado==='ACTIVE'"); w(300); ok("6 confirmado, a campanha é ativada com uma chamada",posts("/"+cid)[-1]["j"]=={"status":"ACTIVE"} and 'Ativa' in tela())
        g.click("[data-a=cpEstado][data-v=PAUSED]"); W("S.ads.criadas[0].estado==='PAUSED'"); ok("6 pausar é direto",posts("/"+cid)[-1]["j"]=={"status":"PAUSED"})
        # falha no meio: desfaz
        M["falha"]="app"; n0=len(posts(f"/{ACT}/campaigns")); J("location.hash='anuncios/nova'"); w(400); g.select_option("[data-cp=peca]",str(pid)); w(200); g.fill("[data-cp=cidadeQ]","Brasília"); g.click("[data-a=cpBusca]"); W("CP.achados&&!CP.buscando"); g.click("[data-a=cpUsaCidade][data-k='0']"); w(200); g.click("[data-a=cpCria]"); W("CP.erro&&!CP.criando",timeout=20000); w(200)
        nova=posts(f"/{ACT}/campaigns")[-1]; apag=[x for x in M["p"] if x["m"]=="DELETE"]; r=J("document.querySelector('#cpres').innerText")
        ok("7 se um passo falha, a campanha criada pela metade é apagada e a tela explica",len(posts(f"/{ACT}/campaigns"))==n0+1 and len(apag)==1 and J("S.ads.criadas.length")==1 and 'A campanha não foi criada' in r and 'modo ao vivo' in r,r); M["falha"]=""
        # WhatsApp da Página
        g.check("[data-cp=destino][value=whatsapp]"); w(300); g.click("[data-a=cpCria]"); W("location.hash==='#anuncios'&&S.ads.criadas.length===2",timeout=20000)
        aj=posts(f"/{ACT}/adsets")[-1]["j"]; ld=posts(f"/{ACT}/adcreatives")[-1]["j"]["object_story_spec"]["link_data"]
        ok("8 destino WhatsApp da Página: conjunto e botão no formato de conversa",aj["destination_type"]=="WHATSAPP" and aj["promoted_object"]=={"page_id":PAG} and ld["link"]=="https://api.whatsapp.com/send" and ld["call_to_action"]=={"type":"WHATSAPP_MESSAGE","value":{"app_destination":"WHATSAPP"}},(aj,ld))
        # vídeo do imóvel
        vid=J("(()=>{const p=S.pecas.find(p=>p.fmt==='video');p.st='aprovada';return p.id})()"); J("location.hash='anuncios/nova'"); w(400); g.select_option("[data-cp=peca]",str(vid)); w(200); g.fill("[data-cp=cidadeQ]","Brasília"); g.click("[data-a=cpBusca]"); W("CP.achados&&!CP.buscando"); g.click("[data-a=cpUsaCidade][data-k='0']"); w(200)
        ok("9 com vídeo, a tela avisa do risco de a Meta recusar",'A Meta pode recusar vídeo' in tela()); g.click("[data-a=cpCria]"); W("location.hash==='#anuncios'&&S.ads.criadas.length===3||!!CP.erro",timeout=120000); w(300)
        env=[x for x in M["p"] if x["c"]=="envio"]; vd=posts(f"/{ACT}/adcreatives")[-1]["j"]["object_story_spec"].get("video_data",{}); fases=[x["j"].get("upload_phase") for x in posts(f"/{ACT}/video_ads")]
        ok("9 o vídeo é enviado em MP4 comum, espera a Meta preparar e vai com a capa",J("S.ads.criadas.length")==3 and fases==["start","finish"] and len(env)==1 and env[0]["h"]["authorization"]=="OAuth "+CHAVE and env[0]["h"]["file_size"]==str(len(M["video"])) and M["video"][4:8]==b"ftyp" and b"moof" not in M["video"][:4000] and len(M["video"])>200000 and vd.get("video_id")=="777000111222333" and vd.get("image_hash") and vd["call_to_action"]["value"]["link"].startswith("https://wa.me/"),(J("CP.erro"),fases,len(M["video"]),vd))
        # Google
        g.click("[data-a=adAba][data-v=google]"); w(400); g.click("a[href='#anuncios/nova']"); w(400); t=tela(); ok("10 Google: a tela parte da ficha do imóvel",'Nova campanha no Google Ads' in t and 'Página do imóvel no seu site' in t)
        g.select_option("[data-cp=im]","1"); w(300); T=J("CP.n.titulos.filter(Boolean)"); D=J("CP.n.descricoes.filter(Boolean)"); P=J("CP.n.palavras.split('\\n')")
        ok("10 Google: títulos de até 30 letras, descrições de até 90 e palavras-chave do bairro",len(T)>=3 and all(len(x)<=30 for x in T) and len(D)>=2 and all(len(x)<=90 for x in D) and J("(im(1).tipo+' '+im(1).bairro).toLowerCase()") in P and len(P)>=3 and 'CRECI' in D[1],(T,D,P))
        g.fill("[data-cp=url]","https://wa.me/5561900000000"); w(200); ok("10 Google: link de WhatsApp não serve de destino",'link de WhatsApp não é aceito' in J("document.querySelector('#cpres').innerText")); g.fill("[data-cp=url]","https://imobiliaria.example/imovel/AN-001"); w(200)
        g.fill("[data-cp=cidadeQ]","Brasília"); g.click("[data-a=cpBusca]"); W("CP.achados&&!CP.buscando"); w(200); ok("10 Google: a busca de cidade ignora local que vai sair do ar",J("CP.achados.length")==1 and 'Brasília,Distrito Federal,Brasil' in tela()); g.click("[data-a=cpUsaCidade][data-k='0']"); w(200); g.screenshot(path=_SAIDA+"cp6-google.png",full_page=True)
        M["falha"]="politica"; g.click("[data-a=cpCria]"); W("CP.erro&&!CP.criando",timeout=20000); ok("11 Google: texto barrado por política vira aviso claro",'barrou o texto por política' in J("CP.erro") and 'PUNCTUATION' in J("CP.erro") and J("S.ads.criadas.length")==3,J("CP.erro")); M["falha"]=""
        g.click("[data-a=cpCria]"); W("location.hash==='#anuncios'&&S.ads.criadas.length===4",timeout=20000); w(300); mu=M["gmut"][-1]; ops=mu["j"]["mutateOperations"]; chaves=[list(o)[0] for o in ops]
        bud=ops[0]["campaignBudgetOperation"]["create"]; camp=ops[1]["campaignOperation"]["create"]
        neg=[o["campaignCriterionOperation"]["create"] for o in ops if "campaignCriterionOperation" in o and o["campaignCriterionOperation"]["create"].get("negative")]; ligados=[o["campaignAssetOperation"]["create"] for o in ops if "campaignAssetOperation" in o]; ass=M["gass"][-1]["operations"]
        ok("12 Google: a campanha entra num pedido só, com orçamento, campanha pausada, cidade, negativas, grupo, palavras e anúncio",mu["auth"]=="Bearer acesso-dois" and chaves[:3]==["campaignBudgetOperation","campaignOperation","campaignCriterionOperation"] and chaves.count("adGroupOperation")==1 and chaves.count("adGroupAdOperation")==1 and chaves.count("adGroupCriterionOperation")==len(P) and "partialFailure" not in mu["j"] and chaves.index("adGroupAdOperation")<chaves.index("campaignAssetOperation"),chaves)
        ok("12 Google: valor em micros, campanha pausada, só na pesquisa e com data de fim",bud["amountMicros"]==30000000 and bud["explicitlyShared"] is False and camp["status"]=="PAUSED" and camp["advertisingChannelType"]=="SEARCH" and camp["targetSpend"]=={} and camp["containsEuPoliticalAdvertising"]=="DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING" and re.fullmatch(r"\d{4}-\d\d-\d\d 23:59:59",camp["endDateTime"]) and camp["networkSettings"]["targetSearchNetwork"] is False,(bud,camp))
        ok("12 Google: cidade sem idioma, palavras em frase e anúncio com a página do imóvel",ops[2]["campaignCriterionOperation"]["create"]["location"]=={"geoTargetConstant":"geoTargetConstants/1001541"} and not any("language" in json.dumps(o) for o in ops) and all(o["adGroupCriterionOperation"]["create"]["keyword"]["matchType"]=="PHRASE" for o in ops if "adGroupCriterionOperation" in o) and [o for o in ops if "adGroupAdOperation" in o][0]["adGroupAdOperation"]["create"]["ad"]["finalUrls"]==["https://imobiliaria.example/imovel/AN-001"],ops[2])
        ok("12 Google: a ficha de venda já sugere negativas de aluguel, e elas entram na campanha",[n["keyword"]["text"] for n in neg]==["aluguel","alugar","temporada"] and all(n["keyword"]["matchType"]=="PHRASE" and n["campaign"].endswith("/campaigns/-2") for n in neg),neg)
        ok("12 Google: frases de destaque e telefone são criados antes e ligados à campanha no mesmo pedido dela",len(M["gass"])>=1 and [list(o["create"])[0] for o in ass]==["calloutAsset"]*(len(ass)-1)+["callAsset"] and all(len(o["create"]["calloutAsset"]["calloutText"])<=25 for o in ass[:-1]) and ass[-1]["create"]["callAsset"]=={"countryCode":"BR","phoneNumber":"61900000000"} and [x["fieldType"] for x in ligados]==["CALLOUT"]*(len(ass)-1)+["CALL"] and [x["asset"] for x in ligados]==[f"customers/1112223333/assets/{9000+k}" for k in range(len(ass))],(ass,ligados))
        t=tela(); ok("13 Google: a campanha aparece pausada",'Pausada: não está gastando' in t and 'R$\xa030,00 por dia' in t and M["gest"]==[],t[:500])
        g.click("[data-a=cpEstado][data-v=ACTIVE]"); w(); g.check("#janela [name=ciente]"); g.click("#janela button.p"); W("S.ads.criadas[0].estado==='ACTIVE'"); op=M["gest"][-1]["operations"][0]
        ok("13 Google: ativar muda só a situação da campanha",op=={"update":{"resourceName":"customers/1112223333/campaigns/7788","status":"ENABLED"},"updateMask":"status"},op)
        w(1000); g.reload(); W("typeof gPronto!=='undefined'&&gPronto"); w(500); ok("14 ao abrir de novo, as campanhas criadas continuam na lista",J("S.ads.criadas.length")==4 and J("S.ads.criadas[0].estado")=="ACTIVE")
        g.set_viewport_size({"width":390,"height":844}); J("location.hash='anuncios/nova'"); w(500); ok("15 no celular a tela de nova campanha não estoura a largura",J("document.documentElement.scrollWidth<=window.innerWidth+1"),J("document.documentElement.scrollWidth"))
        ok("sem erro de JavaScript",not er,er); b.close()
finally:
    sv.terminate(); fora.shutdown(); shutil.rmtree(CASA,ignore_errors=True); print("capturas em",_SAIDA); print(len(falhas),"falha(s)")
