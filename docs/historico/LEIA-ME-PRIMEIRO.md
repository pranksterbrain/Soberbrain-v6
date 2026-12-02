# Soberbrain-v5 — pacote completo

Este ZIP reúne o projeto original enviado em Soberbrain-v3.rar, a correção do
Calendário, o login social Google e Discord e a correção do configurador.
Não é uma atualização parcial. Inclui backend, frontend, assets, banco SQL,
todos os arquivos de teste, dependências Node.js e package-lock.json.

## Abra em uma pasta nova (Windows)

1. Encerre o servidor antigo e mantenha a pasta anterior como backup.
2. Extraia Soberbrain-v5 em um local novo. Abra essa pasta no VS Code;
   package.json, backend, frontend, database e tests devem estar na mesma raiz.
3. Se já tiver um .env funcional, copie-o da pasta anterior. Não copie o backend
   antigo nem sobrescreva as novas rotas. Se precisar, copie .env.example para
   .env e preencha as configurações do banco e os novos Client Secrets.
4. Ligue MySQL no XAMPP. Para usar as mesmas contas, mantenha o mesmo DB_NAME,
   host, porta e credenciais.
5. No terminal PowerShell execute:
   npm.cmd run db:setup
   npm.cmd start

Ou abra Iniciar-Soberbrain.cmd. Se as dependências estiverem ausentes ou
corrompidas, execute npm.cmd ci na pasta correta antes de iniciar.

## Testes (opcionais)

npm.cmd test

O Node.js 24 é recomendado. O MySQL precisa estar ligado e o usuário do banco
precisa conseguir criar/remover bancos temporários para os testes. O script
não testa no banco de produção. Não use o Live Server ou o Apache para servir
os arquivos HTML do projeto: acesse http://localhost:3000 pelo Node.js.

O login por e-mail e senha continua disponível sem credenciais externas.
Para ativar Google e Discord, preencha os campos no .env e reinicie o Node.
Se preferir, use Configurar-login.cmd, que cria a tabela e preserva o .env.
Use somente credenciais novas/privadas; não publique .env no GitHub.

O banco ativo é MySQL/MariaDB. Nenhum .env real foi empacotado. O arquivo
database/soberbrain.sqlite antigo também não foi incluído, pois é um backup
de dados pessoais, não uma dependência; guarde o original separadamente.
Os utilitários de migração e os testes existentes foram preservados.
O projeto não importa dados do SQLite automaticamente.

O pacote contém os arquivos da última versão recebida, não alterações locais
que não foram enviadas. A estrela dos dias favoritos acompanha a cor do número.
