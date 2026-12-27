# Roteiro de teste do Estúdio de marketing da imobiliária: aparência clara e escura. Rode: python3 testes/te6.py
# Confere a escolha guardada, o "igual ao computador", o fundo sem desenho e o contraste do texto em todas as telas, nos dois modos.
# Precisa de Python com Playwright e do Chrome instalado.
import pathlib as _pl, sys
from playwright.sync_api import sync_playwright
U="file://"+str(_pl.Path(__file__).resolve().parent.parent)+"/estudio.html?exemplo"; ruins=0
def ok(n,v,x=""):
    global ruins; ruins+=not v; print("ok  " if v else "FALHOU",n,"" if v else x)
MEDE="""()=>{const le=c=>{let m=/^rgba?\\(([^)]+)\\)/.exec(c);if(m){const v=m[1].split(/[ ,\\/]+/).map(Number);return [v[0],v[1],v[2],v[3]??1]}m=/^color\\(srgb ([^)]+)\\)/.exec(c);if(m){const v=m[1].split(/[ \\/]+/).map(Number);return [v[0]*255,v[1]*255,v[2]*255,v[3]??1]}return [0,0,0,0]};
 const sobre=(a,b)=>[0,1,2].map(k=>a[k]*a[3]+b[k]*(1-a[3])).concat(1),lum=c=>{const f=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]};
 const base=le(getComputedStyle(document.body).backgroundColor),R=[],w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
 while(n=w.nextNode()){const t=n.textContent.trim(),e=n.parentElement;if(!t||!e||/SCRIPT|STYLE|OPTION/.test(e.tagName)||e.closest('.arte,.fotos,.so-leitor,:disabled,.logo,.aviso,[hidden]')||!e.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;
  const L=[];let op=1;for(let x=e;x;x=x.parentElement){const s=getComputedStyle(x);L.push(le(s.backgroundColor));op*=+s.opacity}
  let f=base;for(const c of L.reverse())f=sobre(c,f);const s=getComputedStyle(e),c=le(s.color);c[3]*=op;const a=lum(sobre(c,f)),b=lum(f),r=(Math.max(a,b)+.05)/(Math.min(a,b)+.05),g=parseFloat(s.fontSize),min=g>=24||g>=18.66&&+s.fontWeight>=700?3:4.5;
  if(r<min)R.push(t.slice(0,30)+' '+r.toFixed(2)+' '+(e.className||e.tagName))}return [...new Set(R)]}"""
TELAS="hoje imoveis imovel/3 criar video post texto fotos marca automacao anuncios revisar material relatorio/3 ajustes ferramentas".split()
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
    def abre(cs,w=1440,h=900):
        g=b.new_context(viewport={"width":w,"height":h},color_scheme=cs).new_page(); g.on("pageerror",lambda e:er.append(str(e))); g.goto(U); g.wait_for_function("()=>gPronto",timeout=15000); return g
    g=abre("light"); J=g.evaluate; tema=lambda:J("document.documentElement.dataset.tema")
    def vira(q):
        for _ in range(20):
            if tema()==q: return True
            g.wait_for_timeout(50)
        return False
    ok("1 sem escolha, segue o computador",tema()=="claro"); g.emulate_media(color_scheme="dark"); ok("1 e muda junto com ele",vira("escuro"))
    g.click("#menu [data-a=tema][data-v=claro]"); ok("2 claro escolhido no menu vale mesmo com o computador no escuro",tema()=="claro"); ok("2 o botão mostra a escolha",J("[...document.querySelectorAll('[data-a=tema][aria-pressed=true]')].map(b=>b.dataset.v).join()")=="claro")
    g.reload(); g.wait_for_function("()=>gPronto"); ok("3 a escolha continua depois de recarregar",tema()=="claro")
    J("location.hash='ajustes'"); g.wait_for_selector("#tela [data-a=tema]"); g.click("#tela [data-a=tema][data-v=escuro]"); ok("4 em Ajustes também troca, e os dois seletores concordam",tema()=="escuro" and J("[...document.querySelectorAll('[data-a=tema][aria-pressed=true]')].map(b=>b.dataset.v).join()")=="escuro,escuro")
    J("render()"); ok("4 desenhar a tela de novo não desfaz",tema()=="escuro"); g.click("#menu [data-a=tema][data-v=auto]"); g.emulate_media(color_scheme="light"); ok("5 voltar ao automático segue o computador de novo",vira("claro") and J("localStorage.getItem('mkt.tema')")is None)
    J("document.querySelector('.topo h1').style.color='#999'"); ok("5 o medidor de contraste acusa texto apagado",any("h1" in x.lower() for x in g.evaluate(MEDE)),g.evaluate(MEDE)); J("render()")
    ok("6 fundo sem quadriculado",J("getComputedStyle(document.querySelector('.fundo'),'::after').content")=="none" and "linear-gradient" not in J("getComputedStyle(document.querySelector('.fundo')).backgroundImage"))
    ok("7 a barra lateral cabe em 900 sem rolar",J("(()=>{const n=document.querySelector('.navs');return n.scrollHeight<=n.clientHeight+1})()"),J("[document.querySelector('.navs').scrollHeight,document.querySelector('.navs').clientHeight]"))
    g.set_viewport_size({"width":1280,"height":640}); ok("7 em tela baixa o menu rola e o agente continua à vista",J("document.querySelector('.agente').getBoundingClientRect().bottom<innerHeight&&document.querySelector('.temas').getBoundingClientRect().bottom<innerHeight"))
    g.set_viewport_size({"width":1440,"height":700}); J("location.hash='criar'"); g.wait_for_timeout(200); J("scrollTo(0,600)"); g.wait_for_timeout(150); ok("8 em Divulgar, o botão de criar acompanha a rolagem",J("(()=>{const r=document.querySelector('.topo [data-a=gerar]').getBoundingClientRect();return r.top>=0&&r.bottom<140})()"))
    for m,cs in (("claro","light"),("escuro","dark")):
        for w,h in ((1440,900),(390,844)):
            g=abre(cs,w,h); achou={}; larga=[]
            for t in TELAS:
                g.evaluate("t=>{location.hash=t}",t); g.wait_for_timeout(80); r=g.evaluate(MEDE)
                if r: achou[t]=r
                if g.evaluate("document.documentElement.scrollWidth>innerWidth"): larga.append(t)
            for n,a in (("agente","A.abreAgente()"),("janela","A.abreAgente();A.recomeca()"),("conexões","J.close();S.aba='ia';location.hash='ajustes'"),("equipe","S.aba='equipe';render()"),("entrada","location.hash='inicio'")):
                g.evaluate("()=>{"+a+"}"); g.wait_for_timeout(80); r=g.evaluate(MEDE)
                if r: achou[n]=r
            ok(f"9 {m} {w}: texto com contraste de 4,5 em {len(TELAS)+5} telas",not achou,achou); ok(f"9 {m} {w}: nada estoura a largura",not larga,larga)
    ok("10 sem erro de página",not er,er); b.close()
print("falhas:",ruins); sys.exit(bool(ruins))
