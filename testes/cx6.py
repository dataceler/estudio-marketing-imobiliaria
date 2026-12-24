# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/cx6.py
# Tela Conexões no molde de um gerenciador de provedores: baixar o programa oficial, entrar pelo navegador,
# cancelar, usar a conta encontrada no computador, escolher a IA padrão e o modelo.
# Usa programas de mentira numa pasta temporária: não baixa nada e não mexe na sua conta.
# Precisa de Python com Playwright e do Chrome instalado.
import pathlib as _pl, tempfile as _tf, os, stat, shutil, subprocess, time, json, urllib.request
from playwright.sync_api import sync_playwright
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
CASA=_tf.mkdtemp(prefix="mkt-casa-")+"/"; PORTA="5197"; U=f"http://127.0.0.1:{PORTA}"
FALSO_CLAUDE='''#!/bin/sh
case "$*" in
 "--version") echo "9.9.9 (Claude Code)";;
 "auth status --json") if [ -f "$HOME/.logado-claude" ]; then echo '{"loggedIn":true,"authMethod":"claude.ai","email":"marketing@imobiliaria.example","subscriptionType":"max"}'; else echo '{"loggedIn":false}'; fi;;
 "auth login --claudeai") echo "Abrindo o navegador: https://claude.ai/oauth/authorize?redirect_uri=http%3A%2F%2Flocalhost%3A1234%2Fcallback&state=abc"; trap 'exit 1' TERM; while [ ! -f "$HOME/.aprova-claude" ]; do sleep 0.2; done; touch "$HOME/.logado-claude";;
 *) echo "$*" > "$HOME/args-claude.txt"; cat >/dev/null; echo '{"type":"result","is_error":false,"structured_output":{"frase":"Seja bem-vindo."},"modelUsage":{"falso":{}}}';;
esac
'''
FALSO_CODEX='''#!/bin/sh
case "$*" in
 "--version") echo "codex-cli 8.8.8";;
 "login status") if [ -f "$HOME/.logado-codex" ]; then echo "Logged in using ChatGPT"; else echo "Not logged in"; exit 1; fi;;
 "login") echo "https://evil.example/entrar"; trap 'exit 1' TERM; while [ ! -f "$HOME/.aprova-codex" ]; do sleep 0.2; done; touch "$HOME/.logado-codex";;
esac
'''
for n,t in [("falso-claude",FALSO_CLAUDE),("falso-codex",FALSO_CODEX)]:
    open(CASA+n,"w").write(t); os.chmod(CASA+n,0o755)
poe=lambda n,de: f'sleep 1.2; mkdir -p "$HOME/.local/bin" && cp "{CASA}{de}" "$HOME/.local/bin/{n}"'
amb={"HOME":CASA,"PATH":os.path.dirname(shutil.which("node"))+":/usr/bin:/bin","PORTA":PORTA,"MKT_BAIXA_CLAUDE":poe("claude","falso-claude"),
     "MKT_BAIXA_CHATGPT":f'sleep 0.6; if [ -f "$HOME/.deixa" ]; then {poe("codex","falso-codex")}; else exit 1; fi'}
falhas=[]
def ok(n,c,x=""):
    print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
    if not c: falhas.append(n)
