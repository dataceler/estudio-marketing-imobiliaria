# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/ce6.py
# Campanhas além do básico: na Meta, cadastro por formulário, alcance, várias cidades, interesses e onde aparece; no Google, tipo de
# correspondência, teto por clique e várias cidades; e, nas duas, abrir uma campanha que já existe, ver a análise do anúncio e editar.
# Usa uma Meta e um Google de mentira nesta máquina, que guardam o que recebem e devolvem na leitura: nenhuma campanha de verdade é tocada.
# Precisa de Python com Playwright e do Chrome instalado.
from entrada import ENTRADA, ABRE, espera
import pathlib as _pl, tempfile as _tf, os, shutil, subprocess, time, json, threading, urllib.parse, urllib.request, urllib.error, re, copy
from datetime import date, timedelta, datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
CASA=_tf.mkdtemp(prefix="mkt-casa-")+"/"; PORTA="5178"; U=f"http://127.0.0.1:{PORTA}"; FORA_PORTA=5179; FORA=f"http://127.0.0.1:{FORA_PORTA}"
CHAVE="chave-de-mentira-do-meta-ads-000000000000"; GID="123456789012-abcdefghij0123456789.apps.googleusercontent.com"; GSEG="segredo-de-mentira-000000"; RENOVA="renova-de-mentira-0000000000000000"
CONTA="900100200300"; ACT="act_"+CONTA; PAG="100200300400500"; TKPAG="token-da-pagina-de-mentira-0000000000"; FORM="555000111222333"; GC="1112223333"; GCAMP="7788"; GRUPO="555"
dia=lambda n: (date.today()+timedelta(days=n)).isoformat()
# ---- a Meta de mentira: guarda campanhas, conjuntos, criativos e anúncios, e devolve na leitura o que guardou
M={"p":[],"prox":23850000000000001,"camp":{},"conj":{},"cri":{},"anu":{},"tos":True,"falha":"","feedback":{}}
def novo(): M["prox"]+=1; return str(M["prox"])
posts=lambda cam: [x for x in M["p"] if x["m"]=="POST" and x["c"]==cam]
CID={"269969":("Brasília","Distrito Federal"),"270001":("Goiânia","Goiás")}
def le_conjunto(s):
    tg=copy.deepcopy(s["targeting"])
    for c in tg.get("geo_locations",{}).get("cities",[]): c.update({"name":CID[c["key"]][0],"region":CID[c["key"]][1],"country":"BR"})
    return {"id":s["id"],"name":s["name"],"status":s["status"],"daily_budget":str(s["daily_budget"]),"end_time":datetime.fromtimestamp(s["end_time"],timezone(timedelta(hours=-3))).strftime("%Y-%m-%dT%H:%M:%S-0300"),"optimization_goal":s["optimization_goal"],"targeting":tg}
# ---- o Google de mentira: uma campanha de pesquisa com orçamento, palavras, negativas, anúncio e pesquisas
G={"nome":"AC-204 · Pesquisa","status":"PAUSED","fim":dia(10),"orc":30000000,"dividido":False,"teto":0,"prox":900,
   "kw":[{"id":"801","text":"apartamento águas claras","match":"PHRASE"},{"id":"802","text":"comprar apartamento águas claras","match":"PHRASE"}],
   "neg":[{"id":"701","text":"aluguel"}],"ad":{"id":"4411","url":"https://imobiliaria.example/imovel/AC-204","h":["Apartamento em Águas Claras","3 quartos, 2 vagas","Agende a sua visita"],"d":["Apartamento com vista livre e churrasqueira.","Fale com a Imobiliária Exemplo. CRECI 0000-J"]},
   "termos":[("apartamento águas claras 3 quartos",40,900,81.5),("apartamento para alugar águas claras",12,300,22.4),("aluguel águas claras",3,80,5.0)],"mut":[],"falha":""}
def gaql(q):
    if "FROM campaign_criterion" in q: return [{"campaignCriterion":{"criterionId":"1","type":"LOCATION","negative":False,"location":{"geoTargetConstant":"geoTargetConstants/1001541"}}}]+[{"campaignCriterion":{"criterionId":n["id"],"type":"KEYWORD","negative":True,"keyword":{"text":n["text"],"matchType":"PHRASE"}}} for n in G["neg"]]
    if "FROM ad_group_criterion" in q: return [{"adGroup":{"id":GRUPO},"adGroupCriterion":{"criterionId":k["id"],"status":"ENABLED","keyword":{"text":k["text"],"matchType":k["match"]}}} for k in G["kw"]]
    if "FROM ad_group_ad" in q and "policy_summary" in q: return [{"adGroup":{"id":GRUPO},"adGroupAd":{"status":"ENABLED","adStrength":"GOOD","policySummary":{"approvalStatus":"APPROVED_LIMITED","reviewStatus":"REVIEWED","policyTopicEntries":[{"topic":"HOUSING","type":"LIMITED"}]},"ad":{"id":G["ad"]["id"],"finalUrls":[G["ad"]["url"]],"responsiveSearchAd":{"headlines":[{"text":x} for x in G["ad"]["h"]],"descriptions":[{"text":x} for x in G["ad"]["d"]]}}}}]
    if "FROM search_term_view" in q: return [{"searchTermView":{"searchTerm":t},"metrics":{"clicks":str(c),"impressions":str(i),"costMicros":str(int(g*1e6))}} for t,c,i,g in G["termos"]]
    if "FROM geo_target_constant" in q: return [{"geoTargetConstant":{"resourceName":"geoTargetConstants/1001541","canonicalName":"Brasília,Distrito Federal,Brasil"}}]
    if "FROM campaign " in q and "campaign_budget.amount_micros" in q: return [{"campaign":{"id":GCAMP,"name":G["nome"],"status":G["status"],"advertisingChannelType":"SEARCH","endDateTime":G["fim"]+" 23:59:59","campaignBudget":f"customers/{GC}/campaignBudgets/55",**({"targetSpend":{"cpcBidCeilingMicros":str(G["teto"])}} if G["teto"] else {})},"campaignBudget":{"amountMicros":str(G["orc"]),"explicitlyShared":G["dividido"],"referenceCount":"2" if G["dividido"] else "1"}}]
    return []
