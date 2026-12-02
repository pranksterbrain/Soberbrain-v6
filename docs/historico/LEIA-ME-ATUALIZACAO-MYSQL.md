# Soberbrain 3.2 — Atualização para MySQL/MariaDB (XAMPP)

Este ZIP é uma **atualização parcial da versão 3.1**, não um site independente.
Ele altera o banco e a camada de acesso aos dados. Nenhum HTML, CSS, JS do
navegador ou asset da Karen está incluído, para preservar suas personalizações.

## 1. Preparação

- Use Node.js 24, já instalado no seu computador pessoal.
- Tenha o XAMPP instalado. A opção **MySQL** do painel normalmente inicia
  MariaDB; o driver mysql2 funciona com ambos. Compatibilidade pretendida:
  MariaDB 10.4+ (XAMPP) e MySQL 8.0.16+.
- Encerre o servidor Soberbrain antigo com Ctrl+C. Faça uma cópia da pasta
  inteira do projeto, principalmente de `database/soberbrain.sqlite` (se existir).
  Não exclua o SQLite.
- Extraia o ZIP em uma pasta temporária. Copie **o conteúdo**, mantendo
  `backend/`, `database/`, `tests/`, `docs/` e os arquivos da raiz, para a
  pasta real do Soberbrain que já contém `package.json`. Aceite substituir
  os arquivos coincidentes. Não aninhe uma nova pasta na raiz e não copie
  para dentro de `frontend/`. Se você personalizou os arquivos de backend ou
  as dependências depois da 3.1, compare/mescle essas alterações antes de sobrescrever.

## 2. Inicie o banco e instale o driver

1. Abra o XAMPP Control Panel. Clique em **Start** na linha **MySQL**.
2. No terminal (PowerShell ou CMD) aberto na raiz do projeto:

   ```powershell
   node -v
   npm.cmd ci
   npm.cmd run db:setup
   ```

   `npm.cmd ci` instala as dependências do lockfile e substitui o
   `node_modules` antigo (não apaga seus dados). O script `db:setup`
   cria o banco `soberbrain`, as oito tabelas e o catálogo de 33 substâncias
   se ainda não houver catálogo. Não precisa importar schema.sql manualmente.

   Por padrão o projeto usa 127.0.0.1:3306, usuário root, senha vazia e
   banco soberbrain — a configuração comum de um XAMPP local sem alterações.
   Se a sua instalação é diferente, ajuste antes de executar os comandos.

## 3. Configuração, apenas se necessária

Copie `.env.example` para um novo arquivo chamado exatamente `.env`:

```powershell
Copy-Item .env.example .env
```

No editor, altere os valores conforme a instalação. Exemplo local:

```dotenv
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=soberbrain
```

Se o MySQL do XAMPP usa 3307, altere DB_PORT. Se configurou senha, informe
DB_PASSWORD. Se já existir um banco soberbrain que não pertença a este
projeto, escolha outro nome (por exemplo, soberbrain_v32). Não reutilize
bancos de outros projetos. Um arquivo .env existente não é distribuído
nem deve ser sobrescrito. Não suba o .env para o Git.

Root sem senha é uma conveniência apenas para desenvolvimento local.
Para uso real prefira uma conta dedicada, banco restrito à máquina local,
senha forte e privilégios somente no banco do projeto. Não exponha a
porta 3306 na internet. Os dados de diário são sensíveis e o novo banco
também não possui criptografia em repouso configurada por este ZIP.

## 4. Importação dos dados antigos (somente se houver um SQLite)

Antes de cadastrar uma conta nova ou iniciar o site, execute:

```powershell
npm.cmd run db:migrate
```

O padrão é ler `database/soberbrain.sqlite`. Se estiver em outro caminho:

```powershell
npm.cmd run db:migrate -- "C:\caminho\backup\soberbrain.sqlite"
```

O migrador usa o módulo nativo node:sqlite do Node 24 apenas para ler
o arquivo antigo. SQL.js não é mais dependência da aplicação. São
aceitas as estruturas 3.0 (cinco tabelas) e 3.1 (oito tabelas).
Usa transação no destino, checa integridade e relações do SQLite, preserva
IDs, hashes de senha, datas, textos, atividades, substâncias e conquistas;
compara cada campo copiado antes de confirmar. A origem é aberta em modo
somente leitura, permanece intacta e deve ser mantida como backup.

**O destino deve estar vazio de usuários, metas e registros**. O catálogo
padrão criado durante o setup não impede a importação. O script não
mescla dois bancos que já contêm dados e recusa estruturas desconhecidas
ou catálogo personalizado de destino diferente do original. Caso
interrompa, não apague tabelas: corrija a causa ou escolha DB_NAME novo
em .env. Não execute os dois sistemas nem o site durante a importação.
Se não houver nenhum SQLite antigo, pule totalmente esta etapa.

## 5. Abra o site

```powershell
npm.cmd start
```

