# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/cx6.py
# Aba Conexões no molde de um gerenciador de provedores: baixar o programa oficial, entrar pelo navegador, cancelar,
# várias contas por IA, anéis com o limite usado, rodízio quando a conta chega no limite, IA padrão e modelo.
# Usa programas de mentira numa pasta temporária: não baixa nada e não mexe na sua conta.
# Precisa de Python com Playwright e do Chrome instalado.
from entrada import ENTRADA, ABRE, espera
import pathlib as _pl, tempfile as _tf, os, shutil, subprocess, time, json, urllib.request
from playwright.sync_api import sync_playwright
_RAIZ=str(_pl.Path(__file__).resolve().parent.parent)+"/"
_SAIDA=_tf.mkdtemp(prefix="mkt-testes-")+"/"
CASA=_tf.mkdtemp(prefix="mkt-casa-")+"/"; DADOS=CASA+"estudio/"; PORTA="5197"; U=f"http://127.0.0.1:{PORTA}"
FALSO_CLAUDE=r'''#!/bin/sh
D="${CLAUDE_CONFIG_DIR:-$HOME/.padrao-claude}"
case "$*" in
 "--version") echo "9.9.9 (Claude Code)";;
 "auth status --json") if [ -f "$D/logado" ]; then echo "{\"loggedIn\":true,\"authMethod\":\"claude.ai\",\"email\":\"$(cat "$D/logado")\",\"subscriptionType\":\"max\"}"; else echo '{"loggedIn":false}'; fi;;
 "auth login --claudeai"*) echo "$*" > "$HOME/login-claude.txt"; echo "Abrindo o navegador: https://claude.ai/oauth/authorize?redirect_uri=http%3A%2F%2Flocalhost%3A1234%2Fcallback&state=abc"; trap 'exit 1' TERM
   while [ ! -f "$HOME/.aprova-claude" ]; do sleep 0.2; done; mkdir -p "$D"; cat "$HOME/.aprova-claude" > "$D/logado"; rm "$HOME/.aprova-claude";;
 "auth logout") rm -f "$D/logado"; echo "$D" >> "$HOME/saiu-claude.txt";;
 *) case "$*" in *haiku*) sleep 1.5;; *) echo "$*" > "$HOME/args-claude.txt";; esac; echo "$D" >> "$HOME/usou-claude.txt"; cat >/dev/null; L="0.10 0.02 allowed"; [ -f "$D/limite" ] && L="$(cat "$D/limite")"; set -- $L
   echo "{\"type\":\"rate_limit_event\",\"rate_limit_info\":{\"status\":\"$3\",\"resetsAt\":4102444800,\"rateLimitType\":\"five_hour\",\"unifiedWindows\":{\"five_hour\":{\"utilization\":$1,\"resetsAt\":4102444800},\"seven_day\":{\"utilization\":$2,\"resetsAt\":4102444800}}}}"
   if [ "$3" = "rejected" ]; then echo '{"type":"result","is_error":true,"result":"You have hit your limit"}'; else echo '{"type":"result","is_error":false,"structured_output":{"frase":"Seja bem-vindo."},"result":"ok","modelUsage":{"falso":{}}}'; fi;;
esac
'''
FALSO_CODEX=r'''#!/bin/sh
D="${CODEX_HOME:-$HOME/.padrao-codex}"
case "$1 $2" in
 "--version ") echo "codex-cli 8.8.8";;
 "login status") if [ -f "$D/logado" ]; then echo "Logged in using ChatGPT"; else echo "Not logged in"; exit 1; fi;;
 "login ") echo "https://evil.example/entrar"; trap 'exit 1' TERM; while [ ! -f "$HOME/.aprova-codex" ]; do sleep 0.2; done; mkdir -p "$D"; cat "$HOME/.aprova-codex" > "$D/logado"; rm "$HOME/.aprova-codex";;
 "logout ") rm -f "$D/logado";;
 "app-server ") L="30 7"; [ -f "$D/limite" ] && L="$(cat "$D/limite")"; set -- $L
   while IFS= read -r l; do id=$(printf '%s' "$l" | sed -n 's/.*"id":\([0-9]*\).*/\1/p'); [ -z "$id" ] && continue
    case "$l" in
     *'"initialize"'*) echo "{\"id\":$id,\"result\":{}}";;
     *account/read*) echo "{\"id\":$id,\"result\":{\"account\":{\"type\":\"chatgpt\",\"email\":\"$(cat "$D/logado")\",\"planType\":\"plus\"},\"requiresOpenaiAuth\":true}}";;
     *rateLimits*) echo "{\"id\":$id,\"result\":{\"rateLimits\":{\"primary\":{\"usedPercent\":$1,\"windowDurationMins\":300,\"resetsAt\":4102444800},\"secondary\":{\"usedPercent\":$2,\"windowDurationMins\":10080,\"resetsAt\":4102444800},\"rateLimitReachedType\":null}}}";;
    esac; done;;
 "exec "*) echo "$D" >> "$HOME/usou-codex.txt"; cat >/dev/null; while [ $# -gt 0 ]; do [ "$1" = "-o" ] && S="$2"; shift; done; echo '{"frase":"Olá do ChatGPT."}' > "$S";;
esac
'''
for n,t in [("falso-claude",FALSO_CLAUDE),("falso-codex",FALSO_CODEX)]:
    open(CASA+n,"w").write(t); os.chmod(CASA+n,0o755)