def aplica(ops):
    for o in ops:
        (k,v),=o.items()
        if k=="campaignBudgetOperation" and "update" in v: G["orc"]=int(v["update"]["amountMicros"])
        elif k=="campaignOperation" and "update" in v:
            if "name" in v["update"]: G["nome"]=v["update"]["name"]
            if "endDateTime" in v["update"]: G["fim"]=v["update"]["endDateTime"][:10]
        elif k=="adGroupCriterionOperation" and "create" in v: G["prox"]+=1; G["kw"].append({"id":str(G["prox"]),"text":v["create"]["keyword"]["text"],"match":v["create"]["keyword"]["matchType"]})
        elif k=="adGroupCriterionOperation" and "remove" in v: G["kw"]=[x for x in G["kw"] if not v["remove"].endswith("~"+x["id"])]
        elif k=="campaignCriterionOperation" and "create" in v: G["prox"]+=1; G["neg"].append({"id":str(G["prox"]),"text":v["create"]["keyword"]["text"]})
        elif k=="campaignCriterionOperation" and "remove" in v: G["neg"]=[x for x in G["neg"] if not v["remove"].endswith("~"+x["id"])]
        elif k=="adOperation": u=v["update"]; G["ad"].update({**({"url":u["finalUrls"][0]} if "finalUrls" in u else {}),**({"h":[x["text"] for x in u["responsiveSearchAd"]["headlines"]],"d":[x["text"] for x in u["responsiveSearchAd"]["descriptions"]]} if "responsiveSearchAd" in u else {})})
