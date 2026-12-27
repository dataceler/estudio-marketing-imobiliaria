# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/at6.py
# Atualização automática do aplicativo e página de download: o aplicativo só aceita versão assinada com a chave certa, confere o
# instalador baixado e, no Mac, troca a versão de verdade. A página oferece o instalador do sistema de quem abre.
# Usa um endereço de atualizações de mentira nesta máquina e uma chave criada na hora: nada sai para a internet e nada mexe no
# estúdio instalado de verdade. Precisa de Python com Playwright, do Chrome e de "npm run instaladores" já rodado na versão atual.
# A parte final abre o aplicativo empacotado: a janela aparece na tela por alguns segundos.
from entrada import ENTRADA, ABRE
import pathlib as _pl, tempfile as _tf, json, os, shutil, subprocess, sys, threading, time, hashlib, base64, functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
CASA=_tf.mkdtemp(prefix="mkt-casa-")+"/"; FEED_PORTA=5181; FEED=f"http://127.0.0.1:{FEED_PORTA}/"; PORTA="5183"; NODE=shutil.which("node")
VERSAO=json.load(open(_RAIZ+"package.json"))["version"]; DMG=f"Estudio-de-Marketing-{VERSAO}-mac.dmg"; EXE=f"Estudio-de-Marketing-{VERSAO}-windows.exe"
falhas=[]
def ok(n,c,x=""):
    print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
    if not c: falhas.append(n)
def node(codigo,*args,env=None): return subprocess.run([NODE,"-e",codigo,*args],capture_output=True,text=True,env=env).stdout.strip()
# duas chaves: a "nossa" e a de um estranho
PAR="const c=require('crypto'),{privateKey:k}=c.generateKeyPairSync('ed25519');console.log(JSON.stringify({priv:k.export({format:'der',type:'pkcs8'}).toString('base64'),pub:c.createPublicKey(k).export({format:'der',type:'spki'}).subarray(12).toString('base64')}))"
NOSSA=json.loads(node(PAR)); ESTRANHA=json.loads(node(PAR))
ASSINA="const c=require('crypto'),[priv,dados]=process.argv.slice(1);console.log(c.sign(null,Buffer.from(dados,'utf8'),c.createPrivateKey({key:Buffer.from(priv,'base64'),format:'der',type:'pkcs8'})).toString('base64'))"
def manifesto(dados,chave=None,estraga=False):
    d=json.dumps(dados,ensure_ascii=False); a=node(ASSINA,(chave or NOSSA)["priv"],d)
    return json.dumps({"dados":d.replace("9.9.9","9.9.8") if estraga else d,"assinatura":a})
sha=lambda b: base64.b64encode(hashlib.sha512(b).digest()).decode()

