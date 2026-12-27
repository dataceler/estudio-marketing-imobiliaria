# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/fl.py
# Precisa de Python com Playwright e do Chrome instalado.
import pathlib as _pl, tempfile as _tf, wave as _wv, math as _mt, struct as _st
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
def _trilha():
    c=_SAIDA+"trilha-teste.wav"; w=_wv.open(c,"wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050)
    w.writeframes(b"".join(_st.pack("<h",int(9000*_mt.sin(2*_mt.pi*330*n/22050))) for n in range(22050*20))); w.close(); return c
from playwright.sync_api import sync_playwright
U="file://"+_RAIZ+"estudio.html?exemplo"
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",timeout=15000); g=b.new_page(viewport={"width":1440,"height":900}); g.set_default_timeout(5000); er=[]; g.on("pageerror",lambda e:er.append(str(e))); g.goto(U)
    E=g.evaluate; T=lambda s:g.locator(s).first
    def ok(n,c,x=""): print(("ok  " if c else "FALHA ")+n,x if not c or x else "")
    # matriz de textos
    r=E("""(()=>{const F=[];for(const i of S.imoveis.filter(i=>!falta(i).length))for(const f of Object.keys(FMT))for(const m of Object.keys(MOM))if(!(f==='texto'&&['reservado','fechado','visita'].includes(m)))for(const q of [-1,0])for(let op=0;op<3;op++){const p=nova(i.id,f,{mom:m,quem:q,data:'sábado, das 10h às 13h'});p.op=op;refaz(p);const c=conferir(p).filter(x=>!x[0]).map(x=>x[2]);if(c.length)F.push([i.cod,f,m,op,c.join('|'),p.texto.slice(0,80)]);S.pecas.pop();S.prox--}return F})()""")
    ok("todo texto gerado passa na conferência",len(r)==0,r[:4])
    ok("texto de portal sem telefone",E("!/9\\d{4}-\\d{4}/.test(legenda(im(1),im(1).dest,{fmt:'texto'}))"))
    ok("título inicial",T("h1").inner_text().startswith("Apartamento, Sudoeste está no ar"))
    # desfazer
    g.evaluate("location.hash='revisar'"); g.wait_for_timeout(150); n0=E("revisar().length"); T("#tela [data-a=aprovar]").click(); ok("aprovar tira da fila",E("revisar().length")==n0-1); T("#aviso [data-a=desfaz]").click(); ok("desfazer devolve",E("revisar().length")==n0)
    T("#tela [data-a=recusar]").click(); g.evaluate("S.fMat='recusada';location.hash='material'"); g.wait_for_timeout(150); ok("recusada aparece",g.locator("[data-a=restaurar]").count()==1); T("[data-a=restaurar]").click(); ok("restaurar",E("revisar().length")==n0)
    # foco
    g.evaluate("location.hash='imoveis'"); g.wait_for_timeout(150); T("[data-a=filtro][data-v=falta]").focus(); g.keyboard.press("Enter"); g.wait_for_timeout(80); ok("foco fica no filtro",E("document.activeElement.dataset.v")=="falta")
    g.keyboard.press("Tab"); g.fill("[data-busca]","guara"); ok("busca filtra",g.locator("#lista a.lin").count()==1 and E("document.activeElement.hasAttribute('data-busca')")); g.fill("[data-busca]",""); E("S.fIm='todos'")
    # carteira muda
    E("""(()=>{guarda();salvaIm({...lerTexto(EX),det:'Reformado, com varanda fechada e boa entrada de luz.'},EXF(true),{aut:true,quem:-1});const a=im(1);mudaPreco(a,865000);conta(a.id,`Preço atualizado para ${preco(a)}`);S.carteira.feito=true;render()})()"""); g.wait_for_timeout(100); ok("um imóvel novo e um preço mudado",E("S.imoveis.length")==7 and E("im(1).preco")==865000, E("[S.imoveis.length,im(1).preco]"))
    E("nova(7,'carrossel');nova(7,'texto')"); ok("marca d'água trava carrossel e libera texto",E("S.pecas.slice(-2).map(passa).join()")=="false,true"); E("S.pecas.splice(-2);S.prox-=2")
    g.evaluate("location.hash='imovel/7'"); g.wait_for_timeout(150); g.locator("[data-a=foto]").nth(1).click(); T("[data-a=fotoTira]").click(); ok("remover foto",E("im(7).fotos.length")==3 and E("!im(7).fotos.some(fotoRuim)"))
    # preço com máscara e confirmação
    f=T("[data-ficha=preco]"); f.fill("500000"); ok("máscara",f.input_value()=="500.000" and E("im(7).preco")==500000, f.input_value()); f.press("Tab"); g.wait_for_timeout(100); ok("confirma mudança grande",g.locator("[data-a=precoVolta]").count()==1); T("[data-a=precoVolta]").click(); ok("volta preço",E("im(7).preco")==980000)
    ok("registro de visita saiu da ficha",E("!document.querySelector('[data-a=visita]')"))
    g.fill("[data-dono=nome]","Maria Souza"); ok("proprietário",E("im(7).dono.nome")=="Maria Souza")
    # lote
    g.evaluate("location.hash='imoveis'"); g.wait_for_timeout(150); n=E("parados().length"); q=E("S.pecas.length"); T("[data-a=lote]").click(); g.wait_for_timeout(150); ok("lote",E("S.pecas.length")==q+5*n and E("location.hash")=="#revisar",[n])
    T("[data-a=aprovarPassou]").click(); ok("aprovar as que passaram",E("revisar().every(p=>!passa(p))"),E("revisar().map(p=>[p.im,p.fmt,conferir(p).filter(c=>!c[0]).map(c=>c[2])])"))
    # preço antigo refeito
    g.evaluate("location.hash='hoje'"); g.wait_for_timeout(150); T("[data-a=novoPreco]").click(); g.wait_for_timeout(150); ok("refazer cria versão",E("pc(S.rev).ver")==2 and E("pc(S.rev).ant.length")==1); T("[data-a=opcao]").click() if g.locator("[data-a=opcao]").count() else None
    T("[data-a=versoes]").click(); T("[data-a=voltaVersao]").click(); ok("voltar versão",E("pc(S.rev).ver")==3)
    # agente
    for t in ["Muda o preço do Guará para 1.950","marca o Noroeste como alugado","faz um vídeo do Taguatinga","o que eu resolvo primeiro?","relatório do Sudoeste","bom dia"]: E(f"pedir('{t}')")
    ok("agente",E("im(4).preco")==1950 and E("im(2).sit")=="fechado", E("S.conversa.filter(c=>c.q=='ia').map(c=>c.t.slice(0,70))"))
    print("   ",E("S.conversa.filter(c=>c.q=='ia').map(c=>c.t.slice(0,90)+(c.bt?' ['+c.bt[0]+']':''))"))
    # papéis
    E("S.eu=0;location.hash='revisar';render()"); g.wait_for_timeout(150); ok("corretor vê só os dele",E("visiveis().every(i=>i.quem===0)") and g.locator("#tela [data-a=aprovar]").count()==0, E("[visiveis().length,revisar().length]"))
    if g.locator("#tela .so-largo [data-a=mandar]").count(): T("#tela .so-largo [data-a=mandar]").click(); ok("mandar para aprovação",E("S.pecas.some(p=>p.env)"))
    E("S.eu=-1;render()")
    print("erros",er); b.close()
