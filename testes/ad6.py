# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/ad6.py
# Painel de anúncios: os números do Meta Ads e do Google Ads, só leitura, na conta da própria imobiliária.
# Usa uma Meta e um Google de mentira nesta máquina, inclusive a página de entrada do Google: nada sai para as contas de verdade.
# Precisa de Python com Playwright e do Chrome instalado.
from entrada import ENTRADA, ABRE, espera
import pathlib as _pl, tempfile as _tf, os, shutil, subprocess, time, json, threading, urllib.parse, urllib.request, hashlib, base64, re
from datetime import date, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
CASA=_tf.mkdtemp(prefix="mkt-casa-")+"/"; PORTA="5188"; U=f"http://127.0.0.1:{PORTA}"; FORA_PORTA=5189; FORA=f"http://127.0.0.1:{FORA_PORTA}"
CHAVE="chave-de-mentira-do-meta-ads-000000000000"; GID="123456789012-abcdefghij0123456789.apps.googleusercontent.com"; GSEG="segredo-de-mentira-000000"; RENOVA="renova-de-mentira-0000000000000000"
M={"chamadas":[],"modo":"ok","token":[],"desafio":"","estado":""}       # o que os serviços de mentira viram
def dias(q):
    tr=json.loads(q["time_range"][0]); a=date.fromisoformat(tr["since"]); b=date.fromisoformat(tr["until"]); return [a+timedelta(days=i) for i in range((b-a).days+1)]
def gdias(consulta):
    a,b=re.search(r"BETWEEN '(\d{4}-\d\d-\d\d)' AND '(\d{4}-\d\d-\d\d)'",consulta).groups(); a=date.fromisoformat(a); b=date.fromisoformat(b); return [a+timedelta(days=i) for i in range((b-a).days+1)]
