# Estúdio de marketing da imobiliária

Feito para o departamento de marketing da imobiliária e para os corretores.

O imóvel entra na carteira e, no mesmo dia, sai com vídeo, post, story, carrossel e texto de portal
prontos para divulgar, com a marca e o CRECI da imobiliária, sem ninguém ir filmar e sem depender de
agência.

É gratuito, de código aberto (licença MIT) e roda no computador de quem usa. Não existe servidor
de ninguém no meio: os imóveis, as fotos e as peças ficam guardados só no aparelho.

## O que dá para fazer

| Função | O que sai |
|---|---|
| Divulgar imóvel | Todas as peças de um imóvel de uma vez |
| Vídeo das fotos | Vídeo vertical de 15 ou 30 segundos, com a câmera passando de um ambiente ao outro |
| Post e story | Arte pronta para o Instagram, em PNG |
| Texto de anúncio | Título e descrição para o portal, sem telefone no texto |
| Tratar fotos | Luz e cor acertadas em um toque, com antes e depois. Com o ChatGPT conectado: luz de fotógrafo, céu azul, tirar a bagunça e mobiliar ambiente vazio |
| Marca d'água | Todas as fotos com a marca da imobiliária, para rede social e WhatsApp |
| Para revisar e Material | Uma pessoa cria, outra aprova, e tudo o que foi aprovado fica pronto para baixar |

Antes de liberar uma peça, o sistema confere se todo número veio da ficha, se o CRECI está no texto
e se o contrato de intermediação está marcado.

## Como abrir

**Do jeito mais simples:** abra o arquivo `estudio.html` no Chrome. Funciona sem instalar nada.