Acesse http://localhost:3000 no navegador. O servidor HTTP continua sendo
Node.js. Não é preciso PHP ou Apache para abrir o site. Para administrar
o banco visualmente, inicie também Apache no XAMPP e acesse
http://localhost/phpmyadmin/ (se a configuração padrão estiver ativa).
O banco poderá ser consultado ali; não altere as tabelas manualmente.
A sessão do site continua em memória: faça login de novo depois de
reiniciar o Node. Se migrou o SQLite, use as mesmas contas e senhas.

## 6. Como a troca funciona

Antes: frontend → REST JSON → Node.js → SQL.js (SQLite em arquivo).
Agora: frontend → REST JSON → Node.js → mysql2 → MySQL/MariaDB (XAMPP).

| SQLite/SQL.js | MySQL/MariaDB |
|---|---|
| Arquivo local exportado pelo Node | Serviço de banco separado, porta 3306 padrão |
| Consultas síncronas | Consultas assíncronas (async/await) e pool |
| INTEGER PRIMARY KEY | INT UNSIGNED AUTO_INCREMENT |
| Datas TEXT | DATE, devolvido pela API como YYYY-MM-DD |
| INSERT OR IGNORE | ON DUPLICATE KEY UPDATE quando apropriado |
| PRAGMA foreign_keys=ON | Chaves estrangeiras InnoDB |
| Exportação em arquivo após gravação | Transações COMMIT/ROLLBACK no servidor |

As rotas HTTP, o JSON retornado, as validações e as regras da aplicação
foram preservados. A API continua responsável pelo acesso; o navegador
nunca recebe usuário ou senha do banco. O serviço de progresso, o hash
scrypt de senhas e os assets permanecem os mesmos. A atualização mantém
as oito tabelas e acrescenta índices relacionais, sem remover tabelas
do usuário. Datas permanecem em texto ISO no JSON e IDs em números.

## 7. Testes e diagnóstico

Com o XAMPP/MySQL ligado e Node 24:

```powershell
npm.cmd run test:unit
npm.cmd test
```

Os testes de integração criam e excluem bancos temporários com nomes
aleatórios `soberbrain_test_...`; não usam nem apagam o DB_NAME real.
A conta de testes precisa ter permissão CREATE/DROP DATABASE nesses
nomes. Use-os em ambiente local, nunca em um banco de produção.
Testam cadastro/login, CRUD, metas, diário múltiplo, isolamento,
persistência, rollback, cascatas, compatibilidade de datas e migração.

Se o PowerShell bloquear npm.ps1, use npm.cmd como acima. Erro ECONNREFUSED
geralmente significa serviço parado ou porta errada. Acesso negado indica
credenciais/permissões incorretas. Port 3000 em uso: feche a outra
instância do Node (ou configure PORT=3001 antes de iniciar).
O XAMPP precisa permanecer com MySQL ligado enquanto o site estiver em uso.

## 8. Voltar para a versão anterior

Pare o servidor. Restaure a pasta de backup com o package.json antigo
e seu SQLite. Reinstale as dependências antigas e execute o servidor
antigo. O ZIP nunca apaga o arquivo SQLite. Atenção: dados criados
depois da mudança ficam no MySQL e não aparecem automaticamente no
SQLite antigo; exporte seus dados e faça backup do MySQL antes de
voltar. Este pacote não inclui sincronização de volta.

## Referências técnicas

- XAMPP, documentação oficial: https://www.apachefriends.org/pt_br/faq_windows.html
- MySQL2, API de Promises e Prepared Statements: https://sidorares.github.io/node-mysql2/docs/documentation/promise-wrapper
- MySQL, InnoDB: https://dev.mysql.com/doc/refman/8.0/en/innodb-best-practices.html
- SQLite, tipos de dados: https://www.sqlite.org/datatype3.html
- Node.js, módulo SQLite: https://nodejs.org/api/sqlite.html

Projeto acadêmico local. As limitações de segurança e interface da
versão 3.1 não são eliminadas apenas pela troca de banco.

## Resultado de validação desta entrega

- Node.js 24.22.3, mysql2 3.24.6 e servidor MariaDB 11.8.9 real.
- 15 de 15 testes automatizados aprovados, incluindo integração HTTP,
  persistência, rollback, cascatas e migração do SQLite para MariaDB.
- O teste de migração confirmou login com senha original, IDs existentes,
  textos com acentos/emoji, datas, dados do diário e histórico de metas.
- O arquivo SQLite de teste foi comparado byte a byte antes/depois.
- O destino com dados existentes recusou nova importação.
- A execução na instalação específica do XAMPP do usuário (Windows,
  versão/porta/senha próprias) ainda deve ser confirmada com os comandos
  acima. O MySQL da Oracle não foi executado nesta validação; o SQL usa
  recursos comuns aos dois servidores compatíveis. Não houve alteração
  visual ou validação no navegador, porque os arquivos do frontend não
  fazem parte do patch.