ACOES=lambda c,l:[{"action_type":"onsite_conversion.messaging_conversation_started_7d","value":str(c)},{"action_type":"lead","value":str(l)},{"action_type":"link_click","value":"99"}]
class Fora(BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def manda(self,cod,j,tipo="application/json"):
        b=j if isinstance(j,bytes) else json.dumps(j).encode(); self.send_response(cod); self.send_header("content-type",tipo); self.send_header("content-length",str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        u=urllib.parse.urlparse(self.path); q=urllib.parse.parse_qs(u.query); p=u.path; M["chamadas"].append({"m":"GET","p":p,"q":q,"auth":self.headers.get("authorization","")})
        if p=="/google/auth":      # a página de entrada do Google: aprova e volta para o computador da pessoa
            M["desafio"]=q["code_challenge"][0]; M["estado"]=q["state"][0]; self.send_response(302); self.send_header("location",q["redirect_uri"][0]+"?"+urllib.parse.urlencode({"code":"codigo-de-mentira","state":q["state"][0]})); self.end_headers(); return
        if p=="/v26/customers:listAccessibleCustomers": return self.manda(200,{"resourceNames":["customers/1112223333"]})
        if p.startswith("/v27.0/"):
            p=p[6:]
            if M["modo"]=="vencida": return self.manda(400,{"error":{"message":"expirou","code":190}})
            if p=="/me/adaccounts": return self.manda(200,{"data":[{"account_id":"900100200300","name":"Imobiliária Exemplo","currency":"BRL","timezone_name":"America/Sao_Paulo","account_status":1},{"account_id":"900100200399","name":"Conta antiga","currency":"BRL","timezone_name":"America/Sao_Paulo","account_status":2}]})
            if p=="/act_900100200300": return self.manda(200,{"name":"Imobiliária Exemplo","currency":"BRL","timezone_name":"America/Sao_Paulo"})
            if p=="/act_900100200300/campaigns": return self.manda(200,{"data":[{"id":"501","name":"Lançamento Sudoeste","objective":"OUTCOME_ENGAGEMENT","status":"ACTIVE","effective_status":"ACTIVE","daily_budget":"5000"},{"id":"502","name":"Casas Lago Norte","objective":"OUTCOME_LEADS","status":"PAUSED","effective_status":"PAUSED","daily_budget":"3000"}]})
            if p=="/act_900100200300/ads": return self.manda(200,{"data":[{"id":"701","effective_status":"ACTIVE","creative":{"thumbnail_url":"https://scontent.fbcdn.net/v/t45/capa-701.jpg"}},{"id":"702","effective_status":"ADSET_PAUSED","creative":{"thumbnail_url":"https://site-estranho.example/x.jpg"}}]})
            if p=="/act_900100200300/insights":
                n=len(dias(q)); lv=q["level"][0]
                if lv=="account": return self.manda(200,{"data":[{"date_start":d.isoformat(),"spend":"10.50","impressions":"1000","reach":"800","clicks":"60","inline_link_clicks":"40","actions":ACOES(2,1)} for d in dias(q)]})
                if lv=="campaign": return self.manda(200,{"data":[{"campaign_id":"501","campaign_name":"Lançamento Sudoeste","spend":str(8*n),"impressions":str(700*n),"clicks":str(45*n),"inline_link_clicks":str(30*n),"actions":ACOES(2*n,0)},{"campaign_id":"502","campaign_name":"Casas <b>Lago</b> Norte","spend":str(2.5*n),"impressions":str(300*n),"clicks":str(15*n),"inline_link_clicks":str(10*n),"actions":ACOES(0,n)}]})
                if lv=="ad": return self.manda(200,{"data":[{"ad_id":"701","ad_name":"Vídeo do apartamento","campaign_name":"Lançamento Sudoeste","spend":str(8*n),"impressions":str(700*n),"clicks":"1","inline_link_clicks":str(30*n),"actions":ACOES(2*n,0)},{"ad_id":"702","ad_name":"Carrossel da casa","campaign_name":"Casas Lago Norte","spend":str(2.5*n),"impressions":str(300*n),"inline_link_clicks":str(10*n),"actions":ACOES(0,n)}]})
        self.manda(404,{"error":{"message":"não existe","code":100}})
    def do_POST(self):
        p=urllib.parse.urlparse(self.path).path; corpo=self.rfile.read(int(self.headers.get("content-length") or 0)).decode()
        if p=="/google/token":
            f=urllib.parse.parse_qs(corpo); M["token"].append(f)
            if f["grant_type"][0]=="authorization_code": return self.manda(200,{"access_token":"acesso-um","refresh_token":RENOVA,"expires_in":3600})
            return self.manda(200,{"access_token":"acesso-dois","expires_in":3600}) if f.get("refresh_token",[""])[0]==RENOVA else self.manda(400,{"error":"invalid_grant"})
        m=re.fullmatch(r"/v26/customers/(\d+)/googleAds:searchStream",p)
        if m:
            c=json.loads(corpo)["query"]; M["chamadas"].append({"m":"POST","p":p,"c":c,"auth":self.headers.get("authorization",""),"login":self.headers.get("login-customer-id","")})
            if M["modo"]=="teste": return self.manda(403,[{"error":{"code":403,"message":"not approved","status":"PERMISSION_DENIED","details":[{"errors":[{"errorCode":{"authorizationError":"CLOUD_PROJECT_NOT_APPROVED_FOR_PRODUCTION"}}]}]}}])
            if "FROM customer LIMIT 1" in c: return self.manda(200,[{"results":[{"customer":{"id":"1112223333","descriptiveName":"Imobiliária Exemplo Google","currencyCode":"BRL","timeZone":"America/Sao_Paulo","manager":False}}]}])
            if "FROM customer WHERE" in c: return self.manda(200,[{"results":[{"segments":{"date":d.isoformat()},"metrics":{"costMicros":"20000000","impressions":"500","clicks":"25","conversions":1.5}} for d in gdias(c)]}])
            n=len(gdias(c))
            if "FROM campaign" in c: return self.manda(200,[{"results":[{"campaign":{"id":"11","name":"Pesquisa apartamentos","status":"ENABLED","advertisingChannelType":"SEARCH"},"metrics":{"costMicros":str(15000000*n),"impressions":str(400*n),"clicks":str(20*n),"conversions":1.5*n}},{"campaign":{"id":"12","name":"Marca","status":"PAUSED","advertisingChannelType":"SEARCH"},"metrics":{"costMicros":str(5000000*n),"impressions":str(100*n),"clicks":str(5*n),"conversions":0}}]}])
            if "FROM ad_group_ad" in c: return self.manda(200,[{"results":[{"adGroupAd":{"status":"ENABLED","ad":{"id":"21","type":"RESPONSIVE_SEARCH_AD","responsiveSearchAd":{"headlines":[{"text":"Apartamento no Sudoeste"},{"text":"Agende sua visita"},{"text":"Terceiro"}]}}},"campaign":{"name":"Pesquisa apartamentos"},"adGroup":{"name":"Sudoeste"},"metrics":{"costMicros":str(15000000*n),"impressions":str(400*n),"clicks":str(20*n),"conversions":1.5*n}}]}])
        self.manda(404,{"error":{"message":"não existe"}})
fora=ThreadingHTTPServer(("127.0.0.1",FORA_PORTA),Fora); threading.Thread(target=fora.serve_forever,daemon=True).start()
amb={"HOME":CASA,"PATH":os.path.dirname(shutil.which("node"))+":/usr/bin:/bin","PORTA":PORTA,"MKT_ENTRADA":ENTRADA,"MKT_DADOS":CASA+"estudio","IG_GRAFO":FORA,"GG_AUTH":FORA+"/google/auth","GG_TOKEN":FORA+"/google/token","GG_ADS":FORA}
falhas=[]
def ok(n,c,x=""):
    print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
    if not c: falhas.append(n)
def pede(cam,corpo,origem=U): return urllib.request.urlopen(urllib.request.Request(U+cam,data=json.dumps(corpo).encode(),headers={"content-type":"application/json","origin":origem}))
def recusa(n,cam,corpo,cod,origem=U):
    try: pede(cam,corpo,origem); ok(n,False)
    except Exception as x: ok(n,str(cod) in str(x),str(x))
insights=lambda: [c for c in M["chamadas"] if c["p"].endswith("/insights")]
sv=subprocess.Popen(["node",_RAIZ+"servidor.mjs"],cwd=_RAIZ,env=amb,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
try:
    espera(PORTA)
    recusa("0 pedido de outro site é recusado","/anuncios/meta/contas",{"chave":CHAVE},403,"http://evil.example"); recusa("0 rota que não existe","/anuncios/meta/apaga",{"chave":CHAVE},404)
    recusa("0 período maior que três meses é recusado","/anuncios/meta/numeros",{"chave":CHAVE,"conta":"900100200300","de":"2026-01-01","ate":"2026-12-01"},400); recusa("0 conta com letra é recusada","/anuncios/meta/numeros",{"chave":CHAVE,"conta":"act_1/../me","de":"2026-12-01","ate":"2026-12-02"},400)
    recusa("0 Google: ID de cliente fora do formato é recusado","/anuncios/google/entrar",{"id":"evil.example","segredo":GSEG},400)
    t=urllib.request.urlopen(U+"/anuncios/google/volta?code=x&state=inventado").read().decode(); ok("0 volta do Google com estado desconhecido não vale",'não vale mais' in t and M["token"]==[],t[:200])
    with sync_playwright() as p:
        b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
        g=b.new_page(viewport={"width":1440,"height":900}); cx=g.context; g.on("pageerror",lambda x:er.append(str(x))); g.goto(U+ABRE); J=g.evaluate; w=lambda t=300:g.wait_for_timeout(t)
        tela=lambda:J("document.querySelector('#tela').innerText")
        def W(e,timeout=8000):       # espera por consulta: a página proíbe código montado em texto
            fim=time.time()+timeout/1000
            while time.time()<fim:
                if J(e): return
                g.wait_for_timeout(100)
            raise Exception("não aconteceu: "+e)
        W("typeof gPronto!=='undefined'&&gPronto"); w(); J("window.AD_ESPERA_TESTE=300")
        ok("1 o menu ganha Anúncios, só para o marketing",J("!!document.querySelector('#menu a[href=\"#anuncios\"]')") and J("(()=>{S.eu=0;menu();const r=!document.querySelector('#menu a[href=\"#anuncios\"]');S.eu=-1;menu();return r})()"))
        J("location.hash='anuncios'"); w(); t=tela(); ok("1 sem conexão, a tela oferece conectar",'Conectar o Meta Ads' in t and 'nasce pausada' in t and M["chamadas"]==[],t[:300])
        # Meta
        g.click("[data-a=adMeta]"); w(); g.fill("#janela [name=chave]",CHAVE); g.click("#janela button.p"); W("!!document.querySelector('#janela [data-a=adConta]')"); t=J("document.querySelector('#janela').innerText")
        ok("2 Meta: a chave lista as contas de anúncio",'Imobiliária Exemplo' in t and '900100200300' in t and 'desativada' in t,t)
        g.click("#janela [data-a=adConta][data-v='0']"); W("S.ads.meta.dados&&!AD.rodando"); w(300); t=tela()
        n=30; ok("3 Meta: os totais somam os dias do período",'R$\xa0315,00' in t and '30.000' in t and '1.200' in t and 'CTR de 4,00%' in t and 'R$\xa00,26' in t and 'Conversas iniciadas\n60' in t.replace('\n\n','\n') and 'Cadastros\n30' in t.replace('\n\n','\n') and 'R$\xa03,50' in t,t[:900])
        ok("3 Meta: um gráfico com uma coluna por dia, com base reta e valor acessível",J("document.querySelectorAll('.adgraf').length")==2 and J("document.querySelectorAll('.adgraf')[0].querySelectorAll('.adbar').length")==30 and J("document.querySelector('.adhit').getAttribute('aria-label')").endswith('R$\xa010,50') and J("document.querySelectorAll('.adtabv tbody tr').length")==60)
        ok("3 Meta: campanhas com situação e custo por resultado",'Lançamento Sudoeste' in t and 'Ativa' in t and 'Pausada' in t and 'R$\xa0240,00' in t and 'R$\xa04,00' in t and 'R$\xa02,50' in t,t[900:1900])
        ok("3 Meta: nome vindo de fora não vira código na tela",J("!document.querySelector('.adtab b')") and 'Casas <b>Lago</b> Norte' in t)
        ok("3 Meta: anúncio com miniatura só de servidor da Meta",J("document.querySelectorAll('.adan img').length")==1 and J("document.querySelector('.adan img').src").startswith("https://scontent.fbcdn.net/") and 'Vídeo do apartamento' in t)
        i=insights(); ok("4 a chave vai para a Meta no cabeçalho, com o período e a atribuição da conta",len(i)==3 and all(c["auth"]=="Bearer "+CHAVE and "access_token" not in c["q"] and c["q"]["use_unified_attribution_setting"]==["true"] for c in i) and J("!JSON.stringify(S).includes('chave-de-mentira')") and J("!localStorage.getItem('mkt.ads.meta.chave')&&temChave('ads.meta.chave')&&LS.pega('ads.meta.chave')===''"),i[:1])
        g.screenshot(path=_SAIDA+"ad6-meta.png",full_page=True)
        g.hover(".adgraf .adhit:nth-of-type(5)"); w(200); ok("5 passar o mouse numa coluna mostra o valor e o dia",J("(()=>{const t=document.querySelector('.adtip');return !t.hidden&&t.innerText})()").startswith('R$\xa010,50'),J("document.querySelector('.adtip').outerHTML"))
        J("render()"); w(400); ok("6 voltar à tela não consulta de novo antes de dez minutos",len(insights())==3)
        g.select_option("[data-adper]","7"); W("S.ads.meta.dados.dias.length===7&&!AD.rodando"); w(200); ok("6 trocar o período busca de novo e refaz os totais",len(insights())==6 and 'R$\xa073,50' in tela() and J("document.querySelectorAll('.adgraf')[0].querySelectorAll('.adbar').length")==7,tela()[:400])
        M["modo"]="vencida"; g.click("[data-a=adAgora]"); W("S.ads.meta.erro&&!AD.rodando"); w(200); t=tela(); ok("7 chave vencida avisa, oferece conectar de novo e mantém os últimos números",'A chave do Meta Ads venceu' in t and J("!!document.querySelector('[data-a=adMeta]')") and 'R$\xa073,50' in t,t[:500]); M["modo"]="ok"
        # Google
        g.click("[data-a=adAba][data-v=google]"); w(); ok("8 o Google fica em aba separada, sem misturar com a Meta",'Conectar o Google Ads' in tela() and 'R$' not in tela())
        g.click("[data-a=adGoogle]"); w(); t=J("document.querySelector('#janela').innerText"); ok("8 o passo a passo do Google fala do nível Explorer e da entrada no navegador",'Explorer' in t and 'App para computador' in t and 'passkey' in t)
        g.fill("#janela [name=id]",GID); g.fill("#janela [name=segredo]",GSEG)
        with cx.expect_page() as nova: g.click("#janela button.p")
        aba=nova.value; aba.wait_for_load_state(); ta=aba.inner_text("body"); ok("9 a entrada acontece no navegador e volta sozinha para este computador",'Pronto' in ta and aba.url.startswith(U+"/anuncios/google/volta"),(aba.url,ta[:200])); aba.close()
        W("S.ads.google.dados&&!AD.rodando",timeout=15000); w(300); t=tela()
        f=M["token"][0]; ok("9 a troca do código leva a prova que só este computador tem",f["grant_type"]==["authorization_code"] and base64.urlsafe_b64encode(hashlib.sha256(f["code_verifier"][0].encode()).digest()).decode().rstrip("=")==M["desafio"] and f["redirect_uri"]==[U+"/anuncios/google/volta"],f)
        ok("10 Google: totais, conversões e custo por conversão",'Imobiliária Exemplo Google' in t and 'R$\xa0140,00' in t and '3.500' in t and '175' in t and 'Conversões\n10,5' in t.replace('\n\n','\n') and 'R$\xa013,33' in t and 'Pesquisa apartamentos' in t and 'Apartamento no Sudoeste · Agende sua visita' in t,t[:1000])
        gs=[c for c in M["chamadas"] if c["m"]=="POST"]; ok("10 Google: a consulta leva o acesso renovado e o período da conta",all(c["auth"]=="Bearer acesso-dois" for c in gs) and any("segments.date BETWEEN '" in c["c"] for c in gs) and J("!localStorage.getItem('mkt.ads.g.renova')&&temChave('ads.g.renova')&&temChave('ads.g.segredo')") and J("!JSON.stringify(S).includes('renova-de-mentira')&&!JSON.stringify(S).includes('segredo-de-mentira')"),gs[-1])
        g.screenshot(path=_SAIDA+"ad6-google.png",full_page=True)
        M["modo"]="teste"; g.click("[data-a=adAgora]"); W("S.ads.google.erro&&!AD.rodando"); w(200); ok("11 projeto no nível de teste: explica que falta pedir o Explorer",'peça o acesso Explorer' in tela(),tela()[:400]); M["modo"]="ok"
        w(1000); g.reload(); W("typeof gPronto!=='undefined'&&gPronto"); w(600); ok("12 ao abrir de novo, as conexões e os últimos números continuam lá",J("adLigado('meta')&&adLigado('google')&&S.ads.meta.dados.dias.length===7&&S.ads.aba==='google'"))
        J("location.hash='anuncios'"); w(400); g.click("[data-a=adSai][data-v=google]"); w(); ok("13 desconectar apaga a autorização deste aparelho",J("!temChave('ads.g.renova')&&!temChave('ads.g.segredo')&&!S.ads.google.dados") and 'Conectar o Google Ads' in tela())
        g.set_viewport_size({"width":390,"height":844}); g.click("[data-a=adAba][data-v=meta]"); w(500); ok("14 no celular a página não estoura a largura",J("document.documentElement.scrollWidth<=window.innerWidth+1"),J("document.documentElement.scrollWidth")); g.screenshot(path=_SAIDA+"ad6-celular.png",full_page=True)
        ok("sem erro de JavaScript",not er,er); b.close()
finally:
    sv.terminate(); fora.shutdown(); shutil.rmtree(CASA,ignore_errors=True); print("capturas em",_SAIDA); print(len(falhas),"falha(s)")
