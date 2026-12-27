# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/u6.py
# Precisa de Python com Playwright e do Chrome instalado.
import pathlib as _pl, tempfile as _tf, wave as _wv, math as _mt, struct as _st
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
def _trilha():
    c=_SAIDA+"trilha-teste.wav"; w=_wv.open(c,"wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050)
    w.writeframes(b"".join(_st.pack("<h",int(9000*_mt.sin(2*_mt.pi*330*n/22050))) for n in range(22050*20))); w.close(); return c
from playwright.sync_api import sync_playwright
U="file://"+_RAIZ+"estudio.html?exemplo"
ok=lambda n,c,x="":print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
    cx=b.new_context(viewport={"width":1440,"height":900}); g=cx.new_page(); g.on("pageerror",lambda e:er.append(str(e))); g.goto(U+"#ajustes"); J=g.evaluate; w=lambda t=350:g.wait_for_timeout(t)
    g.wait_for_function("()=>gPronto",timeout=8000); w()
    ok("1 sem senha: modo de exemplo, com a troca livre",J("!temSenhas()&&!!document.querySelector('[data-eu]')&&!!document.querySelector('[data-a=senhaDe][data-k=\"-1\"]')"))
    g.click("[data-a=senhaDe][data-k='-1']"); w(); g.fill("#janela [name=nome]","Marta Dias"); g.fill("#janela [name=s1]","segredo1"); g.fill("#janela [name=s2]","outra123"); g.click("#janela button.p"); w()
    ok("2 senhas diferentes são recusadas",'não são iguais' in J("document.querySelector('#senErro').innerText"))
    g.fill("#janela [name=s2]","segredo1"); g.click("#janela button.p"); g.wait_for_function("()=>!document.querySelector('#janela').open",timeout=8000); w()
    ok("2 senha criada e já entrou como quem administra",J("temSenhas()&&S.eu===-1&&!S.tranca") and 'Você entrou como Marta Dias' in J("document.querySelector('#tela').innerText"))
    ok("2 a senha não fica guardada em texto",'segredo1' not in J("JSON.stringify(S)") and J("S.dono.emb.length>70&&S.dono.voltas===600000&&cifrado()"))
    ok("2 a troca livre some",J("!document.querySelector('[data-eu]')"))
    J("S.aba='equipe';render()"); w(); g.click("[data-a=senhaDe][data-k='0']"); w(); g.fill("#janela [name=s1]","paula123"); g.fill("#janela [name=s2]","paula123"); g.click("#janela button.p"); g.wait_for_function("()=>!document.querySelector('#janela').open",timeout=8000); w()
    ok("3 quem administra cria a senha da corretora",J("!!S.equipe[0].senha&&!S.equipe[1].senha"))
    w(1000); g.reload(); g.wait_for_function("()=>gPronto",timeout=8000); w(); ok("4 arquivo aberto sem o programa local: recarregar pede a senha",J("S.tranca&&!!gFechado"))
    g.fill("[name=senha]","segredo1"); g.click("form[data-f=entrar] button.p"); g.wait_for_function("()=>!S.tranca",timeout=8000); w(); ok("4 com a senha certa, os dados voltam",J("S.eu===-1&&S.imoveis.length>0&&S.dono.nome==='Marta Dias'"))
    J("location.hash='ajustes'"); w(); J("S.aba='marca';render()"); w(); g.click("[data-a=sair]"); g.wait_for_timeout(500); g.wait_for_function("()=>typeof gPronto!=='undefined'&&gPronto&&S.tranca",timeout=8000); w()
    ok("5 sair mostra a tela de entrada e esconde o menu",J("S.tranca&&!!document.querySelector('form[data-f=entrar]')&&document.body.classList.contains('sem')"))
    ok("5 só aparece quem tem senha",J("[...document.querySelectorAll('[name=quem] option')].map(o=>o.textContent)")==['Marta Dias (marketing)','Paula Lima'],J("[...document.querySelectorAll('[name=quem] option')].map(o=>o.textContent)"))
    J("location.hash='imoveis'"); w(); ok("5 trocar o endereço não passa da entrada",J("!!document.querySelector('form[data-f=entrar]')"))
    g.select_option("[name=quem]","0"); g.fill("[name=senha]","errada"); g.click("form[data-f=entrar] button.p"); w(1500); ok("6 senha errada não entra",J("S.tranca") and 'Senha errada' in J("document.querySelector('#entErro').innerText"))
    g.fill("[name=senha]","paula123"); g.click("form[data-f=entrar] button.p"); g.wait_for_function("()=>!S.tranca",timeout=8000); w()
    ok("6 a corretora entra e vê só o que é dela",J("S.eu===0") and J("visiveis().every(i=>i.quem===0)") and J("!document.querySelector('form[data-f=entrar]')"))
    J("location.hash='ajustes'"); w(); ok("6 corretora não vê marca nem equipe",J("[...document.querySelectorAll('.abas button')].map(b=>b.textContent).join()").find('Equipe')<0 and J("!document.querySelector('[data-eu]')"))
    g2=cx.new_page(); g2.goto(U); g2.wait_for_function("()=>gPronto",timeout=8000); g2.wait_for_timeout(400); ok("7 aba nova pede a senha",g2.evaluate("S.tranca&&!!document.querySelector('form[data-f=entrar]')"))
    print("erros",er); b.close()
