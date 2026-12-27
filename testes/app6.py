# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/app6.py [caminho do programa do aplicativo]
# O aplicativo instalado de verdade (o que sai de "npm run mac"), aberto como pelo ícone: sem terminal e com o PATH curto do sistema.
# Usa programas de mentira e pastas temporárias: não mexe na sua conta, não abre o navegador e não grava na sua pasta Downloads.
# Precisa de Python com Playwright. A janela do aplicativo aparece na tela durante o teste.
from entrada import ENTRADA, ABRE
import pathlib as _pl, tempfile as _tf, os, sys, signal, shutil, subprocess, time, json, urllib.request, urllib.error
from playwright.sync_api import sync_playwright
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
APP=sys.argv[1] if len(sys.argv)>1 else _RAIZ+"dist/mac-universal/Estudio de Marketing.app/Contents/MacOS/Estudio de Marketing"
CASA=_tf.mkdtemp(prefix="mkt-casa-")+"/"; PORTA="5194"; U=f"http://127.0.0.1:{PORTA}"; CDP="9334"; BAIXA=CASA+"baixados/"; os.makedirs(BAIXA)
FALSO='#!/bin/sh\ncase "$1" in --version) echo "%s";; auth) echo \'{"loggedIn":true,"authMethod":"claude.ai","email":"dona@imobiliaria.example","subscriptionType":"max"}\';; login) echo "Not logged in" >&2;; esac\n'
os.makedirs(CASA+".local/bin"); open(CASA+".local/bin/claude","w").write(FALSO%"7.7.7 (Claude Code)"); os.chmod(CASA+".local/bin/claude",0o755)
# o Codex de mentira fica numa pasta que só o terminal da pessoa conhece (posta no PATH pelo arquivo de configuração do terminal)
os.makedirs(CASA+"ferramentas"); open(CASA+"ferramentas/codex","w").write(FALSO%"codex-cli 6.6.6"); os.chmod(CASA+"ferramentas/codex",0o755)
open(CASA+".zshrc","w").write('export PATH="$HOME/ferramentas:$PATH"\n')
amb={"HOME":CASA,"USER":os.environ.get("USER","x"),"PATH":"/usr/bin:/bin:/usr/sbin:/sbin","SHELL":"/bin/zsh","TMPDIR":os.environ.get("TMPDIR","/tmp"),"PORTA":PORTA,"MKT_ENTRADA":ENTRADA,"MKT_DADOS":CASA+"estudio","MKT_TESTE":"1","MKT_DOWNLOADS":BAIXA}
SAIDA=CASA+"saida.txt"
def liga(): return subprocess.Popen([APP,"--remote-debugging-port="+CDP,"--user-data-dir="+CASA+"perfil"],env=amb,stdout=open(SAIDA,"a"),stderr=subprocess.STDOUT)
def espera(f,seg=20):
    t=time.time()
    while time.time()-t<seg:
        try:
            r=f()
            if r: return r
        except Exception: pass
        time.sleep(0.3)
    return None
alvos=lambda: [t for t in json.load(urllib.request.urlopen(f"http://127.0.0.1:{CDP}/json/list")) if t["type"]=="page"]
BAIXAR="(async()=>{for(let k=0;k<2;k++){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['arquivo '+k]));a.download='peça de teste.txt';document.body.appendChild(a);a.click();a.remove();await new Promise(r=>setTimeout(r,700))}})()"
# roda um trecho na página por uma conexão simples (sem o Playwright, que desvia os downloads para uma pasta dele)
CRU="const [u,c]=process.argv.slice(1),w=new WebSocket(u);w.onopen=()=>w.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{expression:c,awaitPromise:true,userGesture:true}}));w.onmessage=()=>{w.close();process.exit(0)};setTimeout(()=>process.exit(1),15000)"
def cru(codigo):
    espera(lambda: json.loads(subprocess.run([shutil.which("node"),"-e",CRU,alvos()[0]["webSocketDebuggerUrl"],"typeof gPronto!=='undefined'&&gPronto"],capture_output=True).returncode==0 and "true"))
    time.sleep(1.5); return subprocess.run([shutil.which("node"),"-e",CRU,alvos()[0]["webSocketDebuggerUrl"],codigo],capture_output=True).returncode
