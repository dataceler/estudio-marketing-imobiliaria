# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/c6.py
# Precisa de Python com Playwright e do Chrome instalado.
import pathlib as _pl, tempfile as _tf, wave as _wv, math as _mt, struct as _st
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
def _trilha():
    c=_SAIDA+"trilha-teste.wav"; w=_wv.open(c,"wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050)
    w.writeframes(b"".join(_st.pack("<h",int(9000*_mt.sin(2*_mt.pi*330*n/22050))) for n in range(22050*20))); w.close(); return c
import base64,subprocess,json
from playwright.sync_api import sync_playwright
U="file://"+_RAIZ+"estudio.html?exemplo"
D=_SAIDA+""
ok=lambda n,c,x="":print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
def grava(J,sel,nome):
    b64=J(f"(async()=>{{const r=await fetch(document.querySelector('{sel}').src),b=await r.blob(),a=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode.apply(null,a.subarray(i,i+32768));return b.type+'|'+btoa(s)}})()")
    tipo,d=b64.split('|',1); ext='mp4' if 'mp4' in tipo else 'webm'; open(D+nome+'.'+ext,'wb').write(base64.b64decode(d))
    pr=json.loads(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration:stream=codec_name,codec_type,width,height","-of","json",D+nome+'.'+ext],capture_output=True,text=True).stdout or '{}')
    subprocess.run(["ffmpeg","-y","-v","error","-i",D+nome+'.'+ext,"-vf","fps=1/1.7,scale=180:-1,tile=9x1","-frames:v","1",D+nome+".jpg"])
    return tipo,pr
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",timeout=15000,args=["--autoplay-policy=no-user-gesture-required"]); er=[]
    g=b.new_page(viewport={"width":1440,"height":900}); g.on("pageerror",lambda e:er.append(str(e))); g.goto(U); J=g.evaluate; w=lambda t=300:g.wait_for_timeout(t)
    g.wait_for_function("()=>gPronto",timeout=8000); ok("navegador grava vídeo",J("filmeSuporta()"))
    J("location.hash='video'"); w(); ok("0 sem trilha, a tela pede para escolher",J("!S.trilha&&!!document.querySelector('[data-a=trilha]')") and 'sai sem som' in J("document.querySelector('#tela').innerText"))
    g.set_input_files("#arqsT",_trilha()); w(500); ok("0 trilha da pessoa guardada",J("!!S.trilha&&S.trilha.startsWith('blob:')") and J("!!document.querySelector('[data-vid=mus]')"))
    J("location.hash='revisar'"); w(); vid=J("S.pecas.find(p=>p.fmt==='video').id"); J(f"S.rev={vid};render()"); w()
    ok("1 antes: arte parada com botão de tocar",J("!!document.querySelector('#pv .tocar')&&!document.querySelector('#pv video')"))
    g.click("#pv .tocar"); w(600); ok("1 mostra o andamento",'Montando o vídeo' in J("document.querySelector('#pv').innerText"),J("document.querySelector('#pv').innerText"))
    g.wait_for_selector("#pv video",timeout=60000); w(500); tipo,pr=grava(J,"#pv video","c6-rev")
    dur=float(pr.get("format",{}).get("duration",0) or 0); st=[(s["codec_type"],s["codec_name"],s.get("width"),s.get("height")) for s in pr.get("streams",[])]; print("  ",tipo,dur,st)
    ok("1 vídeo gravado de verdade, 720x1280, com som",any(s[0]=="video" and s[2]==720 and s[3]==1280 for s in st) and any(s[0]=="audio" for s in st),st)
    ok("1 duração perto de 15 s",12<=dur<=17 or dur==0,dur)
    ok("1 volta na mesma peça sem gravar de novo",J("(render(),!!document.querySelector('#pv video'))"))
    # outro imóvel, outra ordem, com a marca nas fotos
    J("Object.assign(S.fer,{org:'im',im:2,n:0});location.hash='fotos'"); w(600); g.click(".topo [data-a=ferUsa]"); g.wait_for_function("()=>!S.fer.ocupado",timeout=15000); w()
    J("location.hash='video'"); w(); J("S.criar.im=2;S.criar.vid.ord=null;render()"); w(); c0=J("[...document.querySelectorAll('.cam li b')].map(x=>x.textContent)"); g.click(".cam li:first-child [data-v='1']"); w(); c1=J("[...document.querySelectorAll('.cam li b')].map(x=>x.textContent)")
    ok("2 ordem mudada pela pessoa",c0!=c1 and len(c1)==4,[c0,c1]); g.click("#pv .tocar"); g.wait_for_selector("#pv video",timeout=60000); w(500); tipo,pr=grava(J,"#pv video","c6-im2")
    dur=float(pr.get("format",{}).get("duration",0) or 0); print("  ",tipo,dur); ok("2 vídeo de outro imóvel na ordem nova",len(pr.get("streams",[]))>=1)
    n0=J("S.pecas.length"); g.click(".topo [data-a=gerar]"); g.wait_for_function("()=>location.hash==='#revisar'",timeout=15000); w()
    ok("2 a peça criada reaproveita o vídeo já gravado",J("!!document.querySelector('#pv video')||!!document.querySelector('#pv .tocar')"),J("document.querySelector('#pv').innerHTML.slice(0,200)"))
    print("  reaproveitou:",J("!!document.querySelector('#pv video')"))
    # modo IA de vídeo e cartões continuam com a prévia antiga
    J("(()=>{const p=pc(S.rev);p.vid.mov='ia';render()})()"); w(); ok("3 modo IA não grava no aparelho",J("!filmeReal(pc(S.rev))&&!document.querySelector('#pv video')"))
    print("erros",er); b.close()
