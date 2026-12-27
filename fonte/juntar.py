"""Junta CSS, JS, fotos e vídeo num HTML só. Rode: python3 fonte/juntar.py"""
import base64,hashlib,json,pathlib,re
R=pathlib.Path(__file__).parent
u=lambda p:f"data:{'video/mp4' if p.suffix=='.mp4' else 'image/jpeg'};base64,"+base64.b64encode(p.read_bytes()).decode()
fotos={p.stem:u(p) for p in (R/"fotos").glob("*.jpg") if p.stem!="00-planta"}
js="window.FOTOS_B="+json.dumps(fotos)+";\n"+"\n".join((R/f).read_text() for f in (g for g in ("dados.js","telas.js","ferramentas.js","ia.js","seguranca.js","guarda.js","conta.js","filme.js","cinema.js","saida.js","instagram.js","automacao.js","anuncios.js","campanhas.js","campanha.js","acoes.js") if (R/g).exists()))
h=(R/"index.html").read_text()
a,b=h.index('<script src="dados.js">'),h.index('</body>')
h=h[:a]+"<script>"+js+"</script>"+h[b:]
h=h.replace('<link rel="stylesheet" href="estilo.css">',"<style>"+(R/"estilo.css").read_text()+"</style>")
# a página só roda os blocos de código que estão nela (marca sha256 de cada um) e só fala com estes endereços. O programa local repete a regra no cabeçalho.
marcas=" ".join("'sha256-"+base64.b64encode(hashlib.sha256(m.encode()).digest()).decode()+"'" for m in re.findall(r"<script>(.*?)</script>",h,re.S))
csp=f"default-src 'none'; script-src {marcas}; worker-src blob:; style-src 'unsafe-inline'; img-src 'self' data: blob: https://*.cdninstagram.com https://*.fbcdn.net; media-src data: blob:; connect-src 'self' data: blob:; base-uri 'none'; form-action 'none'"
assert h.count("<!--CSP-->")==1
h=h.replace("<!--CSP-->",f'<meta http-equiv="Content-Security-Policy" content="{csp}">')
(R.parent/"estudio.html").write_text(h);print(len(h)//1024,"KB")
