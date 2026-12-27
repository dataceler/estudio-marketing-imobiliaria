# Usado pelos roteiros: a entrada do programa local. Sem ela o programa recusa tudo (ver seg6.py). O valor é sorteado a cada execução e só vale para o
# programa que o próprio roteiro liga, por MKT_ENTRADA. Os pedidos feitos por urllib neste processo já levam o cabeçalho.
import os, secrets, urllib.request
ENTRADA=secrets.token_urlsafe(32); os.environ["MKT_ENTRADA"]=ENTRADA
_o=urllib.request.build_opener(); _o.addheaders=[("x-estudio-entrada",ENTRADA)]; urllib.request.install_opener(_o)
ABRE=f"/?entrada={ENTRADA}&exemplo"
def espera(porta,seg=30):
    "espera o programa local responder, em vez de contar os segundos: com o computador ocupado ele demora mais"
    import time
    t=time.time()
    while time.time()-t<seg:
        try: urllib.request.urlopen(f"http://127.0.0.1:{porta}/prova?n="+"0"*32,timeout=3); return True
        except Exception: time.sleep(0.2)
    return False
# IA de mentira para os roteiros que usam chave de API. A chamada sai do programa local, nunca da página, então o roteiro liga um servidor no lugar da
# Anthropic e da OpenAI e abre o estúdio por um programa local só dele. Cada tratador recebe (rota, pedido) e responde com rota.fulfill(...).
def com_ia(porta,anth=None,oai=None):
    import atexit, os, shutil, subprocess, tempfile, threading
    from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
    raiz=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+"/"; casa=tempfile.mkdtemp(prefix="mkt-casa-")+"/"; env={}
    def servidor(trata):
        class H(BaseHTTPRequestHandler):
            protocol_version="HTTP/1.1"
            def log_message(self,*a): pass
            def vai(self):
                n=int(self.headers.get("content-length") or 0); corpo=self.rfile.read(n).decode() if n else None; eu=self
                class Pedido: method=self.command; url="https://api.exemplo"+self.path; headers={k.lower():v for k,v in self.headers.items()}; post_data=corpo
                class Rota:
                    def fulfill(self,status=200,headers=None,body="",**k):
                        b=body.encode() if isinstance(body,str) else body; eu.send_response(status)
                        for x,y in (headers or {}).items(): eu.send_header(x,y)
                        eu.send_header("content-length",str(len(b))); eu.end_headers(); eu.wfile.write(b)
                try: trata(Rota(),Pedido)
                except BrokenPipeError: pass
            do_GET=do_POST=vai
        s=ThreadingHTTPServer(("127.0.0.1",0),H); s.daemon_threads=True; threading.Thread(target=s.serve_forever,daemon=True).start(); return f"http://127.0.0.1:{s.server_port}"
    if anth: env["MKT_ANTHROPIC"]=servidor(anth)
    if oai: env["MKT_OPENAI"]=servidor(oai)
    p=subprocess.Popen(["node",raiz+"servidor.mjs"],cwd=raiz,env={"HOME":casa,"PATH":os.path.dirname(shutil.which("node"))+":/usr/bin:/bin","PORTA":str(porta),"MKT_ENTRADA":ENTRADA,"MKT_DADOS":casa+"estudio/",**env},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    def fim(): p.terminate(); shutil.rmtree(casa,ignore_errors=True)
    atexit.register(fim); assert espera(porta),"o programa local não abriu"
    return f"http://127.0.0.1:{porta}{ABRE}"