**Com a assinatura do Claude ou do ChatGPT ligada:** é preciso ter o [Node.js](https://nodejs.org).
O programa oficial da assinatura (Claude Code ou Codex) o próprio sistema baixa, se faltar. Depois:

```bash
node servidor.mjs
```

e abra `http://127.0.0.1:5191` no navegador. No macOS, dois cliques em `abrir.command` fazem as
duas coisas.

Na primeira vez, o sistema faz quatro perguntas: os dados da imobiliária, a senha do
marketing, a inteligência artificial e se você quer olhar com imóveis de exemplo ou começar com os
seus.

## Inteligência artificial

O sistema funciona sem IA: as peças saem da ficha do imóvel. Com IA ligada, o texto fica mais
variado, o ambiente de cada foto é reconhecido pela imagem e dá para pedir ajuste no texto.

| Jeito de ligar | Como funciona | O que precisa |
|---|---|---|
| Assinatura | Usa o plano que você já paga. O sistema chama o programa oficial instalado no seu computador, e a senha não passa por ele | Abrir pelo `servidor.mjs` |
| Chave de API | Você cola a chave em Ajustes. Ela fica só no navegador e vai direto para quem fornece a IA | Conta de API na Anthropic ou na OpenAI |

Em Ajustes, na aba Conexões, cada IA tem a sua página:

- **Conta já aberta no computador.** Se o Claude Code ou o Codex já estiver com a sua conta, a IA
  aparece em "Encontradas neste computador" e um clique em Usar conecta.
- **Programa que falta.** O botão Baixar traz uma cópia do programa oficial, do pacote publicado
  pela Anthropic (`@anthropic-ai/claude-code`) ou pela OpenAI (`@openai/codex`), para a pasta do
  estúdio. Nada é instalado no resto do computador. As duas cópias juntas ocupam cerca de 700 MB.
- **Entrar.** A página de entrada abre no seu navegador, no site de quem fornece a IA. O sistema só
  espera e percebe sozinho quando termina. Dá para cancelar no meio.
- **Limite usado.** Cada conta mostra um anel com o quanto do limite do plano já foi usado: o de
  fora é a janela de 5 horas, o de dentro é a semana. Os anéis também ficam na barra lateral.
- **Várias contas.** "Adicionar conta" abre a entrada de outra conta, que fica numa pasta só dela.
  Com "Revezar as contas" ligado, quando a conta em uso chega perto do limite o sistema passa para
  a próxima. Use só contas suas ou da sua empresa, e confira se o seu plano permite.
- **IA padrão e modelo.** Com as duas IAs conectadas, você escolhe qual escreve os textos. Pela
  assinatura do Claude dá para escolher o modelo.

Se ficar uma aba de entrada antiga aberta no navegador, conclua sempre na mais recente: a antiga
não pertence à tentativa atual e a tela fica esperando.

O sistema não lê o arquivo de credenciais de ninguém. A conta, o plano e o limite usado são
perguntados ao próprio programa oficial. No Claude, o limite só vem junto de uma resposta: por isso
o botão Atualizar faz um pedido mínimo, que conta no seu plano. O modo do Codex que informa a conta
e o limite ainda é marcado como experimental pela OpenAI e pode mudar.

"Parar de usar" desliga a IA só neste sistema, e o sistema nunca sai da conta que já estava aberta
no computador. "Sair", nas contas adicionadas por aqui, sai pelo programa oficial e apaga a pasta
dela. As contas a mais, a cópia dos programas e a última leitura de limite ficam em
`~/.estudio-marketing`.

Tudo que cria ou altera imagem vai sempre pelo ChatGPT, mesmo quando a IA padrão é o Claude,
porque é o ChatGPT que edita imagem. Cada melhoria de foto leva de um a três minutos, conta no
limite do plano (ou é cobrada na conta da OpenAI, se a conexão for por chave) e guarda a foto
original.

Antes de usar a assinatura, leia os termos de uso do seu plano: cada empresa define o que pode ser
feito com ele.

## Instagram

O vídeo do imóvel pode ser publicado como Reels direto do sistema, com a legenda da peça. Para isso
o sistema precisa ser aberto pelo `servidor.mjs` e a conta precisa ser profissional. Uma vez só,
você cria um aplicativo na Meta para a sua própria conta, gera a chave de acesso e cola em Ajustes,
Conexões. O passo a passo aparece na janela de conectar.

Post, story e carrossel em imagem saem por Baixar ou Compartilhar: a Meta só aceita imagem que já
esteja num endereço público da internet, e este sistema não usa servidor.

A publicação no Instagram ainda não foi testada com uma conta de verdade.

## Vários usuários

O marketing cria a própria senha e a de cada corretor, em Ajustes. O corretor vê só os imóveis dele
e manda as peças para o marketing aprovar. A senha é uma tranca de uso no mesmo aparelho: ela
não protege os dados de quem tem acesso ao computador.

## O que você precisa saber

- **Fotos e música.** Use fotos do imóvel que você tem autorização para divulgar e uma trilha que
  você tem direito de usar. O sistema não traz música.
- **Portais.** Os grandes portais não aceitam logotipo nem contato na foto. Use a foto com marca em
  rede social e WhatsApp, e mande a foto limpa para o portal.
- **Foto alterada por IA.** A foto melhorada por IA sai identificada na peça ("Céu alterado por IA",
  "Foto alterada por IA", "Ambiente decorado digitalmente"). Não mande foto alterada para portal.
  Ambiente mobiliado por IA é ilustração: avise no anúncio que o imóvel está vazio.
- **Onde foi testado.** Chrome no macOS. Safari, Firefox, Windows, Android e iPhone ainda não.

## Para quem vai mexer no código

O aplicativo é JavaScript puro, sem dependência e sem etapa de compilação. Os arquivos ficam em
`fonte/` e `python3 fonte/juntar.py` monta o `estudio.html`. O programa local é o `servidor.mjs`,
em Node, também sem dependência.

Os roteiros de teste ficam em `testes/` e usam Playwright em Python com o Chrome instalado.
O `testes/cr6.py` é o único que usa conta de verdade: abre a página de entrada no seu navegador,
espera você autorizar, faz um pedido real pela conta nova e sai dela no fim.

## Licença

MIT. Veja o arquivo `LICENSE`.

Feito pela Dataceler.
