# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/seg6.py
# Segurança do programa local e do que fica no disco: quem não tem a entrada não lê nada, os dados e as chaves não ficam legíveis no computador,
# nada sai para endereço que não seja o combinado e as fotos temporárias somem. Usa pastas temporárias e chaves de mentira.
# Precisa de Python com Playwright e do Chrome instalado.
from entrada import ENTRADA, ABRE
import pathlib as _pl, tempfile as _tf, os, shutil, subprocess, time, json, urllib.request, urllib.error, glob, hmac, hashlib, http.client, re
from playwright.sync_api import sync_playwright
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
CASA=_tf.mkdtemp(prefix="mkt-casa-")+"/"; PORTA="5174"; U=f"http://127.0.0.1:{PORTA}"; DADOS=CASA+"estudio/"; PERFIL=CASA+"perfil"; TEMP=CASA+"temp/"; os.makedirs(TEMP)
falhas=[]
def ok(n,c,x=""):
    print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
    if not c: falhas.append(n)
def pede(met,cam,cab={},corpo=None):
    c=http.client.HTTPConnection("127.0.0.1",int(PORTA),timeout=30); c.request(met,cam,body=json.dumps(corpo).encode() if corpo is not None else None,headers={**({"content-type":"application/json"} if corpo is not None else {}),**cab}); r=c.getresponse(); t=r.read().decode(); return r.status,dict((k.lower(),v) for k,v in r.getheaders()),t