pede=lambda cam,corpo,origem=U: urllib.request.urlopen(urllib.request.Request(U+cam,data=json.dumps(corpo).encode(),headers={"content-type":"application/json","origin":origem}))
est=lambda: json.load(urllib.request.urlopen(U+"/estado"))
sv=subprocess.Popen(["node",_RAIZ+"servidor.mjs"],cwd=_RAIZ,env=amb,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
try:
    time.sleep(1.2); e=est(); ok("0 computador limpo: nenhum programa instalado",not e["claude"]["instalado"] and not e["chatgpt"]["instalado"] and not e["claude"]["baixando"],e)
    try: pede("/baixar",{"ia":"claude"},"http://evil.example"); ok("0 baixar pedido por outro site é recusado",False)
    except Exception as x: ok("0 baixar pedido por outro site é recusado","403" in str(x),str(x))
    try: pede("/baixar",{"ia":"outra"}); ok("0 baixar de IA desconhecida é recusado",False)
    except Exception as x: ok("0 baixar de IA desconhecida é recusado","400" in str(x),str(x))
    ok("0 nada começou a baixar com os pedidos recusados",not est()["claude"]["baixando"])
    with sync_playwright() as p:
        b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
        g=b.new_page(viewport={"width":1440,"height":900}); g.on("pageerror",lambda x:er.append(str(x))); g.goto(U+"/?exemplo"); J=g.evaluate; w=lambda t=300:g.wait_for_timeout(t)
        W=lambda x,timeout=20000: g.wait_for_function("() => ("+x+")",timeout=timeout); tela=lambda: J("document.querySelector('#tela').innerText")
        W("gPronto",timeout=8000); J("S.aba='ia';location.hash='ajustes'"); w()
        t=tela(); ok("1 lista mostra as duas IAs como disponíveis",'Disponíveis' in t and t.count('Programa oficial não baixado')==2 and 'Conectadas' not in t,t[:400]); g.screenshot(path=_SAIDA+"cx6-1-lista.png")
        g.click("[data-a=iaVer][data-k=claude]"); w(); t=tela()
        ok("2 página do Claude: não conectado, com o botão Baixar",'Não conectado' in t and J("!!document.querySelector('[data-a=iaBaixa][data-k=claude]')") and 'Ainda não baixado' in t,t[:500]); g.screenshot(path=_SAIDA+"cx6-2-baixar.png")
        g.click("[data-a=iaBaixa][data-k=claude]"); w(200); t=tela(); ok("3 baixando: mostra o andamento e some o botão",'Baixando o programa' in t and J("!document.querySelector('[data-a=iaBaixa]')&&!!document.querySelector('.gira')"),t[:300]); g.screenshot(path=_SAIDA+"cx6-3-baixando.png")
        W("S.ia.ponte.claude.instalado&&!S.ia.ponte.claude.baixando"); w(300); t=tela()
        ok("3 baixou: aparece a versão e o botão Entrar",'Versão 9.9.9' in t and J("document.querySelector('[data-a=iaAssina][data-k=claude]').innerText")=='Entrar',t[:600])
        g.click("[data-a=iaAssina][data-k=claude]"); W("S.ia.ponte.claude.entrando"); w(2600); t=tela()
        ok("4 entrando: avisa para concluir no navegador, com Cancelar",'Conclua a entrada no navegador' in t and 'Esperando a entrada' in t and J("!!document.querySelector('[data-a=iaCancela]')"),t[:500])
        ok("4 mostra o endereço de entrada, só de site conhecido",J("document.querySelector('.pl a')?.href||''").startswith("https://claude.ai/oauth/authorize"),J("document.querySelector('.pl a')?.href")); g.screenshot(path=_SAIDA+"cx6-4-entrando.png")
        g.click("[data-a=iaCancela]"); w(500); e=est(); ok("5 cancelar encerra a entrada de verdade",not e["claude"]["entrando"] and not e["claude"]["assinatura"] and J("document.querySelector('[data-a=iaAssina][data-k=claude]').innerText")=='Entrar' and not J("S.con.claude"),e["claude"])
        g.click("[data-a=iaAssina][data-k=claude]"); W("S.ia.ponte.claude.entrando"); open(CASA+".aprova-claude","w").close()
        W("S.con.claude&&S.ia.modo.claude==='assinatura'"); w(300); t=tela()
        ok("6 entrou: conecta sozinho e mostra a conta e o plano",'Conectado pela assinatura' in t and 'marketing@imobiliaria.example · plano Max' in t and 'Parar de usar' in t,t[:600]); g.screenshot(path=_SAIDA+"cx6-6-conectado.png",full_page=True)
        g.select_option("[data-iaplano]","opus"); w(); g.click("[data-a=iaTesta][data-k=claude]"); W("S.ia.teste.claude&&!S.ia.teste.claude.rodando"); w(200)
        a=open(CASA+"args-claude.txt").read(); ok("7 teste real passa pelo programa, com o modelo escolhido",J("S.ia.teste.claude.ok") and '--model opus' in a and 'Funcionou' in tela(),(J("S.ia.teste.claude"),a[:200]))
        J("location.reload()"); W("typeof gPronto!=='undefined'&&gPronto",timeout=8000); ok("7 depois de recarregar continua conectado, com o modelo",J("S.con.claude&&S.ia.plMod==='opus'&&S.ia.ver===''"))
        J("S.aba='ia';location.hash='ajustes'"); w(); t=tela(); ok("8 lista: Claude em Conectadas com a conta embaixo do nome",'Conectadas' in t and 'marketing@imobiliaria.example' in t and 'Outras' in t,t[:400])
        g.click("[data-a=iaVer][data-k=chatgpt]"); w(); g.click("[data-a=iaBaixa][data-k=chatgpt]"); W("S.ia.ponte.chatgpt.erroBaixa"); w(300)
        ok("9 download que falha avisa e deixa tentar de novo",'Não deu para baixar o programa' in tela() and J("!!document.querySelector('[data-a=iaBaixa][data-k=chatgpt]')"),tela()[:400])
        open(CASA+".deixa","w").close(); open(CASA+".logado-codex","w").close(); g.click("[data-a=iaBaixa][data-k=chatgpt]"); W("S.ia.ponte.chatgpt.instalado&&!S.ia.ponte.chatgpt.baixando"); w(300); t=tela()
        ok("9 conta já aberta no computador aparece pronta para usar",'Já aberta neste computador' in t and J("document.querySelector('[data-a=iaAssina][data-k=chatgpt]').innerText")=='Usar' and 'Versão 8.8.8' in t,t[:600])
        g.click("[data-a=iaVer][data-k='']"); w(); t=tela(); ok("10 lista: ChatGPT em Encontradas neste computador",'Encontradas neste computador' in t and J("document.querySelector('.pl [data-a=iaAssina][data-k=chatgpt]').innerText")=='Usar',t[:400]); g.screenshot(path=_SAIDA+"cx6-10-encontrada.png")
        g.click(".pl [data-a=iaAssina][data-k=chatgpt]"); W("S.con.chatgpt"); w(300); t=tela()
        ok("10 um clique conecta a conta encontrada",J("S.ia.modo.chatgpt==='assinatura'") and 'Encontradas' not in t and 'IA padrão' in t and J("iaAtiva()")=='claude',t[:400])
        g.select_option("[data-iapad]","chatgpt"); w(); ok("11 IA padrão trocada vale para as peças",J("iaAtiva()==='chatgpt'&&qualIA()==='ChatGPT'&&localStorage.getItem('mkt.padrao')==='chatgpt'") and 'plano do ChatGPT' in J("fraseIA()"),J("fraseIA()")); g.screenshot(path=_SAIDA+"cx6-11-duas.png")
        g.click("[data-a=iaVer][data-k=claude]"); w(); ok("11 a outra IA oferece Tornar padrão",J("!!document.querySelector('[data-a=iaPadrao][data-k=claude]')")); g.click("[data-a=iaPadrao]"); w(); ok("11 Tornar padrão funciona",J("iaAtiva()==='claude'") and 'É a padrão' in tela())
        g.click("[data-a=desc][data-k=claude]"); w(); g.click("[data-a=iaVer][data-k='']"); w(); t=tela()
        ok("12 parar de usar não sai da conta do computador",J("!S.con.claude&&iaAtiva()==='chatgpt'") and est()["claude"]["assinatura"] and 'Encontradas neste computador' in t,t[:400])
        # endereço de entrada de site desconhecido nunca chega à tela
        J("S.ia.ver='chatgpt';render()"); w(); g.click("[data-a=desc][data-k=chatgpt]"); w(); os.remove(CASA+".logado-codex"); J("ponteEstado().then(render)"); w(5600); J("ponteEstado().then(render)"); w(400)
        g.click("[data-a=iaAssina][data-k=chatgpt]"); W("S.ia.ponte.chatgpt.entrando"); w(2500); ok("13 endereço de site desconhecido não vira link",J("!document.querySelector('.pl a')") and est()["chatgpt"]["link"] is None,est()["chatgpt"])
        g.click("[data-a=iaCancela]"); w(400)
        # primeiro acesso e celular
        J("S.ia.ver='';location.hash='inicio';S.ini=3;render()"); w(); ok("14 primeiro acesso usa a mesma lista",J("!!document.querySelector('.entrar .plista')") and 'Encontradas neste computador' in tela(),tela()[:300]); g.screenshot(path=_SAIDA+"cx6-14-inicio.png")
        g.set_viewport_size({"width":390,"height":844}); J("location.hash='ajustes';S.aba='ia';S.ia.ver='claude';render()"); w(400)
        ok("15 no celular nada estoura a largura",J("document.documentElement.scrollWidth<=window.innerWidth+1"),J("document.documentElement.scrollWidth")); g.screenshot(path=_SAIDA+"cx6-15-celular.png",full_page=True)
        ok("sem erro de JavaScript",not er,er); b.close()
finally:
    sv.terminate(); print("capturas em",_SAIDA); print(len(falhas),"falha(s)")
