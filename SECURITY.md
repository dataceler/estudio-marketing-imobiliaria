# Segurança e privacidade

O estúdio roda no computador da imobiliária. Não existe servidor nosso: a Dataceler não recebe imóveis, fotos, contatos, senhas nem chaves, e não tem como ver ou recuperar nada disso. Também não há medição de uso.

## Como avisar de uma falha

Não abra um chamado público com o detalhe da falha. Use o [aviso reservado do GitHub](https://github.com/dataceler/estudio-marketing-imobiliaria/security/advisories/new): só quem mantém o projeto lê. Mande o passo a passo e a versão.

## O que é protegido, e de quem

| Risco | O que o estúdio faz |
|---|---|
| Alguém pega o computador ou copia a pasta do programa | Com a senha criada, imóveis, fotos, peças, vídeos e contatos ficam cifrados (AES-GCM de 256 bits). A chave só abre com a senha de quem usa (PBKDF2, 600 mil voltas) |
| Alguém copia as chaves da IA, do Instagram ou dos anúncios | A chave é colada uma vez e vai para o programa local; a página só sabe que ela existe e, na IA, os quatro últimos caracteres. No aplicativo instalado, fica no cofre do sistema (Chaves do Mac ou proteção de dados do Windows). Pelo navegador, fica num pacote cifrado que só o programa local abre. Com senha criada, vai cifrada também por ela |
| Alguém abre as ferramentas do navegador, ou uma extensão lê a página | Não há chave de acesso na página, no que o navegador guarda nem na rede da página. A página só tem licença para falar com o programa deste computador |
| Outro programa ou outra conta do mesmo computador tenta usar o estúdio | O programa local só atende quem traz a entrada, um segredo sorteado a cada abertura do aplicativo |
| Um site aberto no navegador tenta falar com o estúdio | Recusado pela entrada, pela origem e pelo nome da máquina |
| Um comentário, um nome de campanha ou uma ficha com código escondido | Todo texto entra como texto, e o navegador só roda o código que veio com o estúdio (marca sha256 de cada bloco) |
| Uma frase escondida numa foto ou numa ficha tenta mandar na IA | O Claude Code roda sem nenhuma ferramenta. O Codex roda sem terminal, sem internet e sem extensões quando escreve texto; para editar foto, mexe só numa pasta temporária, sem internet |
| Corretor muda a marca, as contas ligadas ou apaga tudo | Bloqueado: é do marketing. Peça aprovada não muda quando alguém mexe na ficha depois |
| Tela esquecida aberta | Trava depois de 30 minutos parada (dá para mudar): guarda, apaga os dados da memória da página e pede a senha |
| Alguém tenta trocar o instalador da atualização | A versão nova só entra com a assinatura da nossa chave (Ed25519) e o sha512 certo, conferido ao baixar e de novo na hora de instalar |
| Programa oficial da IA adulterado | Conferimos o sha512 do registro e, no Mac, a assinatura digital da Anthropic ou da OpenAI |

## O que não é protegido

- **Computador já invadido.** Um programa malicioso rodando na conta da pessoa pode ver a tela e o que ela digita. Mantenha o sistema atualizado e ligue a criptografia do disco (FileVault no Mac, BitLocker no Windows).
- **Tela travada com a automação de comentários ligada.** Para continuar respondendo, a página fica aberta: a tela esconde tudo, mas os dados seguem na memória. No aplicativo instalado não há ferramentas de desenvolvedor para chegar até eles; no navegador, há.
- **Sem senha criada, os dados não são cifrados.** O estúdio avisa em Ajustes.
- **Senha esquecida não volta.** Nem por nós. Recomeçar apaga tudo.
- **O papel de corretor é uma regra de uso, não um cofre à parte.** Todas as pessoas do estúdio abrem os mesmos dados; quem tem uma senha e muito conhecimento técnico pode ler os imóveis e os contatos de todos, principalmente pelo navegador. As chaves de acesso, não.
- **O que já foi enviado.** Texto e foto mandados à IA, à Meta ou ao Google seguem as regras de cada uma. As chaves criadas lá precisam ser canceladas lá.
- **Edição de foto pelo Codex.** Nesse pedido o Codex ainda tem terminal, porque precisa dele para salvar a foto. Fica sem internet e só grava na pasta temporária, mas pode ler arquivos desta conta do computador.

## O que sai do computador

| Para onde | O quê | Quando |
|---|---|---|
| Anthropic ou OpenAI | Tipo, bairro, medidas, descrição do imóvel e cópias reduzidas das fotos. Telefone, e-mail, site e CPF escritos na descrição são tirados antes | Só com a IA conectada, ao escrever texto, ler ou editar foto |
| Meta (Instagram e Meta Ads) | O vídeo ou a imagem, o texto, as respostas da automação | Ao publicar, anunciar ou com a automação ligada |
| Google Ads | Campanhas criadas aqui e consultas dos números | Com a conta ligada |
| WhatsApp | A mensagem ao proprietário, com o telefone dele | Ao tocar em enviar |
| registry.npmjs.org | O pedido do programa oficial da IA | Ao tocar em Baixar |
| Endereço de atualizações | Só a pergunta "qual é a versão nova" | Ao abrir e a cada 6 horas; dá para desligar em Ajuda |

As fotos baixadas ou enviadas saem sem a localização que o celular grava.

Quem usa o estúdio decide que dados põe nele e para quem manda: é responsabilidade da imobiliária avisar as pessoas e ter a autorização delas. Este documento descreve o funcionamento do programa e não é orientação jurídica.

## Conferir

- `python3 testes/seg6.py`: programa local, disco e rede.
- `python3 testes/fr6.py`: o que dá para tirar da tela, da rede e do navegador.
- `python3 testes/pa6.py`: papéis, senhas, trava e texto mal-intencionado.
- `python3 testes/app6.py`: aplicativo instalado, cofre e travas.