falhas=[]
def ok(n,c,x=""):
    print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
    if not c: falhas.append(n)
ap=liga()
try:
    with sync_playwright() as p:
        ok("1 o aplicativo abre uma janela com o estúdio",bool(espera(lambda: [t for t in alvos() if t["url"].startswith(U)])),open(SAIDA).read()[-600:])
        cru(BAIXAR); L=espera(lambda: len(os.listdir(BAIXA))==2 and sorted(os.listdir(BAIXA)),10) or os.listdir(BAIXA)
        ok("2 o que a tela baixa vai para a pasta Downloads, sem repetir nome",L==["peça de teste (1).txt","peça de teste.txt"] and open(BAIXA+"peça de teste (1).txt").read()=="arquivo 1",L)
        b=p.chromium.connect_over_cdp(f"http://127.0.0.1:{CDP}"); g=b.contexts[0].pages[0]; g.set_default_timeout(8000); J=g.evaluate
        espera(lambda: J("typeof gPronto!=='undefined'&&gPronto"))   # a página proíbe código montado em texto, então a espera é por consulta
        ok("3 a tela é a do estúdio, pelo programa local do próprio aplicativo",J("location.origin")==U and J("temPonte()") and J("document.title").endswith("Marketing da imobiliária"),J("location.href"))
        ok("4 a tela não ganha acesso ao computador",J("typeof require==='undefined'&&typeof process==='undefined'&&typeof module==='undefined'"))
        e=J("fetch('/estado').then(r=>r.json())")
        ok("5 acha o programa oficial instalado na pasta da pessoa",e["claude"]["instalado"] and e["claude"]["versao"]=="7.7.7" and e["claude"]["origem"]=="computador" and e["claude"]["contas"][0]["conta"]=="dona@imobiliaria.example",e["claude"])
        ok("5 aberto pelo ícone, acha também o programa que só o terminal da pessoa conhece",e["chatgpt"]["instalado"] and e["chatgpt"]["versao"]=="6.6.6",e["chatgpt"])
        # segurança do aplicativo instalado
        cab={"x-estudio-entrada":"a"*43}
        def recusa(c):
            try: urllib.request.urlopen(urllib.request.Request(U+"/estado",headers=c)); return False
            except urllib.error.HTTPError as x: return x.code==403
        ok("5b outro programa do computador não fala com o estúdio aberto",recusa(cab))
        J("(async()=>{LS.poe('ig.chave','CHAVEDOAPP-0123456789-MENTIRA');LS.poe('chave.claude','sk-ant-CHAVEDOAPP-7788');await cFila})()"); arq=CASA+"estudio/chaves.cofre"
        ok("5c a chave de acesso vai para o cofre do computador, cifrada, e a página não a lê",J("LS.pega('ig.chave')===''&&temChave('ig.chave')&&COFRE.app&&COFRE.on&&!localStorage.getItem('mkt.ig.chave')&&!localStorage.getItem('mkt.cofre')") and os.path.exists(arq) and b"CHAVEDOAPP" not in open(arq,"rb").read() and (os.stat(arq).st_mode&0o777)==0o600,J("[COFRE.app,COFRE.on]"))
        n=len(alvos()); J("window.open('https://wa.me/5561999990000?text=oi','_blank','noopener')"); time.sleep(0.8)
        ok("6 link de fora não abre janela dentro do aplicativo: vai para o navegador",len(alvos())==n and "ABRIRIA https://wa.me/5561999990000" in open(SAIDA).read(),open(SAIDA).read()[-300:])
        J("setTimeout(()=>{location.href='https://example.com/'},50)"); time.sleep(1.2)
        ok("6 a janela não sai do estúdio para outro site",J("location.origin")==U and "ABRIRIA https://example.com/" in open(SAIDA).read(),g.url)
        J("window.open('file:///etc/hosts');window.open('javascript:1')"); time.sleep(0.5); ok("6 endereço que não é de site é ignorado",len(alvos())==n and "ABRIRIA file" not in open(SAIDA).read())
        r=J("""(async()=>{const k=Object.keys(FOTOS_B).slice(0,3),v=await fazFilme({fotos:k.map(x=>({src:FOTOS_B[x],amb:'Sala'})),dur:6,ficha:{titulo:'Apartamento de teste',linha:'3 quartos',bairro:'Sudoeste',preco:'R$ 900.000',fone:'(61) 99999-0000',corretor:'Ana',imob:'Imobiliária Exemplo',creci:'CRECI 0000',cor:'#1F4E9E'}});
          const c=new Uint8Array(await v.blob.slice(0,12).arrayBuffer());return {ext:v.ext,mime:v.mime,tam:v.blob.size,seg:v.segundos,quadros:v.quadros,codec:v.codec,ini:String.fromCharCode(...c.slice(4,8))}})()""") if J("filmeSuporta()") else {}
        ok("7 grava o vídeo do imóvel em MP4 dentro do aplicativo",r.get("ext")=="mp4" and r.get("ini")=="ftyp" and r.get("tam",0)>200000 and 5<=r.get("seg",0)<=8,r); print("     vídeo:",r)
        J("(async()=>{S.marca.nome='Imobiliária do Teste';await salva()})()"); time.sleep(0.6)
        dois=subprocess.run([APP,"--user-data-dir="+CASA+"perfil"],env=amb,capture_output=True,timeout=20)
        ok("8 abrir de novo não cria um segundo estúdio",dois.returncode==0 and len(alvos())==n,(dois.returncode,len(alvos())))
        J("S.auto.lista.push({id:1,nome:'t',post:'',palavras:['quero'],modo:'inteira',respostas:true,umaVez:true,freio:60,dm:'oi',link:'',pub:[],st:'ligada',desde:Date.now(),prox:0,criada:Date.now()})")
        ap.send_signal(signal.SIGUSR2)
        time.sleep(1.5); ok("9 com a automação de comentários ligada, fechar a janela não para o estúdio",len(alvos())==n and J("auLigada()")==True)
        J("S.auto.lista[0].st='pausada'")
        ap.send_signal(signal.SIGUSR2)
        time.sleep(1.5); ok("9 sem automação ligada, a janela fecha",len(alvos())==0,alvos())
        b.close()
    ap.terminate(); ap.wait(timeout=15)
    ok("10 fechar o aplicativo encerra o programa local",espera(lambda: subprocess.run(["lsof","-nP","-iTCP:"+PORTA,"-sTCP:LISTEN"],capture_output=True).stdout==b"",8) is not None)
    ap=liga()
    with sync_playwright() as p:
        espera(lambda: [t for t in alvos() if t["url"].startswith(U)]); b=p.chromium.connect_over_cdp(f"http://127.0.0.1:{CDP}"); g=b.contexts[0].pages[0]; espera(lambda: g.evaluate("typeof gPronto!=='undefined'&&gPronto"))
        ok("11 o que a pessoa fez continua lá quando abre de novo",g.evaluate("S.marca.nome")=="Imobiliária do Teste",g.evaluate("S.marca.nome")); ok("11 e a chave guardada no cofre também",g.evaluate("temChave('ig.chave')&&COFRE.fim.claude==='7788'&&LS.pega('ig.chave')===''")); b.close()
    ap.terminate(); ap.wait(timeout=15); real={k:v for k,v in amb.items() if k!="MKT_TESTE"}
    # sem o modo de teste, o aplicativo instalado não abre com a porta de depuração nem vira um interpretador para outro programa
    d=subprocess.run([APP,"--remote-debugging-port=9399","--user-data-dir="+CASA+"perfil2"],env=real,capture_output=True,timeout=25); ok("12 com a porta de depuração ligada, o aplicativo instalado não abre",d.returncode==1,d.returncode)
    f=subprocess.run(["npx","@electron/fuses","read","--app",APP.split("/Contents/")[0]],cwd=_RAIZ,capture_output=True,text=True).stdout
    ok("12 travas do aplicativo: não vira interpretador, não aceita opções de fora e só roda o pacote conferido",all(x in f for x in ("RunAsNode is Disabled","EnableNodeOptionsEnvironmentVariable is Disabled","EnableNodeCliInspectArguments is Disabled","EnableEmbeddedAsarIntegrityValidation is Enabled","OnlyLoadAppFromAsar is Enabled")),f)
finally:
    try: ap.terminate(); ap.wait(timeout=15)
    except Exception: ap.kill()
    shutil.rmtree(CASA,ignore_errors=True); print(len(falhas),"falha(s)")
