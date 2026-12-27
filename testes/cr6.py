# Roteiro de teste do Estúdio de marketing da imobiliária, COM CONTA REAL.
# Rode: python3 testes/cr6.py claude   (ou chatgpt; acrescente "cancela" para testar só o cancelar)
# Prova a entrada de uma conta nova de verdade: abre a página de entrada no SEU navegador e espera você autorizar.
# Usa uma pasta temporária para a conta nova, faz um pedido real por ela, sai dela e apaga a pasta.
# A conta que já está aberta no seu computador não é tocada. Gasta alguns pedidos curtos do seu plano.
# Fala direto com o programa local, sem abrir um Chrome de teste: com um Chrome de teste aberto,
# a página de entrada pode abrir nele, escondida, em vez de abrir no seu navegador.
from entrada import ENTRADA, ABRE, espera
import sys, re, pathlib as _pl, tempfile as _tf, os, shutil, subprocess, time, json, urllib.request, urllib.error
_RAIZ = str(_pl.Path(__file__).resolve().parent.parent) + "/"
K = sys.argv[1] if len(sys.argv) > 1 else "claude"
CANCELA = "cancela" in sys.argv[2:]
PERTO = next((a.split("=")[1] for a in sys.argv[2:] if a.startswith("perto=")), "")   # ex.: perto=50 faz o rodízio poupar a conta que passou de 50%
DADOS = _tf.mkdtemp(prefix="mkt-reais-") + "/"
PORTA = "5198"
U = f"http://127.0.0.1:{PORTA}"
masc = lambda x: re.sub(r"([A-Za-z0-9._%+-])[A-Za-z0-9._%+-]*(@[A-Za-z0-9.-]+)", r"\1***\2", str(x))
falhas = []
def ok(n, c, x=""):
    print(("ok   " if c else "FALHA") + " " + n, masc(x) if not c else "", flush=True)
    if not c: falhas.append(n)
est = lambda: json.load(urllib.request.urlopen(U + "/estado"))
def pede(cam, corpo, limite=200):
    try:
        r = urllib.request.urlopen(urllib.request.Request(U + cam, data=json.dumps(corpo).encode(), headers={"content-type": "application/json", "origin": U}), timeout=limite)
        return r.status, json.load(r)
    except urllib.error.HTTPError as e:
        return e.code, json.load(e)
FRASE = {"sistema": "Responda em português do Brasil.", "texto": "Escreva uma frase curta de boas-vindas para uma imobiliária.",
         "esquema": {"type": "object", "additionalProperties": False, "required": ["frase"], "properties": {"frase": {"type": "string"}}}}