# ---- o endereço de atualizações de mentira: serve uma pasta e conta os pedidos
pedidos=[]; PASTA={"dir":CASA+"feed0"}; os.makedirs(PASTA["dir"])
class Feed(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def translate_path(self,p): return os.path.join(PASTA["dir"],p.split("?")[0].lstrip("/"))
    def do_GET(self): pedidos.append(self.path); return super().do_GET()
fs=ThreadingHTTPServer(("127.0.0.1",FEED_PORTA),Feed); fs.handle_error=lambda *a: None   # cliente que desiste no meio do download é esperado aqui
threading.Thread(target=fs.serve_forever,daemon=True).start()
def feed(nome,arquivos):
    d=CASA+nome+"/"; os.makedirs(d,exist_ok=True)
    for n,c in arquivos.items(): open(d+n,"wb").write(c if isinstance(c,bytes) else c.encode())
    PASTA["dir"]=d; pedidos.clear(); return d
PACOTE=os.urandom(180000); DESC={"nome":"Estudio-de-Marketing-9.9.9-mac.dmg","url":"Estudio-de-Marketing-9.9.9-mac.dmg","tamanho":len(PACOTE),"sha512":sha(PACOTE)}
novo=lambda **k: {"versao":"9.9.9","data":"2026-12-26","notas":["Nota de teste"],"arquivos":{"mac":{**DESC,**k},"windows":{**DESC,"nome":"x.exe","url":"x.exe"}}}

# ---- o aplicativo em modo de desenvolvimento (não empacotado): só a conferência, sem trocar nada
ELECTRON=_RAIZ+"node_modules/.bin/electron"; vez=[0]
def roda(espera_por,seg=40,pref=None,antes=None,**env):
    vez[0]+=1; casa=CASA+f"dev{vez[0]}/"; perfil=casa+"perfil/"; os.makedirs(perfil)
    if pref is not None: open(perfil+"atualiza.json","w").write(json.dumps(pref))
    amb={"HOME":casa,"USER":os.environ.get("USER","x"),"PATH":os.path.dirname(NODE)+":/usr/bin:/bin:/usr/sbin:/sbin","TMPDIR":os.environ.get("TMPDIR","/tmp"),"PORTA":PORTA,"MKT_ENTRADA":ENTRADA,"MKT_DADOS":casa+"estudio","MKT_TESTE":"1","MKT_ATUALIZA_URL":FEED,"MKT_ATUALIZA_CHAVE":NOSSA["pub"],**env}
    saida=casa+"saida.txt"; p=subprocess.Popen([ELECTRON,_RAIZ,"--user-data-dir="+perfil],env=amb,stdout=open(saida,"w"),stderr=subprocess.STDOUT); t=time.time(); L=[]
    while time.time()-t<seg:
        L=[l[9:].strip() for l in open(saida,errors="replace").read().splitlines() if l.startswith("ATUALIZA ")]
        if any(l.startswith(e) for l in L for e in espera_por): break
        if p.poll() is not None: break
        time.sleep(0.25)
    time.sleep(0.6); L=[l[9:].strip() for l in open(saida,errors="replace").read().splitlines() if l.startswith("ATUALIZA ")]
    if antes: antes(perfil)
    p.terminate()
    try: p.wait(8)
    except Exception: p.kill()
    if antes: L=[l[9:].strip() for l in open(saida,errors="replace").read().splitlines() if l.startswith("ATUALIZA ")]
    return L,perfil
if sys.platform=="darwin":
    feed("f1",{"versao.json":manifesto({**novo(),"versao":VERSAO})})
    L,_=roda(["atual","erro"]); ok("1 mesma versão no endereço: o aplicativo diz que já está na mais recente",L==[f"atual {VERSAO}"],L)
    feed("f2",{"versao.json":manifesto({**novo(),"versao":"0.0.1"})})
    L,_=roda(["atual","erro"]); ok("1 versão mais antiga no endereço é ignorada",L==[f"atual {VERSAO}"] and not [p for p in pedidos if p.endswith(".dmg")],L)
    feed("f3",{"versao.json":manifesto(novo()),DESC["nome"]:PACOTE})
    L,perfil=roda(["resposta","erro"]); baixado=perfil+"atualizacao/"+DESC["nome"]
    ok("2 versão nova assinada: baixa, confere e avisa que está pronta",L[:3]==["baixando 9.9.9","pronta 9.9.9","resposta 2"],L)
    ok("2 o instalador baixado é exatamente o anunciado e nada foi trocado",os.path.exists(baixado) and open(baixado,"rb").read()==PACOTE and not os.path.exists(baixado+".parcial") and "aplicando" not in L)
    L,_=roda(["manual","aplicando","erro"],MKT_ATUALIZA_RESP="agora"); ok("2 fora do aplicativo instalado, a troca sozinha é recusada",L[-2:]==["resposta 0","manual"],L)
    troca=lambda pf: open(pf+"atualizacao/"+DESC["nome"],"r+b").write(b"OUTRO PROGRAMA")
    L,perfil=roda(["resposta","erro"],antes=troca,MKT_ATUALIZA_RESP="fechar"); ok("2 instalador trocado depois de baixado, enquanto esperava: não é usado e é apagado",L[-1].startswith("erro o instalador guardado mudou") and "aplicando ao fechar" not in L and not os.path.exists(perfil+"atualizacao/"+DESC["nome"]),L)
    feed("f4",{"versao.json":manifesto(novo(),chave=ESTRANHA),DESC["nome"]:PACOTE})
    L,perfil=roda(["erro","pronta"]); ok("3 arquivo de versão assinado por outra chave é recusado, sem baixar nada",L==["erro a assinatura do arquivo de versão não confere"] and not [p for p in pedidos if p.endswith(".dmg")] and not os.path.exists(perfil+"atualizacao/"+DESC["nome"]),(L,pedidos))
    feed("f5",{"versao.json":manifesto(novo(),estraga=True),DESC["nome"]:PACOTE})
    L,_=roda(["erro","pronta"]); ok("3 arquivo de versão alterado depois de assinado é recusado",L==["erro a assinatura do arquivo de versão não confere"],L)
    feed("f6",{"versao.json":json.dumps({"dados":json.dumps(novo())}),DESC["nome"]:PACOTE})
    L,_=roda(["erro","pronta"]); ok("3 arquivo de versão sem assinatura é recusado",L==["erro arquivo de versão sem assinatura"],L)
    feed("f7",{"versao.json":manifesto(novo()),DESC["nome"]:os.urandom(len(PACOTE))})
    L,perfil=roda(["erro","pronta"]); ok("4 instalador trocado no caminho: não confere e é apagado",L==["baixando 9.9.9","erro o instalador baixado não confere com o anunciado"] and not os.listdir(perfil+"atualizacao"),(L,os.listdir(perfil+"atualizacao") if os.path.isdir(perfil+"atualizacao") else None))
    feed("f8",{"versao.json":manifesto(novo()),DESC["nome"]:PACOTE+b"sobra"*5000})
    L,perfil=roda(["erro","pronta"]); ok("4 instalador maior que o anunciado é interrompido e apagado",L[0]=="baixando 9.9.9" and L[-1].startswith("erro") and not os.listdir(perfil+"atualizacao"),L)
    feed("f9",{"versao.json":manifesto(novo(url="http://exemplo.invalid/x.dmg")),DESC["nome"]:PACOTE})
    L,_=roda(["erro","pronta"]); ok("5 instalador em endereço sem https é recusado",L==["erro instalador descrito de forma inválida"],L)
    feed("f10",{"versao.json":manifesto(novo(nome="../../fora.dmg")),DESC["nome"]:PACOTE})
    L,_=roda(["erro","pronta"]); ok("5 nome de arquivo que tenta sair da pasta é recusado",L==["erro instalador descrito de forma inválida"],L)
    feed("f11",{"versao.json":manifesto(novo(nome="instalador.exe",url=DESC["nome"])),DESC["nome"]:PACOTE})
    L,_=roda(["erro","pronta"]); ok("5 instalador de outro sistema é recusado",L==["erro instalador descrito de forma inválida"],L)
    feed("f12",{"versao.json":manifesto(novo()),DESC["nome"]:PACOTE})
    L,_=roda(["baixando","erro"],seg=6,pref={"auto":False}); ok("6 com \"Atualizar sozinho\" desligado, o aplicativo não consulta nada",L==[] and pedidos==[],(L,pedidos))
    L,_=roda(["desligada"],seg=8,MKT_ATUALIZA_CHAVE="chave-invalida"); ok("6 sem chave pública válida, a atualização fica desligada",L==["desligada"] and pedidos==[],(L,pedidos))
    feed("f13",{}); L,_=roda(["erro","atual"]); ok("6 endereço fora do ar vira erro calmo, sem derrubar o aplicativo",len(L)==1 and L[0].startswith("erro"),L)

# ---- o roteiro de publicação: assina a versão e monta a pasta com a página
tem=os.path.exists(_RAIZ+"dist/"+DMG) and os.path.exists(_RAIZ+"dist/"+EXE)
if not tem: print("pulei a publicação, a página e a troca de verdade: faltam os instaladores da versão",VERSAO,"em dist/ (npm run instaladores)")
else:
    pj=json.load(open(_RAIZ+"package.json")); pj["estudio"]={"atualizacoes":FEED,"pagina":"","chave":NOSSA["pub"]}; PJ=CASA+"package.json"; open(PJ,"w").write(json.dumps(pj))
    PUB=CASA+"publicar/"; amb={**os.environ,"ESTUDIO_PJ":PJ,"ESTUDIO_CHAVE_PRIVADA":NOSSA["priv"]}
    r=subprocess.run([NODE,_RAIZ+"app/publicar.mjs","pagina","--saida",PUB],capture_output=True,text=True,env=amb)
    m=json.load(open(PUB+"versao.json")) if os.path.exists(PUB+"versao.json") else {}; d=json.loads(m.get("dados","{}"))
    VERIFICA="const c=require('crypto'),[pub,dados,a]=process.argv.slice(1);console.log(c.verify(null,Buffer.from(dados,'utf8'),c.createPublicKey({key:Buffer.concat([Buffer.from('302a300506032b6570032100','hex'),Buffer.from(pub,'base64')]),format:'der',type:'spki'}),Buffer.from(a,'base64')))"
    ok("7 publicar gera o arquivo de versão assinado com a chave do projeto",r.returncode==0 and node(VERIFICA,NOSSA["pub"],m.get("dados",""),m.get("assinatura",""))=="true" and d.get("versao")==VERSAO,r.stderr[-300:])
    ok("7 o arquivo de versão traz tamanho e sha512 dos dois instaladores",all(d["arquivos"][s]["tamanho"]==os.path.getsize(_RAIZ+"dist/"+n) and len(d["arquivos"][s]["sha512"])==88 for s,n in (("mac",DMG),("windows",EXE))) and os.path.getsize(PUB+DMG)==os.path.getsize(_RAIZ+"dist/"+DMG),d.get("arquivos"))
    r2=subprocess.run([NODE,_RAIZ+"app/publicar.mjs","pagina","--saida",CASA+"p2"],capture_output=True,text=True,env={**amb,"ESTUDIO_CHAVE_PRIVADA":ESTRANHA["priv"]})
    ok("7 com a chave privada errada, publicar se recusa e não gera nada",r2.returncode!=0 and "não é o par" in r2.stderr and not os.path.exists(CASA+"p2/versao.json"),r2.stderr[-200:])
    pj2={**pj,"estudio":{**pj["estudio"],"atualizacoes":""}}; open(CASA+"pj2.json","w").write(json.dumps(pj2))
    r3=subprocess.run([NODE,_RAIZ+"app/publicar.mjs","pagina","--saida",CASA+"p3"],capture_output=True,text=True,env={**amb,"ESTUDIO_PJ":CASA+"pj2.json"})
    ok("7 sem o endereço público definido, publicar se recusa",r3.returncode!=0 and "estudio.atualizacoes" in r3.stderr,r3.stderr[-200:])
    ok("7 a chave privada não aparece em nenhum arquivo gerado",all(NOSSA["priv"] not in open(PUB+f,errors="replace").read() for f in ("versao.json","index.html")))

    # ---- a página de download, aberta como Mac, Windows e celular
    PASTA["dir"]=PUB; pedidos.clear()
    UA={"mac":"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36","windows":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36","iphone":"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"}
    PLAT={"mac":"MacIntel","windows":"Win32","iphone":"iPhone"}
    with sync_playwright() as p:
        b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
        def abre(sis,caminho="",w=1280,h=900):
            cx=b.new_context(viewport={"width":w,"height":h},user_agent=UA[sis],accept_downloads=True); cx.add_init_script(f"Object.defineProperty(navigator,'platform',{{get:()=>'{PLAT[sis]}'}});Object.defineProperty(navigator,'userAgentData',{{get:()=>undefined}});"+("Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5});" if sis=="iphone" else ""))
            g=cx.new_page(); g.on("pageerror",lambda e:er.append(str(e))); return g
        g=abre("mac"); g.goto(FEED+"index.html"); g.wait_for_timeout(500); J=g.evaluate
        ok("8 no Mac o botão principal baixa o instalador do Mac",J("document.querySelector('#principalTxt').textContent")=="Baixar para Mac" and J("document.querySelector('#principal').href")==FEED+DMG and VERSAO in J("document.querySelector('#linha').textContent"),J("document.querySelector('#baixar').innerText"))
        ok("8 e oferece o do Windows como segunda opção",J("document.querySelector('#outro a').href")==FEED+EXE and 'Usa Windows?' in J("document.querySelector('#outro').textContent"))
        g.screenshot(path=CASA+"at6-pagina.png",full_page=True)
        with g.expect_download(timeout=15000) as dl: g.click("#principal")
        ok("8 um clique no botão começa o download do arquivo certo",dl.value.suggested_filename==DMG,dl.value.suggested_filename); dl.value.cancel()
        g=abre("windows"); g.goto(FEED+"index.html"); g.wait_for_timeout(500); J=g.evaluate
        ok("9 no Windows o botão principal baixa o instalador do Windows e a instrução do Windows vem primeiro",J("document.querySelector('#principalTxt').textContent")=="Baixar para Windows" and J("document.querySelector('#principal').href")==FEED+EXE and J("document.querySelector('#instalar').firstElementChild.id")=="cxWin")
        g=abre("windows")
        with g.expect_download(timeout=15000) as dl:
            try: g.goto(FEED+"index.html?baixar")
            except Exception: pass
        ok("9 o link com ?baixar começa o download sozinho",dl.value.suggested_filename==EXE,dl.value.suggested_filename); dl.value.cancel()
        g=abre("iphone",w=390,h=844); g.goto(FEED+"index.html?baixar"); g.wait_for_timeout(600); J=g.evaluate
        ok("10 no celular a página explica que é para computador e não baixa nada",J("!document.querySelector('#celular').hidden&&document.querySelector('#principal').hidden") and not [x for x in pedidos if x.endswith(".dmg") or x.endswith(".exe")][2:],pedidos)
        ok("10 no celular nada estoura a largura",J("document.documentElement.scrollWidth<=window.innerWidth+1"),J("document.documentElement.scrollWidth")); g.screenshot(path=CASA+"at6-celular.png",full_page=True)
        ok("10 a página não carrega nada de fora",J("[...document.querySelectorAll('script[src],link[href],img[src],iframe')].length")==0)
        ok("sem erro de JavaScript na página",not er,er); b.close()

    # ---- a troca de verdade no Mac: uma cópia do aplicativo, fingindo ser a 0.9.0, se atualiza para a versão do instalador
    if sys.platform=="darwin":
        origem=_RAIZ+"dist/mac-universal/Estudio de Marketing.app"; APS=CASA+"Aplicativos/"; os.makedirs(APS); COPIA=APS+"Estudio de Marketing.app"
        subprocess.run(["ditto",origem,COPIA],check=True); BIN=COPIA+"/Contents/MacOS/Estudio de Marketing"; antes=os.stat(COPIA+"/Contents/Info.plist").st_ino
        casa=CASA+"app/"; perfil=casa+"perfil/"; os.makedirs(perfil); saida=casa+"saida.txt"
        amb={"HOME":casa,"USER":os.environ.get("USER","x"),"PATH":"/usr/bin:/bin:/usr/sbin:/sbin","TMPDIR":os.environ.get("TMPDIR","/tmp"),"PORTA":PORTA,"MKT_ENTRADA":ENTRADA,"MKT_DADOS":casa+"estudio","MKT_TESTE":"1","MKT_ATUALIZA_URL":FEED,"MKT_ATUALIZA_CHAVE":NOSSA["pub"]}
        linhas=lambda: [l[9:].strip() for l in open(saida,errors="replace").read().splitlines() if l.startswith("ATUALIZA ")]
        def espera(f,seg):
            t=time.time()
            while time.time()-t<seg:
                if f(): return True
                time.sleep(0.4)
            return False
        ap=subprocess.Popen([BIN,"--user-data-dir="+perfil],env={**amb,"MKT_VERSAO":"0.9.0","MKT_ATUALIZA_RESP":"agora","MKT_ATUALIZA_SEM_ABRIR":"1"},stdout=open(saida,"w"),stderr=subprocess.STDOUT)
        espera(lambda: "aplicando" in linhas() or any(l.startswith("erro") for l in linhas()),180); L=linhas()
        ok("11 o aplicativo instalado acha a versão nova, baixa o instalador inteiro e começa a troca",L==[f"baixando {VERSAO}",f"pronta {VERSAO}","resposta 0","aplicando"],L)
        fechou=espera(lambda: ap.poll() is not None,60); ok("11 o aplicativo fecha sozinho para a troca",fechou)
        if not fechou: ap.kill()
        res=perfil+"atualizacao/resultado.txt"; espera(lambda: os.path.exists(res),240)
        ok("12 a troca termina bem",os.path.exists(res) and open(res).read().strip()=="ok",open(res).read() if os.path.exists(res) else "sem resultado")
        ok("12 a pasta do aplicativo é a nova e não sobra pasta velha nem instalador",os.path.exists(BIN) and os.stat(COPIA+"/Contents/Info.plist").st_ino!=antes and not os.path.exists(COPIA+".velho") and not os.path.exists(COPIA+".novo") and not os.path.exists(perfil+"atualizacao/"+DMG),os.listdir(APS))
        v=subprocess.run(["codesign","--verify","--deep","--strict",COPIA],capture_output=True,text=True); ok("12 o aplicativo trocado continua íntegro",v.returncode==0,v.stderr[-200:])
        open(saida,"w").close(); ap=subprocess.Popen([BIN,"--user-data-dir="+perfil],env=amb,stdout=open(saida,"a"),stderr=subprocess.STDOUT)
        espera(lambda: any(l.startswith("atual") or l.startswith("erro") for l in linhas()),40); L=linhas()
        ok("13 aberto de novo, o estúdio sobe na versão nova e não oferece mais nada",L==["troca ok",f"atual {VERSAO}"],L)
        import urllib.request
        try: vivo=json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORTA}/estado",timeout=5)) is not None
        except Exception: vivo=False
        ok("13 e o programa local responde",vivo); ap.terminate()
        try: ap.wait(10)
        except Exception: ap.kill()
        # "quando eu fechar": a troca só acontece ao encerrar
        subprocess.run(["ditto",origem,COPIA+"2"],check=True); os.rename(COPIA+"2",APS+"Segundo.app"); BIN2=APS+"Segundo.app/Contents/MacOS/Estudio de Marketing"; antes2=os.stat(APS+"Segundo.app/Contents/Info.plist").st_ino
        casa2=CASA+"app2/"; perfil2=casa2+"perfil/"; os.makedirs(perfil2); saida=casa2+"saida.txt"
        ap=subprocess.Popen([BIN2,"--user-data-dir="+perfil2],env={**amb,"HOME":casa2,"MKT_ENTRADA":ENTRADA,"MKT_DADOS":casa2+"estudio","MKT_VERSAO":"0.9.0","MKT_ATUALIZA_RESP":"fechar"},stdout=open(saida,"w"),stderr=subprocess.STDOUT)
        espera(lambda: "resposta 1" in linhas(),180); time.sleep(1.5); meio=os.stat(APS+"Segundo.app/Contents/Info.plist").st_ino
        ok("14 escolhendo atualizar ao fechar, nada é trocado enquanto o estúdio está aberto",linhas()[-1]=="resposta 1" and meio==antes2 and ap.poll() is None,linhas())
        ap.terminate(); espera(lambda: ap.poll() is not None,60); res2=perfil2+"atualizacao/resultado.txt"; espera(lambda: os.path.exists(res2),240)
        ok("14 ao encerrar, a troca acontece e o estúdio não abre sozinho",os.path.exists(res2) and open(res2).read().strip()=="ok" and os.stat(APS+"Segundo.app/Contents/Info.plist").st_ino!=antes2 and "aplicando ao fechar" in linhas(),linhas())
fs.shutdown()
for d in ("Aplicativos","publicar","app","app2"): shutil.rmtree(CASA+d,ignore_errors=True)     # as cópias do aplicativo passam de 1 GB
print("capturas em",CASA); print(len(falhas),"falha(s)")
