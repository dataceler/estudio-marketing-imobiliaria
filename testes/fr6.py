# Roteiro de teste do Estúdio de marketing da imobiliária. Rode: python3 testes/fr6.py
# Vazamento pela tela: o que uma pessoa, uma extensão do navegador ou alguém com as ferramentas de desenvolvedor abertas consegue tirar da página.
# Chaves de acesso, pedidos de rede, o que o navegador guarda, tela travada, dado de imóvel de outro corretor e memória dos campos. Tudo com dados de mentira.
from entrada import com_ia
import json, re
from playwright.sync_api import sync_playwright
falhas=[]
def ok(n,c,x=""):
    print(("ok   " if c else "FALHA")+" "+n,x if not c else "")
    if not c: falhas.append(n)
ped=[]; H={"content-type":"application/json"}
def anth(rota,req):
    ped.append((req.url,req.headers,req.post_data))
    if "/v1/models" in req.url: return rota.fulfill(status=200 if "RUIM" not in req.headers.get("x-api-key","") else 401,headers=H,body=json.dumps({"data":[]} if "RUIM" not in req.headers.get("x-api-key","") else {"error":{"message":"chave "+req.headers["x-api-key"]+" nao vale"}}))
    rota.fulfill(status=200,headers=H,body=json.dumps({"stop_reason":"end_turn","content":[{"type":"text","text":json.dumps({"frase":"Bem-vindo."})}]}))
