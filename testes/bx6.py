# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/bx6.py
# Baixar a cópia própria do programa oficial sem Node nem npm: o estúdio pergunta a versão ao registro, baixa o pacote,
# confere a assinatura de conteúdo e só então põe o programa no lugar.
# Usa um registro de mentira nesta máquina, com programas de mentira: não baixa nada de fora e não mexe na sua conta.
from entrada import ENTRADA, ABRE, espera
import pathlib as _pl, tempfile as _tf, os, io, shutil, subprocess, time, json, tarfile, hashlib, base64, platform, threading, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
CASA=_tf.mkdtemp(prefix="mkt-casa-")+"/"; DADOS=CASA+"estudio/"; PORTA="5196"; U=f"http://127.0.0.1:{PORTA}"; REG_PORTA=5195; REG=f"http://127.0.0.1:{REG_PORTA}"
ARQ="arm64" if platform.machine().lower() in ("arm64","aarch64") else "x64"; SO={"Darwin":"darwin","Linux":"linux"}[platform.system()]; SIS=f"{SO}-{ARQ}"
TRIPLO={"darwin-arm64":"aarch64-apple-darwin","darwin-x64":"x86_64-apple-darwin","linux-x64":"x86_64-unknown-linux-musl","linux-arm64":"aarch64-unknown-linux-musl"}[SIS]
PROG=lambda v: ('#!/bin/sh\ncase "$1" in --version) echo "%s";; auth) echo \'{"loggedIn":false}\';; login) echo "Not logged in" >&2;; esac\n'%v).encode()
LONGO="codex-resources/"+"pasta-de-nome-bem-comprido/"*5+"peca.txt"      # caminho com mais de cem letras: o pacote usa o formato estendido

def pacote(arqs,formato=tarfile.PAX_FORMAT):
    b=io.BytesIO()
    with tarfile.open(fileobj=b,mode="w:gz",format=formato) as t:
        for nome,dado,modo in arqs:
            i=tarfile.TarInfo(nome); i.size=len(dado); i.mode=modo; t.addfile(i,io.BytesIO(dado))
    return b.getvalue()
sri=lambda d: "sha512-"+base64.b64encode(hashlib.sha512(d).digest()).decode()
V=f"package/vendor/{TRIPLO}/"
TGZ={"claude":pacote([("package/claude",PROG("9.9.9 (Claude Code)"),0o755),("package/package.json",b"{}",0o644),("package/README.md",b"leia",0o644)]),
     "codex":pacote([(V+"bin/codex",PROG("codex-cli 8.8.8"),0o755),(V+"codex-path/rg",b"rg",0o755),(V+LONGO,b"peca",0o644),(V+"../../../fora.txt",b"x",0o644),("package/vendor/outro-sistema/bin/codex",b"x",0o755),("package/bin/codex.js",b"x",0o755)],tarfile.GNU_FORMAT)}
