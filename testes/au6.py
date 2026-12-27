# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/au6.py
# Automação de comentários ("comenta e recebe"): quem comenta a palavra-chave recebe a mensagem no direct e a resposta no comentário.
# Usa uma Meta de mentira nesta máquina: nada sai para o Instagram de verdade.
# Precisa de Python com Playwright e do Chrome instalado.
from entrada import ENTRADA, ABRE
import pathlib as _pl, tempfile as _tf, os, shutil, subprocess, time, json, threading, urllib.parse
from datetime import datetime, timezone, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
CASA=_tf.mkdtemp(prefix="mkt-casa-")+"/"; PORTA="5198"; U=f"http://127.0.0.1:{PORTA}"; META_PORTA=5199; META=f"http://127.0.0.1:{META_PORTA}"
CONTA="17841400000000001"; PAGINA="100200300400500"; POST1="18000000000000001"; POST2="18000000000000002"
iso=lambda seg=0: (datetime.now(timezone.utc)-timedelta(seconds=seg)).strftime("%Y-%m-%dT%H:%M:%S+0000")
M={"coms":{POST1:[],POST2:[]},"dms":[],"pubs":[],"falha":None,"prox":19000000000000001,"chamadas":[]}     # o estado da Meta de mentira
def comenta(post,autor,texto,seg=0,pai=None,autor_id=None):
    c={"id":str(M["prox"]),"text":texto,"username":autor,"from":{"id":autor_id or str(abs(hash(autor))%10**12+10**12),"username":autor},"timestamp":iso(seg)}; M["prox"]+=1
    if pai: next(x for x in M["coms"][post] if x["id"]==pai).setdefault("replies",{"data":[]})["data"].append({**c,"parent_id":pai})
    else: M["coms"][post].insert(0,c)
    return c["id"]
