# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/rv.py
# Precisa de Python com Playwright e do Chrome instalado.
import pathlib as _pl, tempfile as _tf, wave as _wv, math as _mt, struct as _st
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
def _trilha():
    c=_SAIDA+"trilha-teste.wav"; w=_wv.open(c,"wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050)
    w.writeframes(b"".join(_st.pack("<h",int(9000*_mt.sin(2*_mt.pi*330*n/22050))) for n in range(22050*20))); w.close(); return c
from playwright.sync_api import sync_playwright
U="file://"+_RAIZ+"estudio.html?exemplo"
SH=_SAIDA+""
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",timeout=15000); g=b.new_page(viewport={"width":1440,"height":900}); g.set_default_timeout(5000); er=[]; g.on("pageerror",lambda e:er.append(str(e))); g.goto(U)
    E=g.evaluate; T=lambda s:g.locator(s).first
    def ok(n,c,x=""): print(("ok  " if c else "FALHA ")+n,x if not c or x else "")
    def ir(h): E(f"location.hash='{h}'"); g.wait_for_timeout(140)
    # 1 marca e equipe
    ir("ajustes"); f=T("[data-marca=nome]"); f.fill(""); f.press_sequentially("Casa Nova Imóveis"); t=E("S.pecas.map(p=>p.texto).join('|')")
    ok("nome da marca não corrompe texto","Casa Nova Imóveis, CRECI-DF 00000 J" in t and "Águas Claras" in t and "Casa Nova ImóveisRE" not in t and E("S.pecas.every(passa)||S.pecas.filter(p=>!passa(p)).every(velha)"))
    f=T("[data-marca=creci]"); f.press("End"); f.press("Backspace"); f.press("Backspace"); f.press_sequentially(" J"); ok("CRECI editado segue presente",E("S.pecas.filter(p=>!velha(p)).every(passa)"),E("S.pecas.filter(p=>!passa(p)).map(p=>conferir(p).filter(c=>!c[0]).map(c=>c[2]))"))
    E("S.aba='equipe';render()"); f=T("[data-eq='0'][data-k=nome]"); f.fill(""); f.press_sequentially("Paula Lima Souza"); ok("nome do corretor",E("S.pecas.filter(p=>p.quem===0).every(p=>p.texto.includes('Paula Lima Souza, CRECI-DF 00001 F'))"))
    # 3 marca d'água
    g.goto(U); (g.evaluate("apagaTudo()"),g.reload()); ir("imoveis"); E("""(()=>{guarda();salvaIm({...lerTexto(EX),det:'Reformado, com varanda fechada e boa entrada de luz.'},EXF(true),{aut:true,quem:-1});const a=im(1);mudaPreco(a,865000);conta(a.id,`Preço atualizado para ${preco(a)}`);S.carteira.feito=true;render()})()"""); T("[data-a=lote]").click(); g.wait_for_timeout(150)
    ok("marca trava o que usa a foto",E("doIm(7).filter(p=>!passa(p)).map(p=>p.fmt).sort().join()")=="carrossel,video",E("doIm(7).map(p=>[p.fmt,passa(p)])"))
    ir("hoje"); ok("Hoje mostra a foto",'marca de outro site' in T("#tela").inner_text())
    ir("imovel/7"); g.locator("[data-a=foto]").nth(1).click(); T("[data-a=fotoTira]").click(); ok("remover a foto destrava",E("doIm(7).every(passa)"))
    # 4 agente
    for t in ["o sudoeste já foi vendido?","muda o preço do Sudoeste para 1.050"]: E(f"pedir('{t}')")
    ok("pergunta não vende e preço pede confirmação",E("im(3).sit")=="ativo" and E("im(3).preco")==1090000 and "1.050.000" in E("S.conversa.at(-1).t"),E("S.conversa.slice(-3).map(c=>c.t)"))
    E("A.abreAgente()"); T(".conversa [data-a=agConfirma]").click(); ok("confirmar aplica",E("im(3).preco")==1050000)
    E("pedir('vendi o apartamento de aguas claras')"); ok("vendi entende",E("im(1).sit")=="fechado"); n=E("S.pecas.length"); E("pedir('faz um video de aguas claras')"); ok("não cria oferta de imóvel vendido",E("S.pecas.length")==n,E("S.conversa.at(-1).t"))
    E("pedir('posta o taguatinga')"); ok("posta entende",E("S.pecas.length")>n or 'falta' in E("S.conversa.at(-1).t").lower(),E("S.conversa.at(-1).t"))
    # 5 desfazer coerente
    E("pedir('muda o preço do Guará para 2.000');pedir('faz um post do noroeste')"); ok("aviso de desfazer some quando outra ação entra",not E("document.querySelector('#aviso').classList.contains('on')"))
    E("S.aberta=false;render()")
    # 6 outra opção guarda edição
    ir("revisar"); E("S.rev=revisar().find(p=>p.fmt==='post').id;render()"); f=T("[data-peca=texto]"); f.fill(E("pc(S.rev).texto")+" Aceita permuta."); T("[data-a=opcao]").click(); ok("edição vai para versões",E("pc(S.rev).ant.some(v=>v.texto.includes('Aceita permuta'))"))
    T(".so-largo [data-a=ajuste]").click(); T("[data-a=ajustar][data-v=proximo]").click(); g.wait_for_timeout(80); ok("texto mais próximo muda na opção 2","Já pensou" in E("pc(S.rev).texto"),E("pc(S.rev).texto.slice(0,60)"))
    E("S.rev=revisar().find(p=>p.fmt==='texto').id;render()"); T(".so-largo [data-a=ajuste]").click(); ok("ajuste do portal só oferece o que funciona",g.locator("[data-a=ajustar]").count()==1); g.keyboard.press("Escape")
    # 8 ficha muda área
    ir("imovel/6"); T("[data-ficha=m]").fill("65"); ok("área nova desatualiza a peça",E("doIm(6).every(velha)") and 'área' in E("conferir(doIm(6)[0])[0][2]"),E("conferir(doIm(6)[0])[0]"))
    T("[data-ficha=bairro]").fill("Taguatinga Sul"); ok("título acompanha o bairro",T("#tit").inner_text()=="Apartamento, Taguatinga Sul")
    f=T("[data-ficha=preco]"); f.click(); E("document.querySelector('[data-ficha=preco]').setSelectionRange(2,2)"); g.keyboard.type("5"); ok("cursor no meio",f.input_value()=="4.250.000" or f.input_value()=="425.000.0", f.input_value()); f.press("Tab"); g.wait_for_timeout(100); g.keyboard.press("Escape"); g.wait_for_timeout(100); ok("Esc volta o preço",E("im(6).preco")==420000,E("im(6).preco"))
    ir("imoveis"); T("[data-a=novoIm]").click(); g.fill("#janela [name=bairro]","Asa Sul"); g.fill("#janela [name=preco]","R$ 650.000,00"); T("[data-f=novoIm] .bt.p").click(); g.wait_for_timeout(120); ok("preço com centavos",E("S.imoveis.at(-1).preco")==650000,E("S.imoveis.at(-1).preco"))
    # 13 corretor
    E("S.eu=0;location.hash='ajustes'"); g.wait_for_timeout(150); ok("corretor não vê marca nem equipe",g.locator("#tela [data-a=filtro][data-k=aba]").count()==1 and g.locator("[data-marca]").count()==0)
    E("location.hash='imovel/'+visiveis()[0].id"); g.wait_for_timeout(150); ok("corretor não troca quem atende",T("[data-ficha=quem]").is_disabled()); E("S.eu=-1;render()")
    # 14 e 16
    ok("vendido não pede refazer",E("doIm(1).every(p=>!velha(p))")); E("A.novoPreco({id:3})"); ok("refazer não derruba carteira no ar",E("noAr(im(3))"))
    print("erros",er)
    # capturas
    g.goto(U); (g.evaluate("apagaTudo()"),g.reload()); E("S.rev=1;location.hash='revisar'"); g.wait_for_timeout(200); E("pc(1).titulo='Vista livre e sol da manhã';render()"); g.wait_for_timeout(150); T("#pv").screenshot(path=SH+"c-video.png")
    E("document.documentElement.dataset.tema='escuro';location.hash='relatorio/3'"); g.wait_for_timeout(200); g.emulate_media(media="print"); g.screenshot(path=SH+"c-print.png"); g.emulate_media(media="screen"); E("document.documentElement.dataset.tema='claro'")
    m=b.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True); m.goto(U); m.evaluate("location.hash='imoveis'"); m.wait_for_timeout(200); m.screenshot(path=SH+"c-m-im.png")
    m.evaluate("S.criar.pv='texto';location.hash='criar'"); m.wait_for_timeout(200); m.screenshot(path=SH+"c-m-criar.png"); print("prévia texto altura",m.evaluate("document.querySelector('#pv').getBoundingClientRect().height"))
    m.evaluate("S.eu=0;location.hash='revisar'"); m.wait_for_timeout(200); m.screenshot(path=SH+"c-m-rev.png"); m.evaluate("S.eu=-1;S.aberta=true;location.hash='hoje'"); m.wait_for_timeout(200); m.screenshot(path=SH+"c-m-ag.png")
    for h in ["hoje","imoveis","imovel/3","criar","revisar","material","relatorio/3","ajustes","inicio"]:
        m.evaluate(f"S.aberta=false;location.hash='{h}'"); m.wait_for_timeout(120); o=m.evaluate("document.documentElement.scrollWidth-innerWidth")
        if o: print("sobra",h,o)
    b.close()
