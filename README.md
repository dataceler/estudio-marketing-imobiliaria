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
| Vídeo das fotos | Vídeo vertical de 15 ou 30 segundos, com a câmera passando de um ambiente ao outro. Com uma IA conectada, ela escolhe a capa, a ordem das fotos e o que fica de fora; você confere e muda o que quiser |
| Post e story | Arte pronta para o Instagram, em PNG |
| Texto de anúncio | Título e descrição para o portal, sem telefone no texto |
| Tratar fotos | Luz e cor acertadas em um toque, com antes e depois. Com o ChatGPT conectado: luz de fotógrafo, céu azul, tirar a bagunça e mobiliar ambiente vazio |
| Marca d'água | Todas as fotos com a marca da imobiliária, para rede social e WhatsApp |
| Para revisar e Material | Uma pessoa cria, outra aprova, e tudo o que foi aprovado fica pronto para baixar |
| Comentários | Quem comenta a palavra-chave num post recebe a resposta no comentário e a mensagem no direct, com o link do imóvel ou do seu WhatsApp |
| Anúncios | Quanto o Meta Ads e o Google Ads investiram, o que trouxeram e quanto custou cada conversa, cadastro ou conversão. Cria campanha a partir da peça ou da ficha do imóvel, sempre pausada |

Antes de liberar uma peça, o sistema confere se todo número veio da ficha, se o CRECI está no texto
e se o contrato de intermediação está marcado.

O estúdio tem modo claro, modo escuro e automático, que segue o computador. A troca fica no pé do
menu e em Ajustes, e a escolha fica guardada no aparelho.

## Instalar

O estúdio é um aplicativo de instalar, para Mac e para Windows. Não precisa de Node, de terminal
nem de nenhum outro programa.