class Meta(BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def manda(self,cod,j):
        b=json.dumps(j).encode(); self.send_response(cod); self.send_header("content-type","application/json"); self.send_header("content-length",str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        u=urllib.parse.urlparse(self.path); p=u.path.replace("/v27.0",""); M["chamadas"].append("GET "+p)
        if p==f"/{CONTA}/media": return self.manda(200,{"data":[{"id":k,"media_type":"VIDEO","media_product_type":"REELS","permalink":"https://www.instagram.com/reel/abc"+k[-1]+"/","caption":"Apartamento no Sudoeste. Comente QUERO." if k==POST1 else "Casa no Lago Norte","timestamp":iso(86400),"comments_count":sum(1+len(c.get("replies",{}).get("data",[])) for c in M["coms"][k])} for k in (POST1,POST2)]})
        if p.endswith("/comments") and p.split("/")[1] in M["coms"]: return self.manda(200,{"data":M["coms"][p.split("/")[1]]})
        if p=="/me/accounts": return self.manda(200,{"data":[{"id":PAGINA,"access_token":"token-da-pagina-de-mentira-0000","instagram_business_account":{"id":CONTA}}]})
        self.manda(404,{"error":{"message":"não existe","code":100,"error_subcode":33}})
    def do_POST(self):
        p=urllib.parse.urlparse(self.path).path.replace("/v27.0",""); j=json.loads(self.rfile.read(int(self.headers.get("content-length") or 0)) or b"{}"); M["chamadas"].append("POST "+p)
        if p.endswith("/messages"):
            f=M["falha"]
            if f:
                if f.get("uma"): M["falha"]=None
                return self.manda(f["st"],{"error":{"message":"recusado","code":f["c"],"error_subcode":f.get("s",0)}})
            M["dms"].append({"por":p.split("/")[1],"auth":self.headers.get("authorization",""),**j}); return self.manda(200,{"recipient_id":"1","message_id":"mid."+str(len(M["dms"]))})
        if p.endswith("/replies"): M["pubs"].append({"em":p.split("/")[1],**j}); return self.manda(200,{"id":str(M["prox"]+5000+len(M["pubs"]))})
        self.manda(404,{"error":{"message":"não existe","code":100,"error_subcode":33}})
meta=ThreadingHTTPServer(("127.0.0.1",META_PORTA),Meta); threading.Thread(target=meta.serve_forever,daemon=True).start()
amb={"HOME":CASA,"PATH":os.path.dirname(shutil.which("node"))+":/usr/bin:/bin","PORTA":PORTA,"MKT_ENTRADA":ENTRADA,"MKT_DADOS":CASA+"estudio","IG_GRAFO":META,"IG_GRAFO_IG":META,"IG_ENVIO":META}
falhas=[]
def ok(n,c,x=""):
    print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
    if not c: falhas.append(n)
sv=subprocess.Popen(["node",_RAIZ+"servidor.mjs"],cwd=_RAIZ,env=amb,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
try:
    time.sleep(1.2)
    with sync_playwright() as p:
        b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
        g=b.new_page(viewport={"width":1440,"height":900}); g.on("pageerror",lambda x:er.append(str(x))); g.goto(U+ABRE); J=g.evaluate; w=lambda t=300:g.wait_for_timeout(t)
        W=lambda e,timeout=8000:g.wait_for_function("() => ("+e+")",timeout=timeout); tela=lambda:J("document.querySelector('#tela').innerText")
        W("typeof gPronto!=='undefined'&&gPronto"); w()
        def passo(): J("auPasso(true)"); w(150); W("!AU.rodando"); w(150)
        ex=lambda: J("S.auto.exec.map(x=>[x.autor,x.st,x.motivo,x.teste])")
        ok("1 o menu ganha Comentários, só para o marketing",J("!!document.querySelector('#menu a[href=\"#automacao\"]')") and J("(()=>{S.eu=0;menu();const r=!document.querySelector('#menu a[href=\"#automacao\"]');S.eu=-1;menu();return r})()"))
        J("location.hash='automacao'"); w(); t=tela(); ok("1 sem Instagram, a tela pede para conectar",'Nenhuma automação ainda' in t and 'Conectar o Instagram' in t,t[:300])
        J(f"(()=>{{LS.poe('ig.chave','chave-de-mentira-para-teste-0000000000');LS.poe('ig.tipo','unificado');LS.poe('ig.conta','{CONTA}');LS.poe('ig.usuario','imobiliaria.exemplo');render()}})()"); w()
        ok("1 com Instagram conectado, mostra como está",'Nenhuma automação ligada' in tela() and J("!!document.querySelector('[data-a=auAgora]')"))
        # criar pela tela
        g.click("a[href='#automacao/nova']"); w(); g.fill("[data-au=nome]","QUERO no Reel do Sudoeste"); g.fill("[data-aupal]","Quero"); g.keyboard.press("Enter"); w(); g.fill("[data-aupal]","agênte, eu quero"); w()
        ok("2 palavras entram por Enter e por vírgula",J("AU.ed.palavras.join('|')")=="Quero|agênte|eu quero",J("AU.ed.palavras"))
        g.fill("[data-aupal]","QUERO!"); g.keyboard.press("Enter"); w(); ok("2 palavra repetida (caixa e pontuação não contam) não entra duas vezes",J("AU.ed.palavras.length")==3)
        g.fill("[data-au=link]","https://imobiliaria.example/sudoeste"); w(200)
        ok("2 a prévia mostra o direct com o link e a origem",'utm_source=instagram' in J("document.querySelector('#aupv').innerText") and 'utm_medium=comenta_e_recebe' in J("auTextoDM(AU.ed,'1')") and 'Pronta para ligar' in J("document.querySelector('#aupv').innerText"),J("document.querySelector('#aupv').innerText"))
        g.fill("[data-aupub='0']","Se você quero, te mandei"); w(200); ok("3 resposta pública com a palavra-chave é barrada",'responderia a ela mesma' in J("document.querySelector('#aupv').innerText"))
        g.fill("[data-aupub='0']","Veja https://x.example"); w(200); ok("3 link na resposta pública é barrado",'O link vai só no direct' in J("document.querySelector('#aupv').innerText"))
        g.fill("[data-aupub='0']","Te mandei no direct!"); g.click("[data-a=auMaisVar]"); w(); g.fill("[data-aupub='1']","Prontinho, olha o seu direct."); w(200)
        g.click("[data-a=auSalva]"); w(500); ok("4 salvar cria a automação em rascunho",J("S.auto.lista.length===1&&S.auto.lista[0].st==='rascunho'&&location.hash==='#automacao/1'"),J("location.hash")); g.screenshot(path=_SAIDA+"au6-editor.png",full_page=True)
        # como a palavra casa
        c=lambda t,m="inteira": J(f"auCasa({json.dumps(t)},{{palavras:['agente','eu quero'],modo:'{m}'}})")
        ok("5 a palavra casa inteira, sem contar caixa, acento, pontuação e emoji",c("quero o AGENTE!")=="agente" and c("Agênte")=="agente" and c("🔥agente🔥")=="agente" and c("EU   QUERO, por favor")=="eu quero" and c("reagente")=="" and c("quero eu")=="")
        ok("5 no modo exato o comentário é só a palavra",c("agente","exato")=="agente" and c("quero o agente","exato")=="")
        # simulador
        g.click("[data-a=auAba][data-v=simular]"); w(); ok("6 simular: pessoa nova com a palavra receberia",'Sairia a mensagem' in tela())
        g.fill("[data-ausim=t]","que legal"); w(600); ok("6 simular: sem a palavra não gera resposta",'Não geraria resposta' in tela(),tela()[:200])
        g.fill("[data-ausim=t]","quero"); w(600); g.select_option("[data-ausim=quem]","recebeu"); w(); ok("6 simular: quem já recebeu fica como não enviada",'Ficaria como não enviada' in tela())
        g.select_option("[data-ausim=quem]","eu"); w(); ok("6 simular: a própria conta não gera resposta",'Não geraria resposta' in tela())
        g.select_option("[data-ausim=quem]","novo"); g.select_option("[data-ausim=quando]",str(int(6.5*864e5))); w(); ok("6 simular: depois de 6 dias não envia",'Ficaria como não enviada' in tela()); g.screenshot(path=_SAIDA+"au6-simular.png",full_page=True)
        ok("6 simular não envia nada",M["dms"]==[] and M["pubs"]==[])
        # ligar: comentário de antes não recebe
        antigo=comenta(POST1,"maria.antiga","quero",seg=3600)
        g.click("[data-a=auAba][data-v=construtor]"); w(); g.click("[data-a=auLiga]"); w(); ok("7 ligar pede confirmação",J("!!document.querySelector('#janela form[data-f=auLiga] [name=ciente][required]')") and 'advogado' in J("document.querySelector('#janela').innerText"))
        g.check("#janela [name=ciente]"); g.click("#janela button.p"); w(500); W("!AU.rodando"); w(400)
        ok("7 ligada, e quem comentou antes de ligar não recebe",J("S.auto.lista[0].st")=="ligada" and M["dms"]==[] and ex()==[],(ex(),M["dms"]))
        # comentários novos
        time.sleep(1.1); c1=comenta(POST1,"joao.silva","Eu QUERO!"); comenta(POST1,"ana.lima","que lindo"); comenta(POST1,"imobiliaria.exemplo","quero",autor_id=CONTA); comenta(POST2,"pedro.souza","agente"); passo()
        d=M["dms"]; ok("8 quem comentou a palavra recebe o direct, pela Página, com o comentário como destino",len(d)==2 and d[0]["por"]==PAGINA and d[0]["auth"]=="Bearer token-da-pagina-de-mentira-0000" and d[0]["recipient"]=={"comment_id":c1} and 'https://imobiliaria.example/sudoeste?utm_source=instagram' in d[0]["message"]["text"] and "utm_content="+POST1 in d[0]["message"]["text"],d)
        ok("8 a resposta pública sai no comentário, em rodízio",[x["message"] for x in M["pubs"]]==["Te mandei no direct!","Prontinho, olha o seu direct."] and M["pubs"][0]["em"]==c1,M["pubs"])
        ok("8 sem a palavra e a própria conta não geram nada",ex()==[["joao.silva","enviada","",False],["pedro.souza","enviada","",False]],ex())
        comenta(POST2,"joao.silva","quero de novo"); r=comenta(POST1,"carla.dias","olha isso"); comenta(POST1,"bruno.reis","quero sim",pai=r); passo()
        ok("9 uma vez por pessoa: quem já recebeu não recebe de novo",["joao.silva","nao_enviada","ja_recebeu",False] in ex() and len(M["dms"])==3,ex())
        ok("9 resposta a outro comentário também vale",["bruno.reis","enviada","",False] in ex())
        J("location.hash='automacao'"); w(); t=tela(); ok("9 a lista mostra o resumo e as últimas respostas",'Respondendo em @imobiliaria.exemplo' in t and '4 comentários com a palavra · 3 mensagens enviadas' in t and '@bruno.reis' in t and 'a pessoa já recebeu desta automação' in t,t[:900]); g.screenshot(path=_SAIDA+"au6-lista.png",full_page=True)
        # limite da Meta: fica na fila e sai depois
        M["falha"]={"st":400,"c":613}; comenta(POST1,"lia.costa","quero"); passo()
        ok("10 no limite da Meta a resposta fica na fila e os envios esperam",["lia.costa","fila","",False] in ex() and J("S.auto.espera>Date.now()") and 'A Meta pediu uma pausa' in tela(),ex())
        M["falha"]=None; J("S.auto.espera=0"); passo(); ok("10 passado o limite, a fila sai",["lia.costa","enviada","",False] in ex() and len(M["dms"])==4,ex())
        # prazo, permissão e incerteza
        M["falha"]={"st":400,"c":10,"s":2534022,"uma":True}; comenta(POST1,"rui.melo","quero"); passo(); ok("11 fora do prazo do Instagram vira não enviada",["rui.melo","nao_enviada","prazo",False] in ex(),ex())
        M["falha"]={"st":500,"c":2,"uma":True}; comenta(POST1,"bia.rocha","quero"); passo()
        ok("11 erro da Meta sem resposta clara vira conferir no Instagram, sem repetir sozinho",["bia.rocha","incerto","",False] in ex() and 'Confira no Instagram se saiu' in tela(),ex()); n=len(M["dms"]); passo(); ok("11 a incerta não é reenviada",len(M["dms"])==n)
        g.click("[data-a=auMarca][data-v=enviada]"); w(); ok("11 marcar como enviada resolve e conta para uma vez por pessoa",["bia.rocha","enviada","",False] in ex() and J("!!S.auto.recebeu['1|bia.rocha']"))
        # lista de quem nunca recebe
        g.fill("[data-auto=nunca]","@corretor.parceiro\nvizinho"); w(); comenta(POST1,"Corretor.Parceiro","quero"); passo(); ok("12 quem está na lista de quem nunca recebe não recebe",["Corretor.Parceiro","nao_enviada","nao_contatar",False] in ex(),ex())
        # pausar e religar
        g.click("[data-a=auPausa]"); w(); comenta(POST1,"tais.nunes","quero"); passo(); ok("13 pausada: o comentário espera",["tais.nunes","aguardando","",False] in ex() and J("S.auto.lista[0].st")=="pausada",ex())
        n=len(M["dms"]); g.click("[data-a=auLiga]"); w(); ok("13 religar não pergunta de novo pelos comentários antigos",J("!document.querySelector('#janela [name=retro]')")); g.check("#janela [name=ciente]"); g.click("#janela button.p"); w(500); W("!AU.rodando"); w(400)
        ok("13 religada: quem esperava recebe",["tais.nunes","enviada","",False] in ex() and len(M["dms"])==n+1,ex())
        # mudar o que envia pausa
        J("location.hash='automacao/1'"); w(); g.fill("[data-au=dm]","Oi! Segue o material: {{link}}"); g.click("[data-a=auSalva]"); w(); ok("14 mudar o que a automação envia pausa até conferir",J("S.auto.lista[0].st")=="pausada" and J("S.auto.lista[0].dm").startswith("Oi! Segue"))
        # teste com a conta de teste
        J("location.hash='automacao'"); w(); g.fill("[data-auto=teste]","@minha.conta.pessoal"); w(); J("location.hash='automacao/1'"); w(); g.click("[data-a=auTesta]"); w(400); W("!AU.rodando"); w(300)
        n=len(M["dms"]); comenta(POST1,"outra.pessoa","quero"); comenta(POST1,"minha.conta.pessoal","quero"); passo()
        ok("15 em teste, só a conta de teste recebe",J("S.auto.lista[0].st")=="teste" and len(M["dms"])==n+1 and ["minha.conta.pessoal","enviada","",True] in ex() and not any(x[0]=="outra.pessoa" for x in ex()),ex())
        ok("15 o teste não conta para uma vez por pessoa",J("!S.auto.recebeu['1|minha.conta.pessoal']") and M["dms"][-1]["message"]["text"].startswith("Oi! Segue o material: https://"))
        # desligar descarta; guardar entre aberturas; envio interrompido
        g.click("[data-a=auDesliga]"); w(); ok("16 desligar volta a rascunho",J("S.auto.lista[0].st")=="rascunho")
        J("S.auto.exec.push({id:999,a:1,cid:'19000000000000999',midia:'"+POST1+"',autor:'no.meio',texto:'quero',quando:Date.now(),criada:Date.now(),feito:Date.now(),st:'executando',motivo:'',teste:false,erro:'',pub:''})"); J("salva()"); w(900)
        g.reload(); W("typeof gPronto!=='undefined'&&gPronto"); w(600)
        ok("17 ao abrir de novo, as automações e as respostas continuam lá",J("S.auto.lista.length===1&&S.auto.exec.length>=9&&S.auto.nunca.includes('vizinho')"),J("[S.auto.lista.length,S.auto.exec.length]"))
        ok("17 envio interrompido vira conferir no Instagram",J("S.auto.exec.find(x=>x.id===999).st")=="incerto")
        ok("18 a chave do Instagram não vai para os dados guardados",J("!JSON.stringify(S).includes('chave-de-mentira')"))
        # pelo login só do Instagram o direct sai pela conta
        J("LS.poe('ig.tipo','instagram');location.hash='automacao/1'"); w(); g.click("[data-a=auLiga]"); w(); g.check("#janela [name=ciente]"); g.click("#janela button.p"); w(500); W("!AU.rodando"); time.sleep(1.1); comenta(POST1,"nina.paz","quero"); passo()
        ok("19 com a chave do login do Instagram, o direct sai pela própria conta",M["dms"][-1]["por"]==CONTA and M["dms"][-1]["auth"].startswith("Bearer chave-de-mentira"),M["dms"][-1])
        g.set_viewport_size({"width":390,"height":844}); J("location.hash='automacao/1'"); w(400); ok("20 no celular nada estoura a largura",J("document.documentElement.scrollWidth<=window.innerWidth+1"),J("document.documentElement.scrollWidth")); g.screenshot(path=_SAIDA+"au6-celular.png",full_page=True)
        ok("sem erro de JavaScript",not er,er); b.close()
finally:
    sv.terminate(); meta.shutdown(); shutil.rmtree(CASA,ignore_errors=True); print("capturas em",_SAIDA); print(len(falhas),"falha(s)")