CLAUDE="sk-ant-SEGREDO-CLAUDE-7788"; OUTRAS={"ig.chave":"EAASEGREDOINSTAGRAM0000000000001","ads.meta.chave":"EAASEGREDOMETAADS00000000000001","ads.g.segredo":"GOCSPX-SEGREDOGOOGLE1","ads.g.renova":"1//SEGREDORENOVA000001"}
TODAS=[CLAUDE,*OUTRAS.values()]
U=com_ia(5168,anth=anth); BASE=U.split("/?")[0]; PRONTO="()=>typeof gPronto!=='undefined'&&gPronto"
# tudo o que dá para ler pela página: o estado, os cofres, as variáveis com nome conhecido, o que o navegador guarda e o HTML
VARRE="""()=>{const L=[];const v=new Set();const anda=(o,p,n)=>{if(typeof o==='string'){L.push(o);return}if(!o||typeof o!=='object'&&typeof o!=='function'||v.has(o)||n>7)return;v.add(o);if(o instanceof Map||o instanceof Set){for(const x of o){anda(x,p,n+1)}return}if(o instanceof Node||o instanceof Blob)return;for(const k in o){try{anda(o[k],p,n+1)}catch{}}};
 for(const o of [S,COFRE,LS,IG,AD,CP,CD,AU,typeof cItens!=='undefined'?cItens:null])anda(o,'',0);for(let i=0;i<localStorage.length;i++)L.push(localStorage.getItem(localStorage.key(i)));for(let i=0;i<sessionStorage.length;i++)L.push(sessionStorage.getItem(sessionStorage.key(i)));
 for(const k of ['chave.claude','chave.chatgpt','ig.chave','ads.meta.chave','ads.g.segredo','ads.g.renova'])L.push(LS.pega(k));L.push(document.body.outerHTML.replace(/<script[\\s\\S]*?<\\/script>/g,''));document.querySelectorAll('input,textarea').forEach(e=>L.push(e.value));return L.join('\\n')}"""
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",timeout=30000); cx=b.new_context(viewport={"width":1440,"height":900}); g=cx.new_page(); g.set_default_timeout(20000); er=[]; rede=[]; log=[]; fora=[]
    g.on("pageerror",lambda e:er.append(str(e))); g.on("console",lambda m:log.append(m.text)); g.on("request",lambda r:(rede.append((r.url,json.dumps(dict(r.headers)),r.post_data or "")),fora.append(r.url) if r.url.startswith("http") and not r.url.startswith(BASE) else None))
    J=g.evaluate; w=lambda t=250:g.wait_for_timeout(t); entra=lambda k,s:(g.select_option("[name=quem]",k),g.fill("[name=senha]",s),g.click("form[data-f=entrar] button.p"),g.wait_for_function("()=>!trancada()"),w(500))
    g.goto(U); g.wait_for_function(PRONTO); w(500)
    # 1. a chave colada vai para o programa local e some da página
    J("S.aba='ia';S.ia.ver='claude';location.hash='ajustes'"); w(); g.click("[data-a=iaChave][data-k=claude]"); g.fill("#janela [name=chave]","sk-ant-RUIM-000000001"); g.click("#janela button.p"); g.wait_for_function("()=>document.querySelector('#iaErro')?.textContent.length>5")
    ok("1 chave recusada: a mensagem não repete a chave",'recusou a chave' in J("$('#iaErro').textContent") and 'RUIM' not in J(VARRE),J("$('#iaErro').textContent"))
    n0=len(rede); g.fill("#janela [name=chave]",CLAUDE); g.click("#janela button.p"); g.wait_for_function("()=>!document.querySelector('#janela').open"); w()
    ok("1 chave conferida e conectada, e a tela mostra só o final",J("S.con.claude&&S.ia.modo.claude==='chave'") and 'termina em 7788' in J("$('#tela').innerText"))
    com=[r for r in rede[n0:] if CLAUDE in r[2]+r[0]+r[1]]; ok("1 a página manda a chave uma vez só, para o programa deste computador, no corpo do pedido",len(com)==1 and com[0][0]==BASE+"/chaves" and CLAUDE in com[0][2],[c[0] for c in com])
    J("o=>{for(const k in o)LS.poe(k,o[k]);LS.poe('ig.tipo','facebook');LS.poe('ig.conta','17841400000000001');LS.poe('ig.usuario','imobiliaria.exemplo');LS.poe('ads.g.id','1-a.apps.googleusercontent.com')}",OUTRAS); J("cFila"); w()
    ok("1 as outras conexões também: a página sabe que existem, sem o valor",J("['chave.claude','ig.chave','ads.meta.chave','ads.g.segredo','ads.g.renova'].every(k=>temChave(k)&&LS.pega(k)==='')") and J("igCon().usuario")=='imobiliaria.exemplo')
    t=J(VARRE); ok("1 varrendo a página inteira, nenhuma chave aparece",not [c for c in TODAS if c in t],[c[:14] for c in TODAS if c in t])
    d=J("fetch('/chaves',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({acao:'abre',texto:localStorage.getItem('mkt.cofre')})}).then(r=>r.text())"); d+=J("(async()=>{let t='';for(const a of ['le','pega','mostra','aceita','solta','poe','confere'])t+=await fetch('/chaves',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({acao:a,cofre:COFRE.id,itens:{}})}).then(r=>r.text());return t})()")
    ok("1 nem perguntando ao programa local: ele não devolve o valor",not [c for c in TODAS if c in d] and '7788' in d,d[:300])
    ok("1 o que o navegador guarda é um pacote que só o programa local abre, mesmo sem senha criada",J("/^s1:/.test(localStorage.getItem('mkt.cofre'))&&!Object.keys(localStorage).some(k=>/chave|segredo|renova|usuario|conta$|g\\.id/.test(k.replace('mkt.conta.','')))"),J("Object.keys(localStorage)"))
    # 2. a chamada à IA sai do programa local
    n0=len(rede); J("A.iaTesta({k:'claude'})"); g.wait_for_function("()=>S.ia.teste.claude&&!S.ia.teste.claude.rodando"); m=[x for x in ped if "/v1/messages" in x[0]][-1]
    ok("2 o pedido à IA sai do programa local, com a chave no cabeçalho",J("S.ia.teste.claude.ok") and m[1].get("x-api-key")==CLAUDE and "anthropic-dangerous-direct-browser-access" not in m[1],J("JSON.stringify(S.ia.teste)"))
    ok("2 e na rede da página não passa chave nenhuma",not [r[0] for r in rede[n0:] if any(c in r[0]+r[1]+r[2] for c in TODAS)])
    ok("2 a página não tem licença para falar com nenhum endereço de fora",J("Promise.all(['https://api.anthropic.com/v1/models','https://api.openai.com/v1/models','https://example.com/'].map(u=>fetch(u,{mode:'no-cors'}).then(()=>false,()=>true))).then(L=>L.every(Boolean))") and "https" not in re.search(r"connect-src ([^;]+)",g.request.get(BASE+"/").headers["content-security-policy"]).group(1))
    # 3. com senha criada, e o programa local reaberto no meio
    J("""async()=>{S.dono.nome='Marta';S.imoveis.forEach((i,n)=>{i.quem=n%2;i.dono={nome:'DONO'+(n%2)+'-'+i.id,fone:'(61) 9777'+(n%2)+'-00'+String(i.id).padStart(2,'0')};i.det=(i.det||'')+' DETALHE'+(n%2)});S.imoveis.filter(i=>i.quem===1).slice(0,2).forEach(i=>['post','texto','video'].forEach(f=>{nova(i.id,f).st='aprovada'}));
      await poeSenha(S.dono,'girassol77');S.eu=-1;S.ultEu=-1;await poeSenha(S.equipe[0],'margarida8');await fechaTudo();await A.sair()}"""); g.wait_for_function(PRONTO); w(300)
    t=J(VARRE); ok("3 antes da senha, nenhuma conta, nenhum imóvel e nenhum contato na página",not [c for c in (*TODAS,"DONO0","DONO1","9777","imobiliaria.exemplo","googleusercontent","17841400000000001") if c in t],[c for c in ("DONO0","9777","imobiliaria.exemplo","googleusercontent") if c in t])
    # 4. corretora: nem chave, nem conta, nem imóvel de outro na tela
    entra("0","margarida8"); t=J(VARRE); ok("4 a corretora entra com as conexões valendo e não acha nenhuma chave",J("S.eu===0&&temChave('chave.claude')&&S.con.claude") and not [c for c in TODAS if c in t])
    J("A.iaTesta({k:'claude'})"); g.wait_for_function("()=>S.ia.teste.claude&&!S.ia.teste.claude.rodando"); ok("4 e a IA funciona para ela mesmo assim, com a chave certa saindo do programa local",J("S.ia.teste.claude.ok") and ped[-1][1].get("x-api-key")==CLAUDE,J("JSON.stringify(S.ia.teste)"))
    M=("DONO1","97771","DETALHE1"); ach=[]; html="document.body.outerHTML.replace(/<script[\\s\\S]*?<\\/script>/g,'')+[...document.querySelectorAll('input,textarea')].map(e=>e.value).join('|')"
    for t in J("Object.keys(T).filter(k=>k!=='entrar')"):
        for x in ("","/2","/4","/6","/meta/92"):
            J(f"location.hash='{t}{x}';render()"); h=J(html); ach+=[(t+x,m) for m in M if m in h]
    ok("4 nenhuma tela mostra imóvel ou proprietário de outra pessoa",ach==[],ach[:8])
    J("window.SAIU=[];window.open=u=>{SAIU.push(String(u))};navigator.clipboard.writeText=async t=>{SAIU.push(t)};HTMLAnchorElement.prototype.click=function(){SAIU.push('baixou '+this.download)}")
    er0=len(er); R=J("""async()=>{const codigos=S.imoveis.filter(i=>i.quem!==0).map(i=>i.cod.toLowerCase()),outros=S.imoveis.filter(i=>i.quem!==0).map(i=>i.id),pecas=S.pecas.filter(p=>outros.includes(p.im)).map(p=>p.id),vaz=[],mud=[],M=['DONO1','97771','DETALHE1'],ret=()=>JSON.stringify([S.imoveis.filter(i=>i.quem!==0),S.pecas.filter(p=>outros.includes(p.im)).map(({filme,...p})=>p)]);
      const html=()=>document.body.outerHTML.replace(/<script[\\s\\S]*?<\\/script>/g,'')+[...document.querySelectorAll('input,textarea')].map(e=>e.value).join('|');location.hash='hoje';render();const nomes=Object.keys(A).filter(a=>!/^(sair|travaJa|ir|recomeca|ini|ia[A-Z]|insta(Sai|Testa|Conecta|Escolhe)|imprime|desfaz|desfazer|tema|agConfirma|abreAgente|fecha$)/.test(a));
      for(const a of nomes)for(const id of [...outros.slice(0,1),...pecas.slice(0,3)]){SAIU.length=0;const antes=ret(),bt=document.createElement('button');Object.assign(bt.dataset,{a,id:String(id),v:'1',n:'0',k:'preco'});document.querySelector('#tela').append(bt);try{bt.click()}catch{}await new Promise(r=>setTimeout(r,12));bt.remove();const t=html()+SAIU.join('|');if(M.some(m=>t.includes(m))||SAIU.some(x=>/^baixou/.test(x)&&codigos.some(c=>x.includes(c))))vaz.push(a+' '+id+' '+(SAIU[0]||'').slice(0,50));if(ret()!==antes)mud.push(a+' '+id);if(J.open)J.close();S.rev=null;S.desf=null;if(location.hash!=='#hoje'){location.hash='hoje';render()}}
      return {n:nomes.length,vaz,mud}}""")
    ok(f"4 nenhum dos {R['n']} botões, mesmo fabricado, mostra, baixa ou copia dado de imóvel de outra pessoa",R["vaz"]==[] and R["n"]>60,R["vaz"]); ok("4 nem muda imóvel ou peça de outra pessoa",R["mud"]==[],R["mud"])
    del er[er0:]   # botão fabricado, sem a tela dele por baixo, pode dar erro: o que importa é não vazar
    e=J("fetch('/estado?sem=conta').then(r=>r.json()).then(e=>JSON.stringify([e.claude.conta,e.chatgpt.conta,e.claude.contas.map(c=>c.conta)]))"); ok("4 o e-mail da conta de IA do marketing não vai para a tela da corretora",'@' not in e and any(r[0].endswith("/estado?sem=conta") for r in rede),e)
    # 5. tela travada: some da memória, não só da vista
    g.reload(); g.wait_for_function("()=>gPronto&&!trancada()"); w(300); J("location.hash='imovel/'+S.imoveis.find(i=>i.quem===0).id"); w(); J("im(1).det+=' MUDOU ANTES DE TRAVAR';mexeu=Date.now()-31*6e4;window.MARCA=1;setTimeout(trava,0)"); g.wait_for_function("()=>!window.MARCA&&typeof gPronto!=='undefined'&&gPronto"); w(300)
    t=J(VARRE); ok("5 tela travada: imóveis, contatos e a chave dos dados saem da memória da página",J("trancada()&&!DK&&!DKr&&!!document.querySelector('form[data-f=entrar]')") and not [c for c in (*TODAS,"DONO0","9777","DETALHE0") if c in t],[c for c in ("DONO0","9777","DETALHE0") if c in t])
    J("travada=false;S.tranca=false;S.eu=-1;render()"); w(); t=J(VARRE); ok("5 destravar pelas ferramentas do navegador não traz nada de volta",not [c for c in ("DONO0","DONO1","9777","DETALHE") if c in t]); g.reload(); g.wait_for_function(PRONTO)
    ok("5 a sessão antiga não vale mais",J("trancada()")); entra("0","margarida8"); ok("5 com a senha, volta tudo, inclusive o que tinha acabado de mudar",J("im(1).det.includes('MUDOU ANTES DE TRAVAR')&&temChave('chave.claude')"))
    # 6. automação ligada: a tela continua viva para responder, mas não mostra nada
    J("A.sair()"); g.wait_for_function(PRONTO+"&&trancada()" if False else "()=>typeof gPronto!=='undefined'&&gPronto&&trancada()"); entra("-1","girassol77")
    J("S.auto.lista=[{id:1,nome:'a',post:'',palavras:['quero'],modo:'inteira',respostas:true,umaVez:true,freio:60,dm:'oi',link:'',pub:[],st:'ligada',desde:Date.now(),prox:0,criada:Date.now()}];location.hash='imoveis';render();window.MARCA=1;trava()"); w(900)
    ok("6 com a automação ligada a tela trava sem recarregar, com menu, barra e avisos vazios",J("window.MARCA===1&&trancada()&&['#menu','#barra','#chefe'].every(x=>!$(x).textContent)") and not [m for m in ("DONO","9777") if m in J(html)])
    J("S.auto.lista=[];travaDeVez()"); g.wait_for_function("()=>!window.MARCA&&typeof gPronto!=='undefined'&&gPronto"); ok("6 parada a automação, a página também esquece tudo",J("trancada()&&!DK&&S.imoveis.every(i=>!/DONO/.test(i.dono.nome))"))
    # 7. o navegador não memoriza o que é digitado; nada de fora; nada nos registros
    entra("-1","girassol77"); J("location.hash='imovel/1'"); w(); g.focus("[data-dono=fone]"); g.focus("[data-dono=nome]"); ok("7 nome e telefone do proprietário não ficam na memória de preenchimento do navegador nem vão para corretor ortográfico",J("['nome','fone'].every(k=>{const e=document.querySelector(`[data-dono=${k}]`);return e.autocomplete==='off'&&!e.spellcheck})"))
    ok("7 nenhum dado de imóvel, contato ou chave em endereço",not [r[0] for r in rede if re.search("DONO|9777|SEGREDO|DETALHE",r[0])]); ok("7 a página não pediu nada a endereço de fora",[u for u in fora if "api.anthropic" not in u and "api.openai" not in u and "example.com" not in u]==[],fora[:4])
    ok("7 os registros do navegador não têm dado nem chave",not [l for l in log if re.search("DONO|9777|SEGREDO",l)]); ok("7 o código da página não traz contato, caminho de máquina nem pedido de contato comercial",not re.search(r"/Users/|[\w.+-]+@[\w-]+\.(?:com|br)\b|comercial da Dataceler|fale comigo",re.sub(r"data:[a-z]+/[a-z0-9]+;base64,[A-Za-z0-9+/=]+","",open(__file__.rsplit("/",2)[0]+"/estudio.html" if "/testes/" in __file__ else "estudio.html").read())))
    # 8. desconectar e apagar tudo
    J("A.desc({k:'claude'});A.instaSai();A.adSai({v:'meta'});A.adSai({v:'google'})"); J("cFila"); w(300); ok("8 desconectar tira a chave do cofre",J("COFRE.tem.size===0&&!localStorage.getItem('mkt.cofre')"),J("[...COFRE.tem]"))
    ok("sem erro de página",er==[],er[:3]); b.close()
print("\n"+("FALHAS: "+str(len(falhas)) if falhas else "Tudo certo."))