E={"x-estudio-entrada":ENTRADA}; O={"origin":U}
# um Claude de mentira que demora: serve para ver a foto temporária sumir quando o estúdio fecha no meio do pedido
os.makedirs(CASA+".local/bin"); open(CASA+".local/bin/claude","w").write('#!/bin/sh\ncase "$1" in --version) echo "9.9.9 (Claude Code)";; auth) echo \'{"loggedIn":true,"authMethod":"claude.ai","email":"dona@imobiliaria.example","subscriptionType":"max"}\';; esac\n')
open(CASA+".local/bin/codex","w").write('#!/bin/sh\ncase "$1" in --version) echo "codex-cli 9.9.9";; login) echo "Logged in using ChatGPT" >&2;; app-server) exit 1;; exec) echo "$*" > "$HOME/args-codex.txt"; sleep 30;; esac\n')
for n in ("claude","codex"): os.chmod(CASA+".local/bin/"+n,0o755)
amb={"HOME":CASA,"PATH":os.path.dirname(shutil.which("node"))+":/usr/bin:/bin","PORTA":PORTA,"MKT_ENTRADA":ENTRADA,"MKT_DADOS":DADOS,"TMPDIR":TEMP}
def liga(a=amb):
    s=subprocess.Popen(["node",_RAIZ+"servidor.mjs"],cwd=_RAIZ,env=a,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    for _ in range(80):
        try: urllib.request.urlopen(U+"/prova?n="+"0"*32,timeout=2); break
        except Exception: time.sleep(0.25)
    return s
def no_disco(t):
    n=[]
    for f in glob.glob(PERFIL+"/**",recursive=True)+glob.glob(DADOS+"**",recursive=True):
        if os.path.isfile(f):
            b=open(f,"rb").read()
            if t.encode() in b or t.encode("utf-16le") in b: n.append(os.path.basename(os.path.dirname(f))+"/"+os.path.basename(f))
    return n
sv=liga()
try:
    # 1. quem fala com o programa
    ok("1 sem a entrada, a tela não abre e nada é dito",pede("GET","/")[0]==403 and pede("GET","/estado")[0]==403 and 'dona@' not in pede("GET","/estado")[2])
    R=[(m,c) for m,c in (("POST","/ia"),("POST","/imagem"),("POST","/baixar"),("POST","/conectar"),("POST","/conta/nova"),("POST","/conta/sai"),("POST","/limite"),("POST","/chaves"),("POST","/sessao"),("POST","/instagram/conta"),("POST","/anuncios/meta/contas"),("POST","/anuncios/google/entrar")) if pede(m,c,O,{"ia":"claude"})[0]!=403]
    ok("1 fingir a origem não basta: todo pedido pede a entrada",R==[],R)
    ok("1 entrada errada é recusada",pede("GET","/?entrada="+"a"*43)[0]==403 and pede("GET","/estado",{"x-estudio-entrada":"a"*43})[0]==403 and pede("GET","/estado",{"cookie":f"mkt_{PORTA}="+"a"*43})[0]==403)
    st,h,_=pede("GET",ABRE); ck=h.get("set-cookie",""); ok("1 o link vira um cookie que a página não lê e outro site não manda",st==302 and h["location"]=="/?exemplo" and "HttpOnly" in ck and "SameSite=Strict" in ck,(st,h.get("location")))
    ok("1 com a entrada, funciona",pede("GET","/estado",E)[0]==200 and pede("GET","/estado",{"cookie":ck.split(";")[0]})[0]==200)
    ok("1 mesmo com a entrada, outro site, outro nome de máquina e pedido sem origem são recusados",pede("POST","/baixar",{**E,"origin":"https://mau.example"},{"ia":"claude"})[0]==403 and pede("GET","/estado",{**E,"host":"mau.example"})[0]==403 and pede("POST","/baixar",E,{"ia":"claude"})[0]==403 and pede("GET","/estado",{**E,"sec-fetch-site":"cross-site"})[0]==403)
    n="ab"*24; ok("1 a prova confere sem mostrar o segredo",json.loads(pede("GET","/prova?n="+n)[2])["prova"]==hmac.new(ENTRADA.encode(),("estudio|"+n).encode(),hashlib.sha256).hexdigest() and ENTRADA not in pede("GET","/prova?n="+n)[2])
    h=pede("GET","/",E)[1]; csp=h["content-security-policy"]; sc=re.search(r"script-src ([^;]+)",csp).group(1)
    ok("2 a página só roda o código dela: sem código solto, sem endereço de fora",all(x.startswith("'sha256-") for x in sc.split()) and "default-src 'none'" in csp and "form-action 'none'" in csp and "frame-ancestors 'none'" in csp,sc[:200])
    ok("2 cabeçalhos de proteção",h["x-content-type-options"]=="nosniff" and h["cross-origin-resource-policy"]=="same-origin" and h["referrer-policy"]=="no-referrer" and "camera=()" in h["permissions-policy"] and not any(k.startswith("access-control") for k in h))
    cf=lambda **k: (lambda r:(r[0],r[2]))(pede("POST","/chaves",{**E,**O},k)); st,t=cf(acao="abre",antigas={"ig.chave":"CHAVE-DE-ANTES-0123456789","outra":"x"}); a=json.loads(t)
    ok("3 cofre: a chave entra, a resposta diz só que ela existe, e o que volta para o navegador guardar está cifrado",st==200 and a["tem"]==["ig.chave"] and a["texto"].startswith("s1:") and "CHAVE-DE-ANTES" not in t and "outra" not in t,t[:200])
    st,t=cf(acao="abre",texto=a["texto"]); ok("3 o mesmo pacote abre de novo, sem mostrar o valor",st==200 and json.loads(t)["tem"]==["ig.chave"] and "CHAVE-DE-ANTES" not in t); st,t=cf(acao="abre",texto=a["texto"][:-6]+"AAAA=="); ok("3 pacote adulterado não abre",json.loads(t).get("ruim") is True and json.loads(t)["tem"]==[],t[:200])
    ok("3 cofre desconhecido é recusado, no cofre e nos pedidos que usam chave",cf(acao="poe",cofre="x"*43,itens={"ig.chave":"y"*30})[0]==409 and all(pede("POST",c,{**E,**O},{"cofre":"x"*43,"ia":"claude","modo":"chave","sistema":"s","texto":"t","esquema":{}})[0]==409 for c in ("/ia","/instagram/teste","/anuncios/meta/apoio","/anuncios/google/locais","/anuncios/google/espera")))
    ok("3 a chave que cifra o pacote só a conta desta pessoa lê",(os.stat(DADOS+"cofre.chave").st_mode&0o777)==0o600 and not os.path.exists(DADOS+"chaves.cofre"))
    ok("3 sessão só aceita chave no formato certo",pede("POST","/sessao",{**E,**O},{"acao":"poe","id":"x","chave":"y"})[0]==400 and json.loads(pede("POST","/sessao",{**E,**O},{"acao":"pega","id":"z"*43})[2])=={"chave":""})
    # 4. o Codex vai sem terminal, sem internet e sem extensões; a foto temporária some quando o estúdio fecha no meio
    import threading
    px="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
    def manda():
        try: pede("POST","/ia",{**E,**O},{"ia":"chatgpt","sistema":"s","texto":"t","esquema":{"type":"object"},"imagens":[px]})
        except Exception: pass
    threading.Thread(target=manda,daemon=True).start(); t=time.time()
    while time.time()-t<20 and not os.path.exists(CASA+"args-codex.txt"): time.sleep(0.2)
    a=open(CASA+"args-codex.txt").read() if os.path.exists(CASA+"args-codex.txt") else ""
    ok("4 o Codex roda sem terminal, sem internet e sem extensões",all(x in a for x in ('web_search="disabled"',"features.shell_tool=false","features.unified_exec=false","features.apps=false","features.plugins=false","features.computer_use=false","-s read-only","--ignore-user-config")),a[:500])
    T=glob.glob(TEMP+"mkt-estudio-*"); ok("4 a foto do pedido fica numa pasta só desta conta do computador",len(T)==1 and (os.stat(T[0]).st_mode&0o777)==0o700,T)
    sv.kill(); sv.wait(); [os.utime(d,(time.time()-3600,)*2) for d in T]; sv=liga(); ok("4 se o estúdio cair no meio, a sobra some na abertura seguinte",glob.glob(TEMP+"mkt-estudio-*")==[])
    ok("4 a pasta do estúdio só abre para esta conta do computador",(os.stat(DADOS).st_mode&0o777)==0o700 if os.path.exists(DADOS) else True)
    # 5. o que fica no disco do navegador
    with sync_playwright() as p:
        fora=[]; er=[]
        def abre():
            c=p.chromium.launch_persistent_context(PERFIL,channel="chrome",timeout=30000,viewport={"width":1440,"height":900}); g=c.pages[0]; g.set_default_timeout(20000); g.on("pageerror",lambda x:er.append(str(x))); g.on("request",lambda r:fora.append(r.url) if not r.url.startswith((U,"blob:","data:")) else None)
            g.goto(U+ABRE); g.wait_for_function("()=>typeof gPronto!=='undefined'&&gPronto"); return c,g
        c,g=abre(); J=g.evaluate
        J("(async()=>{localStorage.setItem('mkt.ig.chave','CHAVE-ANTIGA-0123456789');await cofreAbre();if(!temChave('ig.chave')||localStorage.getItem('mkt.ig.chave'))throw Error('a chave da versão anterior não migrou');S.imoveis[0].det='DADO ANTERIOR A SENHA';await salva()})()")
        J("(async()=>{S.dono.nome='Marta Dias';await poeSenha(S.dono,'girassol77');S.eu=-1;S.ultEu=-1;await fechaTudo()})()")
        J("""(async()=>{S.imoveis[0].det='RUA SECRETA 77';S.imoveis[0].dono={nome:'PROPRIETARIO SIGILOSO',fone:'(61) 91234-5678'};LS.poe('ig.chave','CHAVEINSTAGRAM-0123456789');LS.poe('ads.meta.chave','CHAVEMETAADS-0123456789');LS.poe('chave.claude','sk-ant-CHAVEDEIA-0123');
          const b=new Blob([new TextEncoder().encode('MARCA-DENTRO-DA-FOTO'.repeat(50))],{type:'image/jpeg'}),u=URL.createObjectURL(b);S.imoveis[0].fotos.push({src:u,amb:'Sala'});S.marca.nome='Imobiliária Aurora';await salva();await cFila})()""")
        ok("5 recarregar a mesma aba continua dentro, pela memória do programa local",(g.reload(),g.wait_for_function("()=>typeof gPronto!=='undefined'&&gPronto"),J("!S.tranca&&S.eu===-1&&S.imoveis[0].det==='RUA SECRETA 77'&&temChave('ig.chave')"))[2])
        ok("5 a foto volta inteira depois de cifrada",J("(async()=>{const f=S.imoveis[0].fotos.at(-1),t=await (await fetch(f.src)).text();return t.startsWith('MARCA-DENTRO')&&t.length===1000&&BL.get(f.src).type==='image/jpeg'})()"))
        ok("5 a tela não guarda chave junto das preferências",J("!Object.keys(localStorage).some(k=>/chave|segredo|renova/.test(k))&&/^s1:/.test(localStorage.getItem('mkt.cofre'))"),J("Object.keys(localStorage)"))
        sv.terminate(); sv.wait(); sv=liga(); J("chaves({acao:'poe',itens:{}})"); ok("5 programa local reaberto com a tela no ar: ela se apresenta de novo e as conexões continuam",J("temChave('ig.chave')&&COFRE.fim.claude==='0123'") and (g.reload(),g.wait_for_function("()=>typeof gPronto!=='undefined'&&gPronto"),J("!S.tranca&&temChave('ads.meta.chave')"))[2])
        time.sleep(2); c.close()
        L={t:no_disco(t) for t in ("RUA SECRETA 77","PROPRIETARIO SIGILOSO","91234-5678","CHAVEINSTAGRAM","CHAVEMETAADS","sk-ant-CHAVEDEIA","MARCA-DENTRO-DA-FOTO","girassol77",ENTRADA if False else "girassol")}
        ok("6 com senha, nada do que foi posto fica legível no disco: ficha, proprietário, telefone, foto, chaves, senha",not any(L.values()),{k:v for k,v in L.items() if v})
        L={t:no_disco(t) for t in ("DADO ANTERIOR A SENHA","CHAVE-ANTIGA")}; ok("6 o que existia antes da senha também deixa de ficar legível",not any(L.values()),L)
        c,g=abre(); J=g.evaluate; ok("7 aberto de novo: pede a senha, mostra só o nome da imobiliária e quem entra",J("S.tranca&&!!gFechado&&document.querySelector('.entrar b').textContent==='Imobiliária Aurora'") and J("JSON.stringify(S)").find("RUA SECRETA")<0 and J("!DK&&!DKr&&!COFRE.on"))
        J("salva()"); g.fill("[name=senha]","errada123"); g.click("form[data-f=entrar] button.p"); g.wait_for_function("()=>/Senha errada/.test(document.querySelector('#entErro').textContent)"); ok("7 senha errada não abre nada",J("S.tranca&&!DK"))
        g.fill("[name=senha]","girassol77"); g.click("form[data-f=entrar] button.p"); g.wait_for_function("()=>!S.tranca"); g.wait_for_timeout(300)
        ok("7 a senha certa abre os dados e as chaves",J("S.imoveis[0].dono.nome==='PROPRIETARIO SIGILOSO'&&temChave('ads.meta.chave')&&COFRE.fim.claude==='0123'&&S.marca.nome==='Imobiliária Aurora'"))
        # 8. apagar tudo
        g.wait_for_timeout(400); J("location.hash='ajustes'"); g.wait_for_timeout(300); g.click("#tela [data-a=recomeca]"); g.fill("#janela [name=palavra]","APAGAR"); g.fill("#janela [name=senha]","outra-senha"); g.click("[data-a=recomecaJa]"); g.wait_for_function("()=>/não confere/.test(document.querySelector('#recErro').textContent)")
        ok("8 apagar tudo pede a senha do marketing",J("S.imoveis[0].dono.nome==='PROPRIETARIO SIGILOSO'"))
        g.fill("#janela [name=senha]","girassol77"); g.click("[data-a=recomecaJa]"); g.wait_for_function("()=>typeof gPronto!=='undefined'&&gPronto&&!temSenhas()"); g.wait_for_timeout(400)
        ok("8 apagar tudo leva dados, senhas e chaves",J("!localStorage.getItem('mkt.cofre')&&!igCon()&&!temChave('chave.claude')&&S.marca.nome==='Imobiliária Exemplo'"),J("Object.keys(localStorage)"))
        # 9. nada sai do computador sozinho
        for r in ("hoje","imoveis","imovel/1","criar","revisar","material","video","fotos","marca","comentarios","automacao","anuncios","relatorio/1","ajustes"): J(f"location.hash='{r}'"); g.wait_for_timeout(120)
        ok("9 usar o estúdio sem conectar nada não faz nenhum pedido para fora",fora==[],fora[:5]); ok("9 sem erro na página",er==[],er); c.close()
finally:
    sv.kill(); shutil.rmtree(CASA,ignore_errors=True); print(len(falhas),"falha(s)")