COPIA=DADOS+"programas/codex/bin"
amb={"HOME":CASA,"PATH":os.path.dirname(shutil.which("node"))+":/usr/bin:/bin","PORTA":PORTA,"MKT_ENTRADA":ENTRADA,"MKT_DADOS":DADOS,
     "MKT_BAIXA_CLAUDE":f'sleep 1.2; mkdir -p "$HOME/.local/bin" && cp "{CASA}falso-claude" "$HOME/.local/bin/claude"',
     "MKT_BAIXA_CHATGPT":f'sleep 0.6; if [ -f "$HOME/.deixa" ]; then mkdir -p "{COPIA}" && cp "{CASA}falso-codex" "{COPIA}/codex"; else exit 1; fi'}
falhas=[]
def ok(n,c,x=""):
    print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
    if not c: falhas.append(n)
def pede(cam,corpo,origem=U): return urllib.request.urlopen(urllib.request.Request(U+cam,data=json.dumps(corpo).encode(),headers={"content-type":"application/json","origin":origem}))
def recusa(n,cam,corpo,cod,origem=U):
    try: pede(cam,corpo,origem); ok(n,False)
    except Exception as x: ok(n,str(cod) in str(x),str(x))
est=lambda: json.load(urllib.request.urlopen(U+"/estado"))
liga=lambda: subprocess.Popen(["node",_RAIZ+"servidor.mjs"],cwd=_RAIZ,env=amb,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
aprova=lambda ia,email: open(CASA+".aprova-"+ia,"w").write(email)
sv=liga()
try:
    espera(PORTA); e=est(); ok("0 computador limpo: nenhum programa e nenhuma conta",not e["claude"]["instalado"] and not e["chatgpt"]["instalado"] and e["claude"]["contas"]==[],e)
    recusa("0 baixar pedido por outro site é recusado","/baixar",{"ia":"claude"},403,"http://evil.example"); recusa("0 baixar de IA desconhecida é recusado","/baixar",{"ia":"outra"},400)
    recusa("0 conta nova pedida por outro site é recusada","/conta/nova",{"ia":"claude"},403,"http://evil.example"); recusa("0 limite de conta desconhecida é recusado","/limite",{"ia":"claude","conta":"../x"},400)
    recusa("0 o estúdio não sai da conta do computador","/conta/sai",{"ia":"claude","conta":"computador"},400); ok("0 nada começou com os pedidos recusados",not est()["claude"]["baixando"] and not os.path.exists(DADOS+"contas"))
    with sync_playwright() as p:
        b=p.chromium.launch(channel="chrome",timeout=15000); er=[]
        g=b.new_page(viewport={"width":1440,"height":900}); g.on("pageerror",lambda x:er.append(str(x))); g.goto(U+ABRE); J=g.evaluate; w=lambda t=300:g.wait_for_timeout(t)
        W=lambda x,timeout=20000: g.wait_for_function("() => ("+x+")",timeout=timeout); tela=lambda: J("document.querySelector('#tela').innerText"); aviso=lambda: J("document.querySelector('#aviso').innerText")
        W("gPronto",timeout=8000); J("S.aba='ia';location.hash='ajustes'"); w()
        t=tela(); ok("1 lista mostra as duas IAs como disponíveis",'Disponíveis' in t and t.count('Programa oficial não baixado')==2 and 'Conectadas' not in t,t[:400])
        g.click("[data-a=iaVer][data-k=claude]"); w(); t=tela(); ok("2 página do Claude: não conectado, com o botão Baixar",'Não conectado' in t and J("!!document.querySelector('[data-a=iaBaixa][data-k=claude]')") and 'Ainda não baixado' in t,t[:500])
        g.click("[data-a=iaBaixa][data-k=claude]"); w(200); ok("3 baixando: mostra o andamento e some o botão",'Baixando o programa' in tela() and J("!document.querySelector('[data-a=iaBaixa]')&&!!document.querySelector('.gira')"))
        W("S.ia.ponte.claude.instalado&&!S.ia.ponte.claude.baixando"); w(300); t=tela(); ok("3 baixou: aparece a versão e o botão Entrar",'Versão 9.9.9' in t and J("document.querySelector('[data-a=iaAssina][data-k=claude]').innerText")=='Entrar',t[:600])
        g.click("[data-a=iaAssina][data-k=claude]"); W("S.ia.ponte.claude.entrando"); w(2600); t=tela()
        ok("4 entrando: avisa para concluir no navegador, com Cancelar",'Conclua a entrada no navegador' in t and 'Esperando a entrada' in t and J("!!document.querySelector('[data-a=iaCancela]')"),t[:500])
        ok("4 mostra o endereço de entrada, só de site conhecido",(J("document.querySelector('.pl a')?.href")or"").startswith("https://claude.ai/oauth/authorize"))
        g.click("[data-a=iaCancela]"); w(500); e=est(); ok("5 cancelar encerra a entrada de verdade",not e["claude"]["entrando"] and not e["claude"]["assinatura"] and J("document.querySelector('[data-a=iaAssina][data-k=claude]').innerText")=='Entrar' and not J("S.con.claude"),e["claude"])
        g.click("[data-a=iaAssina][data-k=claude]"); W("S.ia.ponte.claude.entrando"); aprova("claude","marketing@imobiliaria.example")
        W("S.con.claude&&S.ia.modo.claude==='assinatura'"); W("!S.ia.medindo&&!!contaEmUso('claude')?.limite"); w(300); t=tela()
        ok("6 entrou: conecta sozinho e mostra a conta e o plano",'Conectado pela assinatura' in t and 'marketing@imobiliaria.example · plano Max' in t and 'Parar de usar' in t and 'Em uso' in t,t[:600])
        ok("6 o limite é medido logo e aparece na conta",'5 horas: 10%' in t and 'semana: 2%' in t and J("document.querySelectorAll('.prov .anel circle[stroke-dasharray]').length")>=2,t[:600])
        ok("6 anel de uso na barra lateral leva à página da IA",J("document.querySelectorAll('.aneis .anel-b').length")==1 and '10%' in J("document.querySelector('.aneis').innerText") and '5 horas: 10%' in J("document.querySelector('.aneis .anel').getAttribute('aria-label')")); g.screenshot(path=_SAIDA+"cx6-6-conectado.png",full_page=True)
        g.select_option("[data-iaplano]","opus"); w(); g.click("[data-a=iaTesta][data-k=claude]"); W("S.ia.teste.claude&&!S.ia.teste.claude.rodando"); w(200)
        a=open(CASA+"args-claude.txt").read(); ok("7 teste real passa pelo programa, com o modelo escolhido",J("S.ia.teste.claude.ok") and '--model opus' in a and 'Funcionou' in tela(),(J("S.ia.teste.claude"),a[:200]))
        J("iaMede('claude','computador')"); w(150); g.click("[data-a=iaTesta][data-k=claude]"); W("S.ia.teste.claude&&!S.ia.teste.claude.rodando"); ok("7 medir o limite não segura um pedido de verdade",J("S.ia.teste.claude.ok"),J("S.ia.teste.claude")); W("!S.ia.medindo")
        # várias contas
        ok("8 com uma conta: oferece Adicionar conta e ainda não mostra o rodízio",J("!!document.querySelector('[data-a=iaNova][data-k=claude]')&&!document.querySelector('[data-iarev]')"))
        g.click("[data-a=iaNova][data-k=claude]"); w(); g.fill("#janela [name=email]","outra@imobiliaria.example"); g.click("#janela button.p"); W("S.ia.ponte.claude.entrando&&S.ia.ponte.claude.contas.length===2"); w(2400)
        ok("8 conta nova: abre a entrada numa pasta só dela, com o e-mail preenchido",'--email outra@imobiliaria.example' in open(CASA+"login-claude.txt").read() and os.path.isdir(DADOS+"contas/claude/c2") and tela().count('Conclua a entrada no navegador')==1,open(CASA+"login-claude.txt").read())
        g.click("[data-a=iaCancela]"); w(600); ok("8 cancelar a conta nova tira a pasta e a linha",len(est()["claude"]["contas"])==1 and not os.path.exists(DADOS+"contas/claude/c2"),est()["claude"]["contas"])
        g.click("[data-a=iaNova][data-k=claude]"); w(); g.click("#janela button.p"); W("S.ia.ponte.claude.entrando"); aprova("claude","marketing@imobiliaria.example"); W("/já estava na lista/.test(document.querySelector('#aviso').innerText)"); w(300)
        ok("9 a mesma conta duas vezes não entra na lista",len(est()["claude"]["contas"])==1 and not os.path.exists(DADOS+"contas/claude/c2"),est()["claude"]["contas"])
        g.click("[data-a=iaNova][data-k=claude]"); w(); g.click("#janela button.p"); W("S.ia.ponte.claude.entrando"); aprova("claude","corretor@imobiliaria.example"); W("S.ia.ponte.claude.contas.filter(c=>c.logada).length===2&&!S.ia.ponte.claude.entrando"); W("!S.ia.medindo&&S.ia.ponte.claude.contas.every(c=>c.limite)"); w(400); t=tela()
        ok("10 segunda conta adicionada, a primeira continua em uso",'corretor@imobiliaria.example · plano Max' in t and J("contaEmUso('claude').conta")=="marketing@imobiliaria.example" and t.count('Em uso')==1 and J("document.querySelectorAll('[data-a=iaSai]').length")==1,t[:700])
        ok("10 cada conta com o seu anel e o rodízio aparece desligado",J("document.querySelectorAll('.plista .anel').length")==2 and J("document.querySelector('[data-iarev=claude]').checked")==False); g.screenshot(path=_SAIDA+"cx6-10-duas-contas.png",full_page=True)
        sv.terminate(); sv.wait(); sv=liga(); espera(PORTA); e=est(); ok("11 depois de reabrir o programa as contas e os limites continuam",[c["conta"] for c in e["claude"]["contas"]]==["marketing@imobiliaria.example","corretor@imobiliaria.example"] and all(c["limite"] for c in e["claude"]["contas"]),e["claude"]["contas"])
        # rodízio
        os.makedirs(CASA+".padrao-claude",exist_ok=True); open(CASA+".padrao-claude/limite","w").write("1 0.5 rejected")
        g.click("[data-a=iaTesta][data-k=claude]"); W("S.ia.teste.claude&&!S.ia.teste.claude.rodando"); w(300)
        ok("12 sem rodízio: a conta no limite avisa e não troca",not J("S.ia.teste.claude.ok") and 'chegou no limite do plano' in J("S.ia.teste.claude.txt") and J("contaEmUso('claude').id")=="computador",J("S.ia.teste.claude"))
        J("ponteEstado().then(render)"); w(700); ok("12 a conta no limite mostra quando volta e o anel fica cheio",'Chegou no limite do plano. Volta às' in tela(),tela()[:700])
        g.click("[data-iarev=claude]"); w(); g.click("[data-a=iaTesta][data-k=claude]"); W("S.ia.teste.claude&&!S.ia.teste.claude.rodando"); w(300); u=open(CASA+"usou-claude.txt").read().strip().split("\n")
        ok("13 com rodízio: passa para a conta livre e avisa",J("S.ia.teste.claude.ok") and u[-1].endswith("contas/claude/c2") and J("S.ia.qual.claude")=="c2" and J("localStorage.getItem('mkt.revezar.claude')")=="1",(J("S.ia.teste.claude"),u[-2:]))
        J("ponteEstado().then(render)"); w(700); t=tela(); ok("13 a conta em uso agora é a segunda",J("contaEmUso('claude').conta")=="corretor@imobiliaria.example" and t.count('Em uso')==1,t[:600]); g.screenshot(path=_SAIDA+"cx6-13-rodizio.png",full_page=True)
        open(DADOS+"contas/claude/c2/limite","w").write("1 1 rejected"); g.click("[data-a=iaTesta][data-k=claude]"); W("S.ia.teste.claude&&!S.ia.teste.claude.rodando"); w(300)
        ok("14 todas no limite: diz isso e quando volta",not J("S.ia.teste.claude.ok") and 'Todas as contas chegaram no limite do plano' in J("S.ia.teste.claude.txt") and 'Volta às' in J("S.ia.teste.claude.txt"),J("S.ia.teste.claude"))
        os.remove(CASA+".padrao-claude/limite"); os.remove(DADOS+"contas/claude/c2/limite"); sv.terminate(); sv.wait(); sv=liga(); espera(PORTA); J("ponteEstado().then(render)"); w(900)
        g.click("[data-a=iaAssina][data-c=computador]"); w(600); ok("15 Usar troca a conta em uso",J("S.ia.qual.claude")=="computador" and J("localStorage.getItem('mkt.conta.claude')")=="computador")
        g.click("[data-a=iaSai][data-c=c2]"); w(900); e=est(); ok("16 Sair tira a conta: sai pelo programa oficial e apaga a pasta",len(e["claude"]["contas"])==1 and not os.path.exists(DADOS+"contas/claude/c2") and open(CASA+"saiu-claude.txt").read().strip().endswith("contas/claude/c2") and J("!document.querySelector('[data-iarev]')"),e["claude"]["contas"])
        J("location.reload()"); W("typeof gPronto!=='undefined'&&gPronto",timeout=8000); ok("16 depois de recarregar continua conectado, com o modelo",J("S.con.claude&&S.ia.plMod==='opus'&&S.ia.ver===''&&S.ia.qual.claude==='computador'"))
        # ChatGPT: cópia própria do programa, e-mail e limite perguntados ao programa
        J("S.aba='ia';location.hash='ajustes'"); w(); g.click("[data-a=iaVer][data-k=chatgpt]"); w(); g.click("[data-a=iaBaixa][data-k=chatgpt]"); W("S.ia.ponte.chatgpt.erroBaixa"); w(300)
        ok("17 download que falha avisa e deixa tentar de novo",'Não deu para baixar o programa' in tela() and J("!!document.querySelector('[data-a=iaBaixa][data-k=chatgpt]')"),tela()[:400])
        open(CASA+".deixa","w").close(); os.makedirs(CASA+".padrao-codex",exist_ok=True); open(CASA+".padrao-codex/logado","w").write("gpt@imobiliaria.example"); g.click("[data-a=iaBaixa][data-k=chatgpt]"); W("S.ia.ponte.chatgpt.instalado&&!S.ia.ponte.chatgpt.baixando"); w(400); t=tela()
        ok("17 a cópia baixada fica na pasta do estúdio",'Versão 8.8.8, cópia do estúdio' in t and os.path.exists(COPIA+"/codex") and not os.path.exists(CASA+".local/bin/codex"),t[:700])
        ok("18 ChatGPT: e-mail, plano e limite vêm do programa oficial",'gpt@imobiliaria.example · plano Plus' in t and 'Já aberta neste computador' in t and '5 horas: 30%' in t and 'semana: 7%' in t,t[:700])
        g.click("[data-a=iaVer][data-k='']"); w(); t=tela(); ok("19 lista: ChatGPT em Encontradas neste computador, com o e-mail",'Encontradas neste computador' in t and 'gpt@imobiliaria.example' in t and J("document.querySelector('.pl [data-a=iaAssina][data-k=chatgpt]').innerText")=='Usar',t[:400])
        g.click(".pl [data-a=iaAssina][data-k=chatgpt]"); W("S.con.chatgpt"); w(300); t=tela()
        ok("19 um clique conecta a conta encontrada",J("S.ia.modo.chatgpt==='assinatura'") and 'Encontradas' not in t and 'IA padrão' in t and J("iaAtiva()")=='claude' and J("document.querySelectorAll('.aneis .anel-b').length")==2,t[:400]); g.screenshot(path=_SAIDA+"cx6-19-lista.png")
        g.select_option("[data-iapad]","chatgpt"); w(); ok("20 IA padrão trocada vale para as peças",J("iaAtiva()==='chatgpt'&&qualIA()==='ChatGPT'&&localStorage.getItem('mkt.padrao')==='chatgpt'") and 'plano do ChatGPT' in J("fraseIA()"),J("fraseIA()"))
        g.click(".aneis [data-k=chatgpt]"); w(); g.click("[data-a=iaTesta][data-k=chatgpt]"); W("S.ia.teste.chatgpt&&!S.ia.teste.chatgpt.rodando"); w(200)
        ok("20 o anel abre a página do ChatGPT e o pedido passa pela conta dele",J("S.ia.ver")=="chatgpt" and J("S.ia.teste.chatgpt.ok") and open(CASA+"usou-codex.txt").read().strip().endswith(".padrao-codex"),J("S.ia.teste.chatgpt"))
        g.click("[data-a=iaVer][data-k='']"); w(); g.click("[data-a=iaVer][data-k=claude]"); w(); ok("21 a outra IA oferece Tornar padrão",J("!!document.querySelector('[data-a=iaPadrao][data-k=claude]')")); g.click("[data-a=iaPadrao]"); w(); ok("21 Tornar padrão funciona",J("iaAtiva()==='claude'") and 'É a padrão' in tela())
        g.click("[data-a=desc][data-k=claude]"); w(); g.click("[data-a=iaVer][data-k='']"); w(); t=tela()
        ok("22 parar de usar não sai da conta do computador",J("!S.con.claude&&iaAtiva()==='chatgpt'") and est()["claude"]["assinatura"] and 'Encontradas neste computador' in t and J("document.querySelectorAll('.aneis .anel-b').length")==1,t[:400])
        J("S.ia.ver='chatgpt';render()"); w(); g.click("[data-a=iaNova][data-k=chatgpt]"); w(); ok("23 conta nova do ChatGPT não pede e-mail",J("!document.querySelector('#janela [name=email]')")); g.click("#janela button.p"); W("S.ia.ponte.chatgpt.entrando"); w(2500)
        ok("23 endereço de site desconhecido não vira link",J("!document.querySelector('.pl a')") and est()["chatgpt"]["link"] is None,est()["chatgpt"]["link"]); g.click("[data-a=iaCancela]"); w(500)
        J("S.ia.ver='';location.hash='inicio';S.ini=3;render()"); w(); ok("24 primeiro acesso usa a mesma lista",J("!!document.querySelector('.entrar .plista')") and 'Encontradas neste computador' in tela(),tela()[:300])
        g.set_viewport_size({"width":390,"height":844}); J("location.hash='ajustes';S.aba='ia';S.ia.ver='chatgpt';render()"); w(400)
        ok("25 no celular nada estoura a largura",J("document.documentElement.scrollWidth<=window.innerWidth+1"),J("document.documentElement.scrollWidth")); g.screenshot(path=_SAIDA+"cx6-25-celular.png",full_page=True)
        ok("sem erro de JavaScript",not er,er); b.close()
finally:
    sv.terminate(); print("capturas em",_SAIDA); print(len(falhas),"falha(s)")