sv = subprocess.Popen(["node", _RAIZ + "servidor.mjs"], cwd=_RAIZ, env=dict(os.environ, MKT_ENTRADA=ENTRADA, MKT_DADOS=DADOS, PORTA=PORTA, MKT_ACEITA_REPETIDA="1", **({"MKT_PERTO": PERTO} if PERTO else {})), stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
try:
    espera(PORTA)
    antes = est()[K]["contas"]
    ok("a conta do computador está aberta antes do teste", len(antes) == 1 and antes[0]["id"] == "computador" and antes[0]["logada"], antes)
    st, j = pede("/conta/nova", {"ia": K}); pasta = DADOS + f"contas/{K}/{j.get('id')}"
    time.sleep(2.5); e = est()[K]
    ok("a entrada de verdade começou, numa pasta só da conta nova", st == 200 and j.get("id") == "c2" and os.path.isdir(pasta) and e["entrando"] and len(e["contas"]) == 2 and e["contas"][1]["entrando"], (st, j, e["contas"]))
    print("   endereço de entrada capturado para a tela:", bool(e["link"]), flush=True)
    if CANCELA:
        st, _ = pede("/conectar/cancela", {"ia": K}); time.sleep(1.5); e = est()[K]
        ok("cancelar encerra a entrada e apaga a pasta", st == 200 and not e["entrando"] and len(e["contas"]) == 1 and not os.path.exists(pasta), e["contas"])
        fora = subprocess.run(["pgrep", "-f", "auth login --claudeai" if K == "claude" else "codex login"], capture_output=True, text=True).stdout.strip()
        ok("nenhum processo de entrada ficou rodando", fora == "", fora)
    else:
        print(">>> ABRIU A PÁGINA DE ENTRADA NO SEU NAVEGADOR. Autorize lá. Espero até 4 minutos.", flush=True)
        t0 = time.time(); cs = []
        while time.time() - t0 < 240:
            time.sleep(2); e = est()[K]; cs = e["contas"]
            if not e["entrando"]: break
        print("   segundos até o estúdio perceber:", round(time.time() - t0), flush=True)
        ok("a conta nova entrou e aparece na lista com e-mail e plano", len(cs) == 2 and cs[1]["logada"] and bool(cs[1]["conta"]) and bool(cs[1]["plano"]), cs)
        if len(cs) == 2 and cs[1]["logada"]:
            print("   a conta nova é", "a mesma do computador" if cs[0]["conta"] == cs[1]["conta"] else "outra conta, diferente da do computador", "| planos:", [c["plano"] for c in cs], flush=True)
            st, j = pede("/limite", {"ia": K, "conta": "c2"}); L = j.get("limite")
            ok("o limite da conta nova foi lido pelo programa oficial", st == 200 and bool(L) and L["curto"] is not None, j)
            print("   limite da conta nova: 5 horas", L and L["curto"] and L["curto"]["pct"], "% | semana", L and L["semana"] and L["semana"]["pct"], "%", flush=True)
            st, j = pede("/ia", dict(FRASE, ia=K, conta="c2", revezar=False, modelo="haiku"))
            ok("pedido real pela conta nova", st == 200 and j.get("conta") == "c2" and not j.get("trocou") and bool((j.get("saida") or {}).get("frase")), (st, j))
            print("   resposta:", masc(j.get("saida")), "| segundos:", j.get("segundos"), flush=True)
            pede("/limite", {"ia": K, "conta": "computador"})   # no uso normal, a tela mede o limite ao conectar a conta
            st, j = pede("/ia", dict(FRASE, ia=K, conta="computador", revezar=True, modelo="haiku"))
            ok("com o rodízio ligado, o pedido sai por uma das duas contas", st == 200 and j.get("conta") in ("computador", "c2"), (st, j))
            print("   conta usada com o rodízio ligado:", j.get("conta"), "| trocou:", j.get("trocou"), flush=True)
            a = est()[K]["contas"]; pc = [max(c["limite"]["curto"]["pct"], (c["limite"]["semana"] or {"pct": 0})["pct"]) if c["limite"] and c["limite"]["curto"] else None for c in a]
            print("   uso de cada conta (%):", pc, "| conta poupada a partir de", PERTO or "95", "%", flush=True)
            if PERTO and None not in pc and pc[0] >= int(PERTO) > pc[1]:
                ok("rodízio de verdade: a conta do computador passou do ponto e o pedido saiu pela outra", j.get("conta") == "c2" and j.get("trocou") is True, j)
                st, j = pede("/ia", dict(FRASE, ia=K, conta="computador", revezar=False, modelo="haiku"))
                ok("com o rodízio desligado, o pedido fica na conta escolhida", st == 200 and j.get("conta") == "computador" and not j.get("trocou"), (st, j))
            st, _ = pede("/conta/sai", {"ia": K, "conta": "c2"}); time.sleep(1); e = est()[K]
            ok("Sair tira a conta nova e apaga a pasta", st == 200 and len(e["contas"]) == 1 and not os.path.exists(pasta), e["contas"])
    e = est()[K]
    ok("a conta do computador continua aberta e igual", len(e["contas"]) == 1 and e["contas"][0]["logada"] and e["contas"][0]["conta"] == antes[0]["conta"], e["contas"])
finally:
    try:  # se algo falhou no meio, sai da conta de teste antes de apagar a pasta
        if any(c["id"] == "c2" for c in est()[K]["contas"]): pede("/conta/sai", {"ia": K, "conta": "c2"})
    except Exception: pass
    sv.terminate(); shutil.rmtree(DADOS, ignore_errors=True); print(len(falhas), "falha(s)")
