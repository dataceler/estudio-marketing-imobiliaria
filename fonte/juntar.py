"""Junta CSS, JS, fotos e vídeo num HTML só. Rode: python3 fonte/juntar.py"""
import base64,json,pathlib
R=pathlib.Path(__file__).parent
u=lambda p:f"data:{'video/mp4' if p.suffix=='.mp4' else 'image/jpeg'};base64,"+base64.b64encode(p.read_bytes()).decode()
fotos={p.stem:u(p) for p in (R/"fotos").glob("*.jpg") if p.stem!="00-planta"}
js="window.FOTOS_B="+json.dumps(fotos)+";\n"+"\n".join((R/f).read_text() for f in (g for g in ("dados.js","telas.js","ferramentas.js","ia.js","guarda.js","conta.js","filme.js","cinema.js","saida.js","instagram.js","automacao.js","anuncios.js","campanhas.js","campanha.js","acoes.js") if (R/g).exists()))
h=(R/"index.html").read_text()
a,b=h.index('<script src="dados.js">'),h.index('</body>')
h=h[:a]+"<script>"+js+"</script>"+h[b:]
h=h.replace('<link rel="stylesheet" href="estilo.css">',"<style>"+(R/"estilo.css").read_text()+"</style>")
(R.parent/"estudio.html").write_text(h);print(len(h)//1024,"KB")
