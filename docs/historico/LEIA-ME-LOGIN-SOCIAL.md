# Soberbrain — atualização do login social Google e Discord

Esta atualização foi criada sobre o Soberbrain-v3-calendario-corrigido (3.2 MySQL).
Não substitui seu Calendário, Diário, Metas, mascote, imagens ou os estilos antigos.
Não exige PHP, Express, bibliotecas novas ou edição de código.

## Instalar no Windows

1. Faça backup da pasta do Soberbrain e do banco MySQL. Pare o Node anterior (Ctrl+C).
2. Extraia o ZIP de **atualização**; copie seu conteúdo para a raiz do projeto (a pasta onde já existe package.json), mesclando as pastas e autorizando a substituição dos arquivos correspondentes.
3. Ligue MySQL no XAMPP. Abra Configurar-login.cmd com dois cliques.
4. Uma página local abrirá no navegador. Se não abrir, use o endereço exibido no terminal.
5. Siga os links da página para criar as credenciais nos dois portais. Não envie suas credenciais a ninguém.
6. Cole o Client ID e o Client Secret de cada provedor no formulário local e clique "Salvar configuração e preparar MySQL". Pode configurar um provedor de cada vez, deixando o outro vazio.
7. Quando finalizar, feche o configurador e abra Iniciar-Soberbrain.cmd. Acesse http://localhost:3000 (ou a porta já configurada).

O configurador conserva a configuração MySQL já existente em .env. Se não houver .env,
cria a partir de .env.example, com os padrões locais do XAMPP. Se o MySQL estiver desligado,
a configuração será salva e a tabela será criada quando o servidor iniciar corretamente.

## Google

Google Cloud Console: https://console.cloud.google.com/

1. Criar projeto Soberbrain; Google Auth Platform: configurar Branding e Audience.
2. Escolher aplicativo externo (se for o caso); adicionar sua conta aos usuários de teste.
3. Clients > criar cliente OAuth do tipo aplicativo da Web.
4. URI de redirecionamento autorizado: http://localhost:3000/api/auth/google/callback
5. Copiar Client ID e Client Secret para o configurador local. Não usar chave de API comum.

## Discord

Developer Portal: https://discord.com/developers/applications

1. New Application > Soberbrain.
2. OAuth2: registrar Redirects: http://localhost:3000/api/auth/discord/callback
3. Copiar Client ID e Client Secret para o configurador local. Não precisa criar um bot.

Se seu Soberbrain usa uma porta diferente, siga a URI exibida no configurador.
O endereço deve ser exatamente igual ao que foi cadastrado no portal, incluindo porta e caminho.
Utilize localhost no navegador, não 127.0.0.1, para o login social configurado com localhost.

## Contas e segurança

- Ao iniciar, o backend cria a tabela usuarios_oauth de forma aditiva (CREATE TABLE IF NOT EXISTS).
- Contas antigas mantêm o login por e-mail e senha. Para usar Google/Discord na mesma conta,
  entre pelo método original e use "Vincular" no Perfil. Não há vínculo automático por e-mail.
- Novas contas externas são aceitas somente após confirmação do e-mail pelo provedor.
  Uma vez vinculadas, a autenticação é pela identidade estável do provedor, não pelo e-mail.
- O login por OAuth usa código de autorização, state de uso único, PKCE S256, nonce e
  validação do ID token Google. O Discord fornece o perfil em endpoint HTTPS autenticado.
- Tokens externos são usados apenas durante a autenticação, sem armazenamento duradouro.
  O Diário e as Metas não são transmitidos aos provedores.
- A exclusão da conta apaga os vínculos no banco por chave estrangeira ON DELETE CASCADE.
  A exportação inclui os vínculos.
- A versão não oferece desvinculação independente de provedores nem recuperação de senha.
- O arquivo .env contém segredos, não o compartilhe nem o envie ao GitHub.
  O configurador é um servidor temporário restrito a 127.0.0.1, com endereço aleatório,
  verificação de origem e sem transmissão das credenciais aos provedores durante a configuração.
- Esta versão é acadêmica, local, para dados fictícios. Para publicar, use HTTPS,
  configure a flag SOBER_SECURE=1, revise segurança e privacidade e requisitos dos provedores.
  Não coloque o configurador em uma instalação pública.

## Validação

Node.js 24 e MariaDB 11.8: testes do aplicativo e integração OAuth com endpoints simulados.
O teste do configurador confirma gravação do .env e criação da tabela em banco real.
Para validar Google/Discord realmente, o dono precisa criar os clientes OAuth, inserir
as credenciais e testar pela primeira vez no navegador. Os scripts .cmd não foram
executados em Windows neste ambiente; foram escritos para Node.js e Prompt de Comando.