Os instaladores prontos ainda não têm página de download. Enquanto isso, dá para gerar os seus (veja
[Para quem vai mexer no código](#para-quem-vai-mexer-no-código)) ou usar um dos
[outros jeitos de abrir](#outros-jeitos-de-abrir).

| Sistema | Arquivo | Como instalar |
|---|---|---|
| Mac com macOS 13 ou mais novo (chip Apple ou Intel) | `Estudio-de-Marketing-1.1.0-mac.dmg` | Abra o arquivo e arraste o Estúdio de Marketing para a pasta Aplicativos |
| Windows 10 ou 11, 64 bits | `Estudio-de-Marketing-1.1.0-windows.exe` | Dois cliques. Instala só para o seu usuário, sem pedir senha de administrador, e cria o atalho na área de trabalho |

Os instaladores ainda não levam a assinatura digital paga da Apple e da Microsoft, então o sistema
mostra um aviso na primeira vez que você abre:

- **No Mac:** o aviso diz que a Apple não pôde verificar o aplicativo. Abra Ajustes do Sistema,
  Privacidade e Segurança, e clique em "Abrir Mesmo Assim" ao lado do nome do estúdio.
- **No Windows:** aparece "O Windows protegeu o computador". Clique em "Mais informações" e depois
  em "Executar assim mesmo".

### Atualização

O estúdio instalado busca versão nova sozinho, de tempos em tempos. Quando acha, baixa o instalador
em segundo plano, confere e pergunta se você quer atualizar agora ou quando fechar. A troca não
mexe nos seus imóveis, peças nem contas.

- **O que sai do seu computador:** só a consulta a um arquivo público (`versao.json`) no endereço
  de atualizações. Nenhum dado seu é enviado.
- **Como o estúdio sabe que a versão é verdadeira:** o arquivo de versão vem assinado, e o estúdio
  só aceita a assinatura feita com a chave de quem publica. Depois confere o tamanho e o sha512 do
  instalador baixado. Arquivo que não confere é apagado.
- **Para desligar:** menu Ajuda, "Atualizar sozinho". No mesmo menu dá para buscar na hora.
- **No Mac,** enquanto o aplicativo não tem a assinatura paga da Apple, a troca é feita pelo
  próprio estúdio depois que ele fecha. Se ele estiver fora da pasta Aplicativos ou numa pasta
  sem permissão de escrita, o instalador novo é aberto para você arrastar, como na primeira vez.
- **No Windows,** o instalador novo roda em silêncio e abre o estúdio de novo. Esse caminho ainda
  não foi testado num computador com Windows.

Um estúdio gerado sem endereço de atualizações (campo `estudio.atualizacoes` do `package.json`
vazio) não busca nada: aí, para atualizar, instale o instalador novo por cima.

## Outros jeitos de abrir

**Sem instalar nada:** abra o arquivo `estudio.html` no Chrome. Funciona, mas sem
inteligência artificial, sem Instagram e sem os anúncios, que passam pelo programa do estúdio.

**Pelo terminal, no navegador:** com o [Node.js](https://nodejs.org) instalado, rode

```bash
git clone https://github.com/dataceler/estudio-marketing-imobiliaria.git
cd estudio-marketing-imobiliaria
node servidor.mjs
```

e abra o link que ele mostra: é a sua entrada, não passe para ninguém. No macOS, dois cliques em `abrir.command` fazem as duas coisas.

O que você faz no aplicativo instalado fica guardado no aplicativo, e o que você faz no navegador
fica no navegador: um não enxerga os imóveis do outro.

Na primeira vez, o sistema faz quatro perguntas: os dados da imobiliária, a senha do
marketing, a inteligência artificial e se você quer olhar com imóveis de exemplo ou começar com os
seus.

## Inteligência artificial

O sistema funciona sem IA: as peças saem da ficha do imóvel. Com IA ligada, o texto fica mais
variado, o ambiente de cada foto é reconhecido pela imagem e dá para pedir ajuste no texto.

| Jeito de ligar | Como funciona | O que precisa |
|---|---|---|
| Assinatura | Usa o plano que você já paga. O sistema chama o programa oficial instalado no seu computador, e a senha não passa por ele | Usar o aplicativo instalado (ou abrir pelo `servidor.mjs`) |
| Chave de API | Você cola a chave em Ajustes. Ela fica no cofre do computador (no aplicativo instalado) e vai direto para quem fornece a IA | Conta de API na Anthropic ou na OpenAI |

Em Ajustes, na aba Conexões, cada IA tem a sua página:

- **Conta já aberta no computador.** Se o Claude Code ou o Codex já estiver com a sua conta, a IA
  aparece em "Encontradas neste computador" e um clique em Usar conecta.
- **Programa que falta.** O botão Baixar traz uma cópia do programa oficial, do pacote publicado
  pela Anthropic (`@anthropic-ai/claude-code`) ou pela OpenAI (`@openai/codex`) no registro público
  `registry.npmjs.org`, para a pasta do estúdio. O estúdio confere o conteúdo do pacote com a
  assinatura de conteúdo (sha512) que o registro informa antes de pôr o programa no lugar. Não
  precisa de Node nem de npm, e nada é instalado no resto do computador. Cada download tem uns
  150 MB, e as duas cópias juntas ocupam cerca de 700 MB.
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
é preciso usar o aplicativo instalado (ou abrir pelo `servidor.mjs`) e a conta precisa ser profissional. Uma vez só,
você cria um aplicativo na Meta para a sua própria conta, gera a chave de acesso e cola em Ajustes,
Conexões. O passo a passo aparece na janela de conectar.

Post, story e carrossel em imagem saem por Baixar ou Compartilhar: a Meta só aceita imagem que já
esteja num endereço público da internet, e este sistema não usa servidor.

A publicação no Instagram ainda não foi testada com uma conta de verdade.

## Automação de comentários

Você pede no post: "comente QUERO que eu te mando os detalhes". Quem comenta a palavra recebe a
resposta no comentário e a mensagem no direct, com o link que você escolher, uma vez por pessoa.

- **Como responde.** A Meta só avisa de um comentário novo a quem tem um endereço público na
  internet, e este estúdio não usa servidor. Por isso ele confere os comentários de minuto em
  minuto enquanto está aberto no computador. Comentário feito com o estúdio fechado é respondido
  quando você abrir de novo, em até 6 dias. No Mac, fechar a janela com uma automação ligada
  deixa o estúdio respondendo; no Windows ele pergunta se você quer minimizar.
- **O que você escolhe.** O post (ou qualquer post da conta), as palavras-chave, a mensagem do
  direct com o link, de uma a cinco respostas públicas em rodízio e o máximo de mensagens por hora.
  Caixa, acento, pontuação e emoji não contam na palavra.
- **Antes de ligar.** A aba Simular mostra o que aconteceria com um comentário de mentira, sem
  enviar nada. "Testar com a conta de teste" liga a automação só para uma conta que você indicar.
- **O que ele não faz sozinho.** Não manda duas mensagens para a mesma pessoa pela mesma
  automação, não responde à conta da própria imobiliária nem a quem está na lista de quem nunca
  recebe, e não repete um envio que ficou sem confirmação: mostra "Confira no Instagram se saiu"
  e espera você marcar.
- **A chave.** É a mesma conexão do Instagram, com mais duas permissões: comentários e mensagens.
- **Ainda não testado com conta de verdade.** A automação passou nos testes com uma Meta simulada.
  A documentação da Meta confirma que o aplicativo da própria empresa lê os comentários e responde
  em público sem análise. Para a mensagem no direct de quem não tem papel no aplicativo, a
  documentação não é clara, e pode ser que a Meta exija a análise do aplicativo (acesso avançado).
  Faça o teste com a conta de teste antes de divulgar um post com palavra-chave.
- **Dados pessoais.** A automação usa o nome de usuário de quem comentou para mandar mensagem.
  Converse com o seu advogado sobre como registrar esse uso antes de ligar.

O "pedir para seguir antes de mandar o material" e a continuação da conversa depois que a pessoa
responde não existem aqui: os dois dependem do aviso em tempo real da Meta.

## Anúncios

Um painel com abas separadas para o Meta Ads e o Google Ads: investido, impressões, cliques,
custo por clique, conversas iniciadas e cadastros (Meta) ou conversões (Google), custo por
resultado, um gráfico por dia e as tabelas de campanhas e de anúncios. Dali também se cria
campanha, se ativa ou pausa, e se abre uma campanha para ver a análise do anúncio e editar.

| Plataforma | O que a imobiliária faz uma vez | O que depende de terceiros |
|---|---|---|
| Meta Ads | Gera uma chave de acesso com a permissão `ads_read` (e `ads_management`, para criar campanha) no próprio aplicativo da Meta e cola no estúdio. A chave do login só do Instagram não serve para anúncios | Nada: para a própria conta de anúncios não há análise da Meta |
| Google Ads | Cria um projeto no Google Cloud com um cliente do tipo "App para computador", ativa a Google Ads API, cola o ID e a chave secreta e entra com o Google pelo navegador | O Google precisa aprovar o nível de acesso Explorer do projeto. Sem ele, só conta de teste. O Google também pode pedir uma chave de acesso (passkey) na entrada |

As chaves e a autorização do Google ficam só no aparelho e vão direto para a Meta e para o Google
pelo programa local. Os números são guardados no aparelho para a tela abrir com a última leitura,
e o estúdio espera dez minutos antes de consultar de novo sozinho, porque as duas plataformas
limitam as consultas.

### Criar campanha

A campanha sempre nasce pausada, com valor por dia e data de fim. Nada é cobrado antes de você
ativar, e ativar pede uma confirmação com o valor. Se um passo falha no meio, o estúdio apaga o
que já tinha criado.

| Plataforma | De onde sai o anúncio | O que você escolhe | O que a chave ou o projeto precisa |
|---|---|---|---|
| Meta Ads | De uma peça aprovada: a imagem do post, do story, o primeiro card do carrossel ou o vídeo do imóvel, com a legenda como texto | O tipo da campanha (tabela abaixo), a Página, até 5 cidades, a idade, interesses, onde aparece (Instagram, Facebook ou os dois), o valor por dia e os dias no ar | `ads_management`, `pages_show_list` e `pages_read_engagement`. Para o WhatsApp da Página e para cadastro, também `pages_manage_ads` |
| Google Ads | Da ficha do imóvel: títulos de até 30 letras, descrições de até 90 e palavras-chave do tipo e do bairro, num anúncio de texto da pesquisa | A página do imóvel no seu site, até 5 cidades, o tipo de correspondência das palavras, as palavras negativas, o teto por clique, frases de destaque, o telefone, o valor por dia e os dias no ar | O nível de acesso Explorer do projeto, o mesmo da leitura |

Tipos de campanha na Meta:

| Tipo | Para quê | O que a Meta cobra e procura |
|---|---|---|
| Visitas a um link | Levar para a página do imóvel ou para o seu WhatsApp por link | Tráfego, buscando clique no link |
| Conversa no WhatsApp | Abrir a conversa com o número ligado à Página | Tráfego, com destino no WhatsApp |
| Cadastros | A pessoa deixa nome e telefone num formulário da própria Meta | Cadastros, com um formulário que a Página já tem |
| Alcance | Mostrar o anúncio para mais gente da região, em lançamento | Reconhecimento, buscando alcance |

No Google o estúdio cria só campanha de pesquisa.

### Ver e editar uma campanha

"Ver e editar" abre a campanha como ela está na plataforma, inclusive as que não foram criadas
pelo estúdio. O que você grava muda a campanha de verdade, na hora.

| | Meta Ads | Google Ads |
|---|---|---|
| O que a tela mostra | Situação, análise de cada anúncio com o motivo quando a Meta reprova, valor por dia, data de fim, cidades, idade, interesses e onde aparece | Situação, análise e força do anúncio, valor por dia, data de fim, cidades, palavras-chave, negativas, o anúncio e as pesquisas dos últimos 30 dias que trouxeram clique |
| O que dá para mudar | Nome, valor por dia, data de fim, idade, raio (com uma cidade só) e o texto e o título do anúncio | Nome, valor por dia, data de fim, acrescentar e tirar palavra-chave, acrescentar e tirar negativa, negativar uma pesquisa com um toque, e os títulos, as descrições e a página do anúncio |
| O que fica na plataforma | Trocar cidade, interesses, imagem ou vídeo; campanha com mais de um conjunto ou mais de um anúncio | Campanha que não é de pesquisa, orçamento dividido com outras campanhas, mais de um grupo ou mais de um anúncio |

- **Gasto.** Aumentar o valor por dia ou esticar a data de fim de uma campanha ativa pede
  confirmação, com o antes e o depois. O programa local recusa essa mudança sem a confirmação,
  mesmo que o pedido não venha da tela. Diminuir grava direto.
- **Texto do anúncio na Meta.** A Meta não deixa editar um anúncio pronto: o estúdio cria uma
  versão nova com a mesma imagem ou vídeo e troca no anúncio, e a Meta analisa de novo.
- **A Meta limita a 4 mudanças de valor por hora** em cada conjunto. Passou disso, o estúdio avisa.
- **O estúdio nunca apaga campanha.** Para encerrar, pause.

O que você precisa saber antes de usar:

- **A Meta só aceita anúncio criado por aplicativo publicado.** Se o seu aplicativo estiver em
  modo de desenvolvimento, a Meta recusa, e o estúdio avisa.
- **Declaração no Brasil.** Para algumas contas a Meta pede a declaração de quem é o beneficiário
  e de quem paga o anúncio. Quando ela pede, o estúdio avisa e a campanha precisa ser criada no
  Gerenciador de Anúncios.
- **Categoria de habitação.** A campanha vai sem categoria especial. A regra de categoria especial
  de habitação da Meta e a do Google valem para anúncio mostrado nos Estados Unidos, no Canadá e,
  na Meta, na Europa. Se você anuncia para esses lugares, crie a campanha na própria plataforma.
- **Cadastros.** O estúdio usa um formulário que a Página já tem; ele não cria formulário. A
  Página precisa ter aceitado os termos de anúncios de cadastro da Meta, e o estúdio avisa quando
  falta. Quem se cadastra fica na Central de Leads da Meta: o estúdio não recebe nem guarda esses
  dados.
- **Várias cidades.** Com uma cidade vale o raio de 17 a 80 km. Com mais de uma, vale a cidade
  inteira de cada uma, sem raio, porque a Meta avisa que raio com vários lugares pode dar erro.
- **Só Instagram ou só Facebook.** A documentação da Meta traz exemplos só com o Instagram, e uma
  página dela diz que o Facebook precisa estar junto. Se a Meta recusar, escolha os dois.
- **Frases de destaque e telefone no Google.** São criados antes da campanha, num pedido próprio.
  Se a campanha falhar depois, eles ficam na conta sem uso: não gastam nem aparecem.
- **Vídeo.** O vídeo do estúdio tem 720 pontos de largura, e um guia da Meta pede 1.200. Se a Meta
  recusar o vídeo, use a imagem do post.
- **Google.** O destino tem de ser a página do imóvel no seu site: link de WhatsApp não é aceito.
  A conta precisa estar com a forma de pagamento aprovada, e o Google analisa o anúncio antes de
  mostrar.
- **Gasto.** Num dia a plataforma pode gastar um pouco mais que o valor por dia e compensar nos
  outros. O estúdio limita o valor por dia a R$ 5.000 e a duração a 90 dias.

O painel, a criação, a leitura e a edição de campanha passaram nos testes com uma Meta e um
Google simulados. Nada disso foi ligado a uma conta de anúncios de verdade: os campos seguem a documentação oficial lida
em dezembro de 2026, mas só a primeira campanha real mostra se a plataforma aceita tudo.

## Vários usuários

O marketing cria a própria senha e a de cada corretor, em Ajustes. O corretor vê só os imóveis dele
e manda as peças para o marketing aprovar. Marca, equipe, contas ligadas e apagar tudo são só do
marketing.

## Segurança

- **Crie a senha.** Com ela, imóveis, fotos, peças, vídeos e contatos ficam cifrados no computador e
  só abrem com a senha de quem usa. Sem ela, qualquer pessoa neste aparelho abre o estúdio.
- **Senha esquecida não volta**, nem por nós. Anote num lugar seguro. Recomeçar apaga tudo.
- **As chaves** (IA, Instagram, anúncios) ficam no cofre do sistema: Chaves do Mac ou proteção de
  dados do Windows. Você cola uma vez e a tela não mostra mais: quem fala com a IA, com a Meta e com o
  Google é o programa do estúdio, não a página. Enquanto o aplicativo não tem a assinatura paga da Apple, o Mac pode pedir a
  senha do computador uma vez depois de cada atualização, para liberar o cofre ao estúdio.
- **A tela trava** depois de 30 minutos parada: guarda o que você fez, esquece os dados e pede a senha.
  Com a automação de comentários ligada ela só esconde a tela, para continuar respondendo. Dá para
  mudar o tempo em Ajustes.
- **Antes de trocar ou vender o computador**, use Recomeçar, em Ajustes: apaga dados, senhas,
  chaves e as contas de IA que o estúdio abriu.

O que é protegido, o que não é e o que sai do computador estão em [SECURITY.md](SECURITY.md).

## O que você precisa saber

- **Fotos e música.** Use fotos do imóvel que você tem autorização para divulgar e uma trilha que
  você tem direito de usar. O sistema não traz música.
- **Portais.** Os grandes portais não aceitam logotipo nem contato na foto. Use a foto com marca em
  rede social e WhatsApp, e mande a foto limpa para o portal.
- **Foto alterada por IA.** A foto melhorada por IA sai identificada na peça ("Céu alterado por IA",
  "Foto alterada por IA", "Ambiente decorado digitalmente"). Não mande foto alterada para portal.
  Ambiente mobiliado por IA é ilustração: avise no anúncio que o imóvel está vazio.
- **Onde foi testado.** O aplicativo instalado, num Mac com chip Apple, e o Chrome no macOS. O
  instalador do Windows é gerado a partir do Mac e ainda não foi aberto num computador com Windows.
  Mac Intel, Safari, Firefox, Android e iPhone também ainda não.
- **Onde ficam os dados.** Os imóveis, as fotos e as peças ficam na pasta de dados do aplicativo
  (no Mac, `~/Library/Application Support/Estudio de Marketing`; no Windows,
  `%APPDATA%\Estudio de Marketing`). As contas de IA a mais e a cópia dos programas oficiais ficam
  em `.estudio-marketing`, na pasta do usuário. Desinstalar o aplicativo não apaga essas pastas.

## Para quem vai mexer no código

A tela é JavaScript puro, sem dependência e sem etapa de compilação. Os arquivos ficam em
`fonte/` e `python3 fonte/juntar.py` monta o `estudio.html`. O programa local é o `servidor.mjs`,
em Node, também sem dependência.

Regras que valem para todo código novo: valor que vem de fora ou foi digitado entra na tela por `esc`;
chave de acesso entra na lista `SECRETO` (`fonte/ia.js`) e na `SECRETA` (`servidor.mjs`), só o programa
local a usa (`pedeComCofre`) e a página só pergunta se ela existe (`temChave`); a página nunca fala
direto com endereço de fora; botão que recebe imóvel ou peça entra em `DE_IMOVEL` ou `DE_PECA`; ação do marketing
entra em `SO_DONO` ou `CONEXAO` (`fonte/seguranca.js`); endereço novo entra na regra de conteúdo do
`fonte/juntar.py` e do `servidor.mjs`, nos dois.

As cores dos modos claro e escuro moram no começo de `fonte/estilo.css`, em variáveis. Tela nova usa
a variável, nunca a cor fixa; só a arte das peças tem cor própria, porque ela sai igual nos dois
modos. A escolha é o `TEMA`, em `fonte/index.html`.

O aplicativo instalado é uma casca em Electron (`app/principal.mjs`): ela liga o `servidor.mjs`
dentro do próprio aplicativo e mostra a mesma página numa janela, sem dar à página acesso a
arquivos nem a comandos do computador. Links de fora abrem no navegador da pessoa e o que a tela
baixa vai para a pasta Downloads.

```bash
npm install            # Electron e electron-builder, só para desenvolver e empacotar
npm run app            # abre o aplicativo sem empacotar
npm run mac            # gera dist/Estudio-de-Marketing-<versão>-mac.dmg (Intel e chip Apple num arquivo só)
npm run win            # gera dist/Estudio-de-Marketing-<versão>-windows.exe (pode ser gerado no Mac)
npm run instaladores   # os dois
```

Os arquivos do programa têm nome sem acento de propósito: com acento no nome, o aplicativo
empacotado fecha ao abrir no Mac. O nome com acento, que a pessoa vê no Finder e na barra de
menus, vem de `app/recursos/mac/*.lproj/InfoPlist.strings`. Para os instaladores saírem sem o aviso
do sistema, falta assinar: no Mac, com um certificado Developer ID e a conferência da Apple; no
Windows, com um certificado de assinatura de código.

### Publicar uma versão

A página de download e o arquivo de versão são estáticos: cabem em qualquer hospedagem de arquivos
com HTTPS, sem servidor nosso.

```bash
npm run chave          # uma vez só: cria a chave que assina as atualizações
npm run instaladores   # gera os dois instaladores da versão do package.json
npm run publicar       # monta dist/publicar/: index.html, versao.json e os instaladores
```

Antes, preencha no `package.json`, em `estudio`: `atualizacoes` (o endereço público da pasta, com
`https://` e barra no fim; é nele que os aplicativos instalados procuram versão nova, então não
pode mudar depois) e, se quiser, `pagina` (o link que você divulga) e `codigo` (o endereço do
repositório, que aparece no rodapé da página). Depois suba o conteúdo de `dist/publicar/` para esse
endereço, os instaladores antes do `versao.json`. O link com `?baixar` no fim já começa o download
do instalador do sistema de quem abriu.

A chave privada das atualizações fica nas Chaves do Mac (item `estudio-marketing-atualizacao`) e
nunca vai para o projeto. Guarde uma cópia no cofre de senhas: quem perde essa chave não consegue
mais atualizar os aplicativos já instalados, e quem a obtém consegue publicar uma versão falsa.
O texto da página fica em `app/pagina/index.html` e as notas de cada versão em
`app/pagina/notas.json`.

Os roteiros de teste ficam em `testes/` e usam Playwright em Python com o Chrome instalado.
O `testes/seg6.py` cobre a segurança do programa local e do que fica no disco, e o `testes/pa6.py`, os papéis, as senhas, a trava e o texto mal-intencionado em todas as telas: rode os dois depois de qualquer mudança. O `testes/entrada.py` não é roteiro: dá aos outros a entrada do programa local.
O `testes/fr6.py` procura vazamento pela tela, como quem abre as ferramentas do navegador: chaves, rede, o que fica guardado, tela travada e imóvel de outro corretor.
O `testes/te6.py` cobre a aparência: a escolha guardada, o automático e o contraste do texto em todas as telas, nos dois modos. O `testes/ro6.py` cobre a escolha de capa e ordem do vídeo pela IA, com uma IA de mentira. O `testes/at6.py` cobre a atualização: assinatura errada, instalador trocado, a página de download e, no Mac, a troca de versão de verdade numa cópia do aplicativo.
O `testes/app6.py` abre o aplicativo já empacotado, como pelo ícone. O `testes/au6.py` exercita a automação de comentários contra uma Meta de mentira, e o `testes/ad6.py` faz o mesmo com o painel de anúncios, inclusive a entrada pelo Google. O `testes/cp6.py` cria, ativa e pausa campanha contra a Meta e o Google de mentira, e o `testes/ce6.py` cobre os tipos novos, a leitura e a edição. O `testes/bx6.py` confere o
download do programa oficial com um registro de mentira. O `testes/cr6.py` é o único que usa conta
de verdade: abre a página de entrada no seu navegador, espera você autorizar, faz um pedido real
pela conta nova e sai dela no fim.

## Licença

MIT. Veja o arquivo `LICENSE`.

Feito pela Dataceler.