class Fora(BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def manda(self,cod,j):
        b=json.dumps(j).encode(); self.send_response(cod); self.send_header("content-type","application/json"); self.send_header("content-length",str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        u=urllib.parse.urlparse(self.path); q=urllib.parse.parse_qs(u.query); c=u.path.replace("/v27.0",""); f=(q.get("fields") or [""])[0]; M["p"].append({"m":"GET","c":c,"q":q,"auth":self.headers.get("authorization","")})
        if c==f"/{ACT}/promote_pages": return self.manda(200,{"data":[{"id":PAG,"name":"Imobiliária Exemplo"}]})
        if c==f"/{ACT}/instagram_accounts": return self.manda(200,{"data":[]})
        if c==f"/{ACT}/minimum_budgets": return self.manda(200,{"data":[{"currency":"BRL","min_daily_budget_imp":600}]})
        if c==f"/{ACT}": return self.manda(200,{"name":"Imobiliária Exemplo","currency":"BRL","timezone_name":"America/Sao_Paulo"})
        if c==f"/{PAG}" and f=="access_token": return self.manda(200,{"access_token":TKPAG,"id":PAG})
        if c==f"/{PAG}" and f=="leadgen_tos_accepted": return self.manda(200,{"leadgen_tos_accepted":M["tos"],"id":PAG})
        if c==f"/{PAG}/leadgen_forms": return self.manda(200,{"data":[{"id":FORM,"name":"Interesse em imóvel","status":"ACTIVE"},{"id":"555000111222999","name":"Formulário antigo","status":"ARCHIVED"}]})
        if c=="/search" and q.get("type")==["adinterest"]: return self.manda(200,{"data":[{"id":"6003139266461","name":"Imóveis","path":["Interesses","Negócios e indústria","Imóveis"]},{"id":"6003456330903","name":"Financiamento imobiliário","path":["Interesses","Finanças","Financiamento imobiliário"]}]})
        if c=="/search": return self.manda(200,{"data":[{"key":k,"name":n,"type":"city","country_code":"BR","region":r} for k,(n,r) in CID.items() if n.lower().startswith(q.get("q",[""])[0].lower()[:3])]})
        m=re.fullmatch(r"/(\d+)",c)
        if m and m[1] in M["camp"]: x=M["camp"][m[1]]; return self.manda(200,{"id":x["id"],"name":x["name"],"status":x["status"],"effective_status":x["status"],"objective":x["objective"],"account_id":x.get("conta",CONTA)})
        m=re.fullmatch(r"/(\d+)/adsets",c)
        if m and m[1] in M["camp"]: return self.manda(200,{"data":[le_conjunto(s) for s in M["conj"].values() if s["campaign_id"]==m[1]]})
        m=re.fullmatch(r"/(\d+)/ads",c)
        if m and m[1] in M["camp"]:
            sets=[s["id"] for s in M["conj"].values() if s["campaign_id"]==m[1]]
            return self.manda(200,{"data":[{"id":a["id"],"name":a["name"],"status":a["status"],"effective_status":M["feedback"].get("estado") or ("CAMPAIGN_PAUSED" if M["camp"][m[1]]["status"]=="PAUSED" else "ACTIVE"),**({"ad_review_feedback":{"global":M["feedback"]["motivos"]}} if M["feedback"].get("motivos") else {}),"creative":{"id":a["creative"],"object_story_spec":M["cri"][a["creative"]]["object_story_spec"]}} for a in M["anu"].values() if a["adset_id"] in sets]})
        if "/insights" in c or c.endswith("/campaigns") or c.endswith("/ads"): return self.manda(200,{"data":[]})
        self.manda(404,{"error":{"message":"não existe","code":100}})
    def do_POST(self):
        c=urllib.parse.urlparse(self.path).path; bruto=self.rfile.read(int(self.headers.get("content-length") or 0)); tipo=self.headers.get("content-type","")
        if c=="/google/token": return self.manda(200,{"access_token":"acesso-dois","expires_in":3600})
        if c=="/v26/geoTargetConstants:suggest": return self.manda(200,{"geoTargetConstantSuggestions":[{"geoTargetConstant":{"resourceName":"geoTargetConstants/1001541" if "Bras" in bruto.decode() else "geoTargetConstants/1001655","name":"x","canonicalName":"Brasília,Distrito Federal,Brasil" if "Bras" in bruto.decode() else "Goiânia,Goiás,Brasil","targetType":"City","status":"ENABLED"}}]})
        if c==f"/v26/customers/{GC}/googleAds:searchStream": return self.manda(200,[{"results":gaql(json.loads(bruto)["query"])}])
        if c==f"/v26/customers/{GC}/assets:mutate": j=json.loads(bruto); return self.manda(200,{"results":[{"resourceName":f"customers/{GC}/assets/{9000+k}"} for k,_ in enumerate(j["operations"])]})
        if c==f"/v26/customers/{GC}/googleAds:mutate":
            j=json.loads(bruto); G["mut"].append(j)
            if G["falha"]: return self.manda(400,{"error":{"code":400,"message":"x","status":"INVALID_ARGUMENT","details":[{"errors":[{"errorCode":{"x":"y"},"message":G["falha"]}]}]}})
            if not any("create" in o.get("campaignOperation",{}) for o in j["mutateOperations"]): aplica(j["mutateOperations"])
            return self.manda(200,{"mutateOperationResponses":[{"campaignBudgetResult":{"resourceName":f"customers/{GC}/campaignBudgets/55"}},{"campaignResult":{"resourceName":f"customers/{GC}/campaigns/{GCAMP}"}}]})
        c=c.replace("/v27.0",""); j=dict(urllib.parse.parse_qsl(bruto.decode())) if "x-www-form-urlencoded" in tipo else json.loads(bruto or b"{}")
        M["p"].append({"m":"POST","c":c,"j":j,"auth":self.headers.get("authorization","")})
        if c==f"/{ACT}/adimages": return self.manda(200,{"images":{"bytes":{"hash":"a1b2c3d4e5f60718293a4b5c6d7e8f90"}}})
        if c==f"/{ACT}/campaigns": i=novo(); M["camp"][i]={"id":i,**j}; return self.manda(200,{"id":i})
        if c==f"/{ACT}/adsets": i=novo(); M["conj"][i]={"id":i,**j}; return self.manda(200,{"id":i})
        if c==f"/{ACT}/adcreatives": i=novo(); M["cri"][i]={"id":i,**j}; return self.manda(200,{"id":i})
        if c==f"/{ACT}/ads": i=novo(); M["anu"][i]={"id":i,"name":j["name"],"status":j["status"],"adset_id":j["adset_id"],"creative":j["creative"]["creative_id"]}; return self.manda(200,{"id":i})
        m=re.fullmatch(r"/(\d+)",c)
        if m:
            if M["falha"]=="limite" and m[1] in M["conj"]: return self.manda(400,{"error":{"message":"You can only change your ad set budget 4 times per hour","code":613,"error_subcode":1487632}})
            for t in ("camp","conj"):
                if m[1] in M[t]: M[t][m[1]].update(j); return self.manda(200,{"success":True})
            if m[1] in M["anu"]: M["anu"][m[1]]["creative"]=j["creative"]["creative_id"]; return self.manda(200,{"success":True})
        self.manda(404,{"error":{"message":"não existe","code":100}})
    def do_DELETE(self): M["p"].append({"m":"DELETE","c":self.path}); self.manda(200,{"success":True})
fora=ThreadingHTTPServer(("127.0.0.1",FORA_PORTA),Fora); threading.Thread(target=fora.serve_forever,daemon=True).start()
amb={"HOME":CASA,"PATH":os.path.dirname(shutil.which("node"))+":/usr/bin:/bin","PORTA":PORTA,"MKT_ENTRADA":ENTRADA,"MKT_DADOS":CASA+"estudio","IG_GRAFO":FORA,"IG_ENVIO":FORA,"GG_TOKEN":FORA+"/google/token","GG_ADS":FORA,"MT_ESPERAS":"0.2,0.2"}
falhas=[]
def ok(n,c,x=""):
    print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
    if not c: falhas.append(n)
def pede(cam,corpo):
    try: return 200,json.load(urllib.request.urlopen(urllib.request.Request(U+cam,data=json.dumps(corpo).encode(),headers={"content-type":"application/json","origin":U})))
    except urllib.error.HTTPError as e: return e.code,json.load(e)
IMG="data:image/jpeg;base64,/9j/4AAQSkZJRg=="
BASE={"chave":CHAVE,"conta":CONTA,"nome":"Teste","pagina":PAG,"destino":"link","link":"https://imobiliaria.example/x","botao":"LEARN_MORE","texto":"Texto","titulo":"Título","cidades":[{"key":"269969","nome":"Brasília"}],"raio":25,"idadeMin":25,"idadeMax":65,"diario":20,"fim":dia(8),"imagem":IMG}
GB={"id":GID,"segredo":GSEG,"renova":RENOVA,"conta":GC}
sv=subprocess.Popen(["node",_RAIZ+"servidor.mjs"],cwd=_RAIZ,env=amb,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
try:
    espera(PORTA); n0=len(M["camp"])
    for nome,muda in [("seis cidades",{"cidades":[{"key":str(100000+k),"nome":"x"} for k in range(6)]}),("cidade repetida",{"cidades":[{"key":"269969","nome":"a"},{"key":"269969","nome":"b"}]}),("interesse inválido",{"interesses":[{"id":"abc","nome":"x"}]}),("nove interesses",{"interesses":[{"id":str(600000+k),"nome":"x"} for k in range(9)]}),("cadastro sem formulário",{"destino":"cadastros"})]:
        st,j=pede("/anuncios/meta/cria",{**BASE,**muda}); ok("0 Meta recusa "+nome,st==400,(st,j))
    ok("0 nenhuma recusa chegou a criar nada na Meta",len(M["camp"])==n0)
    st,j=pede("/anuncios/meta/cria",{**BASE,"destino":"alcance"}); a=list(M["camp"].values())[-1]; s=list(M["conj"].values())[-1]
    ok("1 alcance: objetivo de reconhecimento, conjunto buscando alcance e ligado à Página",st==200 and a["objective"]=="OUTCOME_AWARENESS" and a["status"]=="PAUSED" and s["optimization_goal"]=="REACH" and s["billing_event"]=="IMPRESSIONS" and s["promoted_object"]=={"page_id":PAG} and "destination_type" not in s,(a,s))
    alc=a["id"]
    with sync_playwright() as p:
        b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
        g=b.new_page(viewport={"width":1440,"height":900}); g.on("pageerror",lambda x:er.append(str(x))); g.goto(U+ABRE); J=g.evaluate; w=lambda t=300:g.wait_for_timeout(t)
        tela=lambda:J("document.querySelector('#tela').innerText"); res=lambda:J("document.querySelector('#cpres').innerText")
        def W(e,timeout=10000):
            fim=time.time()+timeout/1000
            while time.time()<fim:
                if J(e): return
                g.wait_for_timeout(100)
            raise Exception("não aconteceu: "+e)
        W("typeof gPronto!=='undefined'&&gPronto"); w()
        J(f"(()=>{{LS.poe('ads.meta.chave','{CHAVE}');S.ads.meta.conta='{CONTA}';S.ads.meta.nome='Imobiliária Exemplo';LS.poe('ads.g.id','{GID}');LS.poe('ads.g.segredo','{GSEG}');LS.poe('ads.g.renova','{RENOVA}');S.ads.google.conta='{GC}';S.ads.google.nome='Exemplo Google';location.hash='anuncios/nova'}})()"); W("CP.apoio&&CP.apoio.paginas.length===1"); w(300)
        ok("2 a tela oferece os quatro tipos de campanha",J("[...document.querySelectorAll('[data-cp=destino]')].map(r=>r.value)")==['link','whatsapp','cadastros','alcance'] and 'Cadastros' in tela() and 'Alcance' in tela())
        pid=J("S.pecas.find(p=>p.st==='aprovada'&&p.fmt==='post').id"); g.select_option("[data-cp=peca]",str(pid)); w(300)
        # cadastro: a Página sem os termos aceitos
        M["tos"]=False; g.check("[data-cp=destino][value=cadastros]"); W("CP.forms&&CP.forms.pagina"); w(200)
        ok("3 cadastro: Página sem os termos aceitos vira aviso com o caminho, e não dá para criar",'ainda não aceitou os termos' in tela() and 'facebook.com/ads/leadgen/tos' in J("document.querySelector('#tela').innerHTML") and 'precisa aceitar os termos' in res() and 'Pronta para criar' not in res() and J("CP.n.formulario")=='',res())
        M["tos"]=True; J("CP.forms=null;render();cpForms()"); W("CP.forms&&CP.forms.lista.length===1"); w(300)
        fp=[x for x in M["p"] if x["c"]==f"/{PAG}/leadgen_forms"][-1]
        ok("3 cadastro: os formulários ativos vêm pela chave da Página, e o único já fica escolhido",fp["auth"]=="Bearer "+TKPAG and J("CP.n.formulario")==FORM and J("document.querySelectorAll('[data-cp=formulario] option').length")==2 and 'Formulário antigo' not in tela() and 'não recebe nem guarda' in tela(),tela()[:500])
        ok("3 cadastro: o link de destino deixa de ser pedido",'O link de destino' not in res() and J("!document.querySelector('[data-cp=link]')"))
        # duas cidades, um interesse e só Instagram
        for q in ("Brasília","Goiânia"):
            g.fill("[data-cp=cidadeQ]",q); g.click("[data-a=cpBusca]"); W("CP.achados&&!CP.buscando"); g.click("[data-a=cpUsaCidade][data-k='0']"); w(200)
        ok("4 duas cidades entram, e o resumo avisa que vale a cidade inteira",J("CP.n.cidades.map(c=>c.key)")==['269969','270001'] and 'Brasília, Distrito Federal; Goiânia, Goiás, a cidade inteira de cada uma' in res() and 'sem raio' in tela(),res())
        g.fill("[data-cp=cidadeQ]","Brasília"); g.click("[data-a=cpBusca]"); W("CP.achados&&!CP.buscando"); g.click("[data-a=cpUsaCidade][data-k='0']"); w(200); ok("4 cidade repetida não entra duas vezes",J("CP.n.cidades.length")==2 and 'já está na lista' in J("document.querySelector('#aviso').innerText")); J("CP.achados=null;render()")
        g.fill("[data-cp=interQ]","imóveis"); g.keyboard.press("Enter"); W("CP.inter&&!CP.interBusca"); w(200); ok("5 a busca de interesse mostra o caminho de cada um",J("CP.inter.length")==2 and 'Interesses › Negócios e indústria' in tela()); g.click("[data-a=cpInterUsa][data-k='0']"); w(200)
        g.select_option("[data-cp=onde]","instagram"); w(200); ok("5 o resumo conta o tipo e o interesse",'Cadastros.' in res() and 'com interesse em Imóveis' in res() and 'Pronta para criar' in res(),res()); g.screenshot(path=_SAIDA+"ce6-nova.png",full_page=True)
        g.click("[data-a=cpCria]"); W("location.hash==='#anuncios'&&S.ads.criadas.length===1",20000); w(300)
        c=list(M["camp"].values())[-1]; s=list(M["conj"].values())[-1]; k=list(M["cri"].values())[-1]; ld=k["object_story_spec"]["link_data"]; tg=s["targeting"]
        ok("6 cadastro: campanha de cadastros pausada e conjunto com formulário dentro do anúncio",c["objective"]=="OUTCOME_LEADS" and c["status"]=="PAUSED" and s["optimization_goal"]=="LEAD_GENERATION" and s["destination_type"]=="ON_AD" and s["promoted_object"]=={"page_id":PAG},(c,s))
        ok("6 cadastro: o botão do anúncio abre o formulário escolhido",ld["link"]=="http://fb.me/" and ld["call_to_action"]=={"type":"SIGN_UP","value":{"lead_gen_form_id":FORM}} and ld["image_hash"],ld)
        ok("6 público: duas cidades sem raio, interesse fechado e só Instagram",tg["geo_locations"]=={"cities":[{"key":"269969"},{"key":"270001"}]} and tg["flexible_spec"]==[{"interests":[{"id":"6003139266461","name":"Imóveis"}]}] and tg["publisher_platforms"]==["instagram"] and tg["targeting_automation"]=={"advantage_audience":0},tg)
        lead=c["id"]
        # ---- abrir e editar a campanha de uma cidade (a de alcance), pausada
        ok("7 a lista do estúdio leva para Ver e editar",J(f"!!document.querySelector('a[href=\"#anuncios/ver/meta/{lead}\"]')"))
        J(f"location.hash='anuncios/ver/meta/{alc}'"); W("CD.st==='ok'"); w(300); t=tela()
        ok("7 a tela mostra a situação, a análise do anúncio, o valor e o público que estão na Meta",'Pausada' in t and 'Análise: Pronto: a campanha está pausada' in t and J("CD.f.diario")==20 and J("CD.f.fim")==dia(8) and 'Brasília, Distrito Federal, raio de 25 km' in t and J("CD.f.i0===25&&CD.f.i1===65&&CD.f.raio===25") and J("CD.f.texto")=='Texto',t[:700])
        g.screenshot(path=_SAIDA+"ce6-meta.png",full_page=True)
        n=len(M["p"]); g.fill("[data-cd=nome]","Alcance Brasília"); g.fill("[data-cd=diario]","35"); g.fill("[data-cd=fim]",dia(20)); g.click("[data-a=cdGrava][data-v=valor]"); W("!CD.gravando&&CD.d.campanha.nome==='Alcance Brasília'"); w(200)
        feitos=[(x["c"],x["j"]) for x in M["p"][n:] if x["m"]=="POST"]; sid=[s["id"] for s in M["conj"].values() if s["campaign_id"]==alc][0]
        ok("8 pausada: nome, valor e fim gravam direto, cada um no lugar certo",len(feitos)==2 and feitos[0]==("/"+alc,{"name":"Alcance Brasília"}) and feitos[1][0]=="/"+sid and feitos[1][1]["daily_budget"]==3500 and set(feitos[1][1])=={"daily_budget","end_time"} and J("!document.querySelector('#janela').open") and 'Gravado: nome, valor e público' in J("document.querySelector('#aviso').innerText"),feitos)
        ok("8 a tela e o resumo passam a mostrar o que a Meta guardou",J("CD.d.conjunto.diario")==35 and J("CD.d.conjunto.fim")==dia(20) and 'R$\xa035,00' in J("document.querySelector('#cdres').innerText"),J("document.querySelector('#cdres').innerText"))
        n=len(M["p"]); g.click("[data-a=cdGrava][data-v=valor]"); W("!CD.gravando"); w(200); ok("8 gravar sem mudar nada não manda nada para a Meta",not [x for x in M["p"][n:] if x["m"]=="POST"] and 'Nada mudou' in J("document.querySelector('#aviso').innerText"))
        # ativa: aumentar pede confirmação
        g.click("[data-a=cpEstado][data-v=ACTIVE]"); w(); g.check("#janela [name=ciente]"); g.click("#janela button.p"); W("CD.d.campanha.estado==='ACTIVE'"); w(300)
        n=len(M["p"]); g.fill("[data-cd=diario]","60"); g.click("[data-a=cdGrava][data-v=valor]"); W("document.querySelector('#janela').open&&!!document.querySelector('[data-f=cdCiente]')"); d=J("document.querySelector('#janela').innerText")
        ok("9 ativa: aumentar o valor abre a pergunta com o antes e o depois, e nada é gravado antes",'aumenta o que ela pode gastar' in d and 'de R$\xa035,00 para R$\xa060,00' in d and J("document.querySelector('#janela [name=ciente]').required") and not [x for x in M["p"][n:] if x["m"]=="POST"],d)
        g.check("#janela [name=ciente]"); g.click("#janela button.p"); W("!CD.gravando&&CD.d.conjunto.diario===60"); ok("9 confirmado, o valor novo é gravado",M["conj"][sid]["daily_budget"]==6000)
        n=len(M["p"]); g.fill("[data-cd=diario]","40"); g.click("[data-a=cdGrava][data-v=valor]"); W("!CD.gravando&&CD.d.conjunto.diario===40"); ok("9 ativa: diminuir o valor grava direto",J("!document.querySelector('#janela').open") and M["conj"][sid]["daily_budget"]==4000)
        st,j=pede("/anuncios/meta/edita",{"chave":CHAVE,"conta":CONTA,"campanha":alc,"fim":dia(40)}); ok("9 o programa local recusa esticar a data de campanha ativa sem o ciente, por conta própria",st==409 and j.get("tipo")=="confirma" and M["conj"][sid]["end_time"]<time.time()+25*86400,(st,j))
        # público
        n=len(M["p"]); g.fill("[data-cd=i0]","30"); g.fill("[data-cd=i1]","60"); g.fill("[data-cd=raio]","40"); g.click("[data-a=cdGrava][data-v=publico]"); W("!CD.gravando&&CD.d.conjunto.idadeMin===30"); tg=M["conj"][sid]["targeting"]
        ok("10 público: idade e raio mudam, e o resto do público é devolvido inteiro",tg["age_min"]==30 and tg["age_max"]==60 and tg["geo_locations"]["cities"]==[{"key":"269969","radius":40,"distance_unit":"kilometer"}] and tg["targeting_automation"]=={"advantage_audience":0} and len([x for x in M["p"][n:] if x["m"]=="POST"])==1,tg)
        # texto
        n=len(M["p"]); ncri=len(M["cri"]); aid=[a["id"] for a in M["anu"].values() if a["adset_id"]==sid][0]; velho=M["anu"][aid]["creative"]
        g.fill("[data-cd=texto]","Texto novo do anúncio"); g.fill("[data-cd=titulo]","Título novo"); g.click("[data-a=cdGrava][data-v=texto]"); W("!CD.gravando&&CD.d.anuncios[0].texto==='Texto novo do anúncio'"); nk=M["cri"][M["anu"][aid]["creative"]]["object_story_spec"]; vk=M["cri"][velho]["object_story_spec"]
        ok("11 texto: nasce um criativo novo com a mesma imagem e o mesmo destino, e o anúncio passa a usar ele",len(M["cri"])==ncri+1 and M["anu"][aid]["creative"]!=velho and nk["link_data"]["message"]=="Texto novo do anúncio" and nk["link_data"]["name"]=="Título novo" and nk["link_data"]["image_hash"]==vk["link_data"]["image_hash"] and nk["link_data"]["link"]==vk["link_data"]["link"] and nk["page_id"]==PAG and vk["link_data"]["message"]=="Texto",nk)
        # reprovado, limite da Meta, mais de um conjunto, conta errada
        M["feedback"]={"estado":"DISAPPROVED","motivos":{"HOUSING_DISCRIMINATION":"O anúncio parece limitar o público por característica pessoal."}}; g.click("[data-a=cdDeNovo]"); W("CD.st==='ok'&&CD.d.anuncios[0].estado==='DISAPPROVED'"); w(200)
        ok("12 anúncio reprovado aparece com o motivo que a Meta deu",'Análise: Reprovado' in tela() and 'limitar o público por característica pessoal' in tela()); M["feedback"]={}
        M["falha"]="limite"; g.fill("[data-cd=diario]","30"); g.click("[data-a=cdGrava][data-v=valor]"); W("!CD.gravando&&!!CD.erro"); ok("12 limite de mudanças de valor da Meta vira aviso claro",'4 vezes por hora' in J("CD.erro") and 'Nada foi gravado' in J("CD.erro"),J("CD.erro")); M["falha"]=""
        M["conj"]["9"]={**copy.deepcopy(M["conj"][sid]),"id":"9"}; st,j=pede("/anuncios/meta/edita",{"chave":CHAVE,"conta":CONTA,"campanha":alc,"diario":50}); ok("12 campanha com mais de um conjunto não tem o valor mudado por aqui",st==409 and 'mais de um conjunto' in j["erro"],(st,j))
        g.click("[data-a=cdDeNovo]"); W("CD.st==='ok'&&CD.d.conjuntos===2"); w(200); ok("12 e a tela trava o valor e explica onde mudar",J("document.querySelector('[data-cd=diario]').disabled") and 'mais de um conjunto' in tela()); del M["conj"]["9"]
        M["camp"]["77777"]={"id":"77777","name":"De outra conta","status":"PAUSED","objective":"OUTCOME_TRAFFIC","conta":"111"}; st,j=pede("/anuncios/meta/campanha",{"chave":CHAVE,"conta":CONTA,"campanha":"77777"}); ok("12 campanha de outra conta de anúncios é recusada",st==400 and 'não é da conta' in j["erro"],(st,j))
        J(f"location.hash='anuncios/ver/meta/{lead}'"); W(f"CD.st==='ok'&&CD.id==='{lead}'"); w(200); t=tela()
        ok("13 campanha de duas cidades: mostra as duas, o interesse e onde aparece, e não oferece raio",'Brasília, Distrito Federal; Goiânia, Goiás' in t and 'Interesses: Imóveis' in t and 'Aparece em: Instagram' in t and J("!document.querySelector('[data-cd=raio]')"),t[:900])
        # ---- Google: criar com correspondência exata, teto e duas cidades
        st,j=pede("/anuncios/google/cria",{**GB,"nome":"Teste G","url":"https://imobiliaria.example/i","titulos":["Um título","Dois títulos","Três títulos"],"descricoes":["Uma descrição do imóvel","Outra descrição do imóvel"],"palavras":["apartamento brasília"],"corr":"EXACT","teto":2.5,"locais":["geoTargetConstants/1001541","geoTargetConstants/1001655"],"diario":30,"fim":dia(9)})
        ops=G["mut"][-1]["mutateOperations"]; camp=ops[1]["campaignOperation"]["create"]
        ok("14 Google: correspondência exata, teto por clique em micros e duas cidades",st==200 and camp["targetSpend"]=={"cpcBidCeilingMicros":"2500000"} and [o["campaignCriterionOperation"]["create"]["location"]["geoTargetConstant"] for o in ops if "campaignCriterionOperation" in o]==["geoTargetConstants/1001541","geoTargetConstants/1001655"] and [o["adGroupCriterionOperation"]["create"]["keyword"]["matchType"] for o in ops if "adGroupCriterionOperation" in o]==["EXACT"] and not any("campaignAssetOperation" in o for o in ops),(st,j))
        for nome,muda in [("teto absurdo",{"teto":9000}),("telefone torto",{"fone":"123"}),("seis cidades",{"locais":[f"geoTargetConstants/{1000+k}" for k in range(6)]}),("destaque comprido",{"destaques":["x"*26]})]:
            st,j=pede("/anuncios/google/cria",{**GB,"nome":"T","url":"https://imobiliaria.example/i","titulos":["Um título","Dois títulos","Três títulos"],"descricoes":["Uma descrição do imóvel","Outra descrição do imóvel"],"palavras":["x y"],"local":"geoTargetConstants/1001541","diario":30,"fim":dia(9),**muda}); ok("14 Google recusa "+nome,st==400,(st,j))
        # ---- Google: abrir e editar
        J(f"location.hash='anuncios/ver/google/{GCAMP}'"); W(f"CD.st==='ok'&&CD.k==='google'"); w(300); t=tela()
        ok("15 Google: a tela mostra a análise, as palavras, a negativa, o anúncio e as pesquisas",'Análise: Aprovado com limite' in t and 'Força do anúncio: boa' in t and 'HOUSING' in t and 'apartamento águas claras' in t and 'Correspondência frase' in t and 'aluguel' in t and J("CD.f.titulos.filter(Boolean).length")==3 and 'apartamento para alugar águas claras' in t and 'Brasília,Distrito Federal,Brasil' in J("document.querySelector('#cdres').innerText"),t[:900])
        ok("15 Google: pesquisa que já é negativa não oferece negativar de novo",J("[...document.querySelectorAll('.adtab tbody tr')].map(r=>r.innerText.includes('Já é negativa'))")==[False,False,True]); g.screenshot(path=_SAIDA+"ce6-google.png",full_page=True)
        n=len(G["mut"]); g.fill("[data-cd=nome]","AC-204 · Pesquisa · janeiro"); g.fill("[data-cd=diario]","45"); g.fill("[data-cd=fim]",dia(25)); g.click("[data-a=cdGrava][data-v=valor]"); W("!CD.gravando&&CD.d.diario===45"); ops=G["mut"][-1]["mutateOperations"]
        ok("16 Google: valor, nome e fim entram num pedido só, com a máscara de cada um",len(G["mut"])==n+1 and ops==[{"campaignBudgetOperation":{"update":{"resourceName":f"customers/{GC}/campaignBudgets/55","amountMicros":"45000000"},"updateMask":"amount_micros"}},{"campaignOperation":{"update":{"resourceName":f"customers/{GC}/campaigns/{GCAMP}","name":"AC-204 · Pesquisa · janeiro","endDateTime":dia(25)+" 23:59:59"},"updateMask":"name,end_date_time"}}],ops)
        G["status"]="ENABLED"; st,j=pede("/anuncios/google/edita",{**GB,"campanha":GCAMP,"diario":80}); ok("16 Google: ativa, aumentar o valor sem o ciente é recusado",st==409 and j.get("tipo")=="confirma" and G["orc"]==45000000,(st,j))
        st,j=pede("/anuncios/google/edita",{**GB,"campanha":GCAMP,"diario":80,"ciente":True}); ok("16 Google: com o ciente, grava",st==200 and G["orc"]==80000000 and j["feito"]==["valor por dia"],(st,j)); G["status"]="PAUSED"
        g.click("[data-a=cdDeNovo]"); W("CD.st==='ok'&&CD.d.diario===80"); w(200)
        n=len(G["mut"]); g.fill("[data-cd=mais]","apartamento 3 quartos águas claras\napartamento águas claras\ncobertura! águas claras"); g.select_option("[data-cd=corr]","EXACT"); g.click("[data-a=cdGrava][data-v=mais]"); W("!CD.gravando&&CD.d.palavras.length===4"); ops=G["mut"][-1]["mutateOperations"]
        ok("17 Google: palavras novas entram no grupo da campanha, sem repetir a que já existe e sem sinal proibido",[o["adGroupCriterionOperation"]["create"] for o in ops]==[{"adGroup":f"customers/{GC}/adGroups/{GRUPO}","status":"ENABLED","keyword":{"text":"apartamento 3 quartos águas claras","matchType":"EXACT"}},{"adGroup":f"customers/{GC}/adGroups/{GRUPO}","status":"ENABLED","keyword":{"text":"cobertura águas claras","matchType":"EXACT"}}] and J("CD.f.mais")=='',ops)
        g.click("[data-a=cdTira][data-v=palavra][data-id='555~802']"); W("!CD.gravando&&CD.d.palavras.length===3"); ok("17 Google: tirar uma palavra remove só ela",G["mut"][-1]["mutateOperations"]==[{"adGroupCriterionOperation":{"remove":f"customers/{GC}/adGroupCriteria/555~802"}}])
        st,j=pede("/anuncios/google/edita",{**GB,"campanha":GCAMP,"palavrasFora":[f"555~{k['id']}" for k in G["kw"]]}); ok("17 Google: a campanha não fica sem palavra-chave",st==400 and 'pelo menos uma' in j["erro"] and len(G["kw"])==3,(st,j))
        g.click("[data-a=cdNegativa][data-n='1']"); W("!CD.gravando&&CD.d.negativas.length===2"); ok("18 Google: negativar uma pesquisa cria a negativa na campanha",G["mut"][-1]["mutateOperations"]==[{"campaignCriterionOperation":{"create":{"campaign":f"customers/{GC}/campaigns/{GCAMP}","negative":True,"keyword":{"text":"apartamento para alugar águas claras","matchType":"PHRASE"}}}}] and J("[...document.querySelectorAll('.adtab tbody tr')].map(r=>r.innerText.includes('Já é negativa'))")==[False,True,True])
        g.click("[data-a=cdTira][data-v=negativa][data-id='701']"); W("!CD.gravando&&CD.d.negativas.length===1"); ok("18 Google: tirar uma negativa remove só ela",G["mut"][-1]["mutateOperations"]==[{"campaignCriterionOperation":{"remove":f"customers/{GC}/campaignCriteria/{GCAMP}~701"}}])
        g.fill("[data-cdt='3']","Vista livre e churrasqueira"); g.fill("[data-cd=url]","https://imobiliaria.example/imovel/AC-204-novo"); g.click("[data-a=cdGrava][data-v=anuncio]"); W("!CD.gravando&&CD.d.anuncios[0].titulos.length===4"); op=G["mut"][-1]["mutateOperations"][0]["adOperation"]
        ok("19 Google: o anúncio é atualizado no lugar, com a lista inteira de títulos e a máscara certa",op["update"]["resourceName"]==f"customers/{GC}/ads/4411" and [x["text"] for x in op["update"]["responsiveSearchAd"]["headlines"]]==G["ad"]["h"] and len(G["ad"]["h"])==4 and op["update"]["finalUrls"]==["https://imobiliaria.example/imovel/AC-204-novo"] and op["updateMask"]=="responsive_search_ad.headlines,responsive_search_ad.descriptions,final_urls",op)
        n=len(G["mut"]); g.fill("[data-cd=url]","https://wa.me/5561900000000"); g.click("[data-a=cdGrava][data-v=anuncio]"); W("!CD.gravando&&!!CD.erro"); ok("19 Google: link de WhatsApp como destino é recusado sem chegar ao Google",'WhatsApp não é aceito' in J("CD.erro") and len(G["mut"])==n,J("CD.erro"))
        G["falha"]="Keyword text has invalid characters"; g.fill("[data-cd=neg]","temporada"); g.click("[data-a=cdGrava][data-v=neg]"); W("!CD.gravando&&!!CD.erro"); ok("19 Google: recusa do Google aparece com o que ele disse, e nada muda na tela",'O Google recusou: Keyword text has invalid characters' in J("CD.erro") and J("CD.d.negativas.length")==1,J("CD.erro")); G["falha"]=""
        G["dividido"]=True; g.click("[data-a=cdDeNovo]"); W("CD.st==='ok'&&CD.d.dividido"); w(200); st,j=pede("/anuncios/google/edita",{**GB,"campanha":GCAMP,"diario":10})
        ok("20 Google: orçamento dividido com outras campanhas não é mudado por aqui",J("document.querySelector('[data-cd=diario]').disabled") and 'dividido com outras' in tela() and st==409 and G["orc"]==80000000,(st,j)); G["dividido"]=False
        st,j=pede("/anuncios/google/campanha",{**GB,"campanha":"12 OR 1=1"}); ok("20 Google: número de campanha estranho não vira consulta",st==400,(st,j))
        g.set_viewport_size({"width":390,"height":844}); g.click("[data-a=cdDeNovo]"); W("CD.st==='ok'"); w(400); ok("21 no celular a tela da campanha do Google não estoura a largura",J("document.documentElement.scrollWidth<=window.innerWidth+1"),J("document.documentElement.scrollWidth")); g.screenshot(path=_SAIDA+"ce6-celular.png",full_page=True)
        J(f"location.hash='anuncios/ver/meta/{alc}'"); W(f"CD.st==='ok'&&CD.id==='{alc}'"); w(300); ok("21 nem a da Meta",J("document.documentElement.scrollWidth<=window.innerWidth+1"),J("document.documentElement.scrollWidth"))
        J("location.hash='anuncios/nova'"); w(500); ok("21 nem a de nova campanha, com os campos novos",J("document.documentElement.scrollWidth<=window.innerWidth+1"),J("document.documentElement.scrollWidth"))
        J(f"S.eu=0;location.hash='anuncios/ver/meta/{alc}'"); w(500); ok("22 corretor não abre campanha",J("!location.hash.includes('ver')") and 'Valor por dia' not in tela(),J("location.hash"))
        ok("22 nenhuma chave foi parar no que o estúdio guarda",J("!JSON.stringify(S).includes('chave-de-mentira')&&!JSON.stringify(S).includes('token-da-pagina')")); ok("22 o estúdio nunca pediu para apagar campanha",not [x for x in M["p"] if x["m"]=="DELETE"])
        ok("sem erro de JavaScript",not er,er); b.close()
finally:
    sv.terminate(); fora.shutdown(); shutil.rmtree(CASA,ignore_errors=True); print("capturas em",_SAIDA); print(len(falhas),"falha(s)")