modo={"sri":"certo","fora":False}        # o que o registro de mentira responde
class Reg(BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        if modo["fora"]: self.send_response(503); self.end_headers(); return
        p=self.path; j=None; corpo=None
        d=lambda n: {"dist":{"tarball":f"{REG}/t/{n}.tgz","integrity":sri(TGZ[n] if modo["sri"]=="certo" else b"outro")}}
        if p=="/@anthropic-ai/claude-code/latest": j={"version":"9.9.9"}
        elif p==f"/@anthropic-ai/claude-code-{SIS}/9.9.9": j=d("claude")
        elif p=="/@openai/codex/latest": j={"version":"8.8.8","optionalDependencies":{f"@openai/codex-{SIS}":f"npm:@openai/codex@8.8.8-{SIS}"}}
        elif p==f"/@openai/codex/8.8.8-{SIS}": j=d("codex")
        elif p.startswith("/t/") and p[3:-4] in TGZ: corpo=TGZ[p[3:-4]]
        if j is not None: corpo=json.dumps(j).encode()
        if corpo is None: self.send_response(404); self.end_headers(); return
        self.send_response(200); self.send_header("content-length",str(len(corpo))); self.end_headers(); self.wfile.write(corpo)
reg=ThreadingHTTPServer(("127.0.0.1",REG_PORTA),Reg); threading.Thread(target=reg.serve_forever,daemon=True).start()

amb={"HOME":CASA,"PATH":"/usr/bin:/bin","PORTA":PORTA,"MKT_ENTRADA":ENTRADA,"MKT_DADOS":DADOS,"MKT_REGISTRO":REG}
falhas=[]
def ok(n,c,x=""):
    print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
    if not c: falhas.append(n)
def pede(cam,corpo): return urllib.request.urlopen(urllib.request.Request(U+cam,data=json.dumps(corpo).encode(),headers={"content-type":"application/json","origin":U}))
est=lambda: json.load(urllib.request.urlopen(U+"/estado"))
def baixa(ia):
    pede("/baixar",{"ia":ia})
    for _ in range(80):
        time.sleep(0.25); e=est()[ia]
        if not e["baixando"]: return e
    return est()[ia]
P=DADOS+"programas/"
sv=subprocess.Popen([shutil.which("node"),_RAIZ+"servidor.mjs"],cwd=_RAIZ,env=amb,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
try:
    espera(PORTA); e=est(); ok("1 computador limpo: nenhum programa",not e["claude"]["instalado"] and not e["chatgpt"]["instalado"],e)
    modo["fora"]=True; e=baixa("claude"); ok("2 registro fora do ar: avisa e não deixa resto",not e["instalado"] and "Não deu para baixar" in (e["erroBaixa"] or "") and not os.path.exists(P+"claude") and not os.path.exists(P+".baixando-claude"),e)
    modo["fora"]=False; modo["sri"]="errado"; e=baixa("claude")
    ok("3 pacote que não confere com a assinatura não é instalado",not e["instalado"] and "Não deu para baixar" in (e["erroBaixa"] or "") and not os.path.exists(P+"claude") and not os.path.exists(P+".baixando-claude"),(e,os.listdir(P) if os.path.exists(P) else None))
    modo["sri"]="certo"; e=baixa("claude")
    ok("4 Claude Code: baixa sem npm, confere e instala na pasta do estúdio",e["instalado"] and e["versao"]=="9.9.9" and e["origem"]=="estudio" and e["erroBaixa"] is None and os.access(P+"claude/claude",os.X_OK),e)
    ok("4 do pacote do Claude Code fica só o programa",sorted(os.listdir(P+"claude"))==["claude"] and sorted(os.listdir(P))==["claude"],os.listdir(P))
    e=baixa("chatgpt")
    ok("5 Codex: instala a pasta do sistema, com as peças ao lado",e["instalado"] and e["versao"]=="8.8.8" and e["origem"]=="estudio" and os.access(P+"codex/bin/codex",os.X_OK) and os.access(P+"codex/codex-path/rg",os.X_OK),e)
    ok("5 caminho comprido dentro do pacote é gravado inteiro",os.path.exists(P+"codex/"+LONGO) and open(P+"codex/"+LONGO).read()=="peca")
    ok("6 arquivo que tenta sair da pasta é ignorado",not os.path.exists(DADOS+"fora.txt") and not os.path.exists(P+"fora.txt") and not os.path.exists(CASA+"fora.txt") and not any("fora.txt" in f for _,_,L in os.walk(CASA) for f in L))
    ok("6 peça de outro sistema e arquivo solto do pacote ficam de fora",sorted(os.listdir(P+"codex"))==["bin","codex-path","codex-resources"] and sorted(os.listdir(P+"codex/bin"))==["codex"],os.listdir(P+"codex"))
    ok("7 arquivo comum não vira programa",not os.access(P+"codex/"+LONGO,os.X_OK))
    e=baixa("claude"); ok("8 baixar de novo troca a cópia sem deixar resto",e["instalado"] and sorted(os.listdir(P))==["claude","codex"],os.listdir(P))
    ok("9 nada foi instalado fora da pasta do estúdio",not os.path.exists(CASA+".local") and not os.path.exists(CASA+"node_modules"),os.listdir(CASA))
finally:
    sv.terminate(); reg.shutdown(); shutil.rmtree(CASA,ignore_errors=True); print(len(falhas),"falha(s)")
