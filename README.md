# Soberbrain — MVP 6.0 · MVC

Projeto acadêmico de conclusão de curso (TCC). Um espaço para acompanhar hábitos, emoções, consumo relatado e metas pessoais, com a mascote Karen. Não é um serviço de diagnóstico ou tratamento.

## 1. Ambiente e primeira execução (Windows/XAMPP)

- Node.js 24 recomendado (o projeto inicia também com Node 20.12+, mas a migração de dados antigos e seus testes usam Node 24).
- MySQL ou MariaDB, por exemplo o módulo MySQL do XAMPP.
- Navegador atualizado. Não é necessário iniciar Apache, PHP nem SQLite.
- Dependência: mysql2. A distribuição ZIP inclui node_modules para evitar instalação quando não houver internet.

**Atualizando da 5.1:** antes de tudo, faça uma cópia da pasta antiga e exporte seu banco em phpMyAdmin. Extraia esta versão em uma NOVA pasta — não sobreponha arquivos, pois o MVC mudou a estrutura. Copie seu .env antigo para a nova pasta, mantendo o DB_NAME se deseja conservar os dados. O servidor cria as tabelas ausentes sem apagar as existentes. Nenhum segredo real é distribuído no ZIP.

**Primeira instalação:** copie .env.example para .env, ajuste as credenciais do seu MySQL e, opcionalmente, do Google/Discord. O padrão XAMPP local é 127.0.0.1, porta 3306, usuário root e senha vazia (apenas local).

1. Abra o painel do XAMPP e inicie MySQL.
2. Abra um terminal na pasta Soberbrain-v6.
3. Se a pasta node_modules estiver ausente, execute npm.cmd ci.
4. Execute:

```powershell
npm.cmd start
```

5. Acesse http://localhost:3000.

Alternativa: execute Iniciar-Soberbrain.cmd na pasta raiz. No PowerShell, npm.cmd evita o bloqueio de scripts .ps1 sem mudar a política da escola/PC. Para parar, Ctrl+C.

## 2. Banco de dados e autenticação

O banco é MySQL/MariaDB, usando SQL parametrizado e pool de conexões. A inicialização executa o schema idempotente. Use npm.cmd run db:setup para inicializá-lo separadamente. A nova tabela preferencias_usuario é aditiva; as dez tabelas anteriores são mantidas.

**Apenas para dados antigos em SQLite:** se você realmente possuir uma instalação SQLite anterior, consulte database/scripts/migrate-sqlite.js e o histórico da migração; faça backup antes de npm.cmd run db:migrate. Esse utilitário é separado do runtime. Se já usa MySQL, não o execute.

Login por e-mail e senha funciona sem serviços externos. Para OAuth, preencha GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / GOOGLE_REDIRECT_URI e DISCORD_CLIENT_ID / DISCORD_CLIENT_SECRET / DISCORD_REDIRECT_URI no .env, ou execute Configurar-login.cmd. Os botões ficam visíveis mesmo sem credenciais, nesse caso indisponíveis com explicação. Cadastre exatamente os callbacks abaixo nos respectivos painéis:

- http://localhost:3000/api/auth/google/callback
- http://localhost:3000/api/auth/discord/callback

Use consistentemente localhost, não alterne para 127.0.0.1 durante o login. Reinicie depois de mudar o .env. Não publique o .env no GitHub. Revogue chaves compartilhadas anteriormente e crie novas nos provedores.

## 3. Como testar

```powershell
npm.cmd run test:unit
npm.cmd test
```

Os testes integrados criam bancos isolados cujo nome começa com soberbrain_test_, e os removem no final. O usuário MySQL de testes precisa de permissão para criar e excluir esses bancos. Não use um servidor de produção. Consulte docs/testes.md para resultados, limitações e checklist visual.

## 4. Estrutura MVC

```text
Soberbrain-v6/
├── backend/
│   ├── config/         # Ambiente e conexão MySQL
│   ├── routes/         # Mapeamento HTTP → Controller
│   ├── controllers/    # Interface HTTP, orquestração e Views
│   ├── models/         # Persistência, consultas e entidades
│   ├── domain/         # Regras de domínio, validação e segurança
│   ├── services/       # Casos de uso envolvendo mais de um Modelo
│   ├── middleware/     # Autorização e proteção HTTP
│   ├── http/           # Leitura de requisição e resposta
│   ├── app.js          # Composição da aplicação
│   └── server.js       # Inicialização do servidor
├── frontend/
│   ├── views/          # Views HTML
│   ├── css/
│   │   ├── core/       # Variáveis, reset, layout
│   │   ├── components/ # Componentes compartilhados
│   │   └── pages/      # Estilo específico por página
│   ├── js/
│   │   ├── core/       # Cliente HTTP e interface comum
│   │   ├── components/ # Navegação, humores, Karen, preferências
│   │   └── pages/      # Comportamento das Views
│   └── assets/
├── database/          # SQL e utilitários de instalação/migração
├── tests/
├── docs/              # Arquitetura, requisitos, testes e roteiro
└── package.json
```

O MVC é adaptado à Web: o Controller da API devolve dados em JSON e as Views usam JavaScript para renderizar. Regras essenciais ficam do lado servidor e não dependem da interface. A camada de Service coordena casos de uso que atravessam mais de um Modelo.

## 5. Documentação de apresentação

- [Arquitetura e DER](docs/arquitetura.md)
- [Matriz de requisitos](docs/requisitos.md)
- [Testes e limitações](docs/testes.md)
- [Roteiro de demonstração](docs/roteiro-apresentacao.md)
- [Referências abertas e licenças](docs/referencias.md)

## 6. Limites do MVP

Banco local sem criptografia em repouso, sessões em memória (expiram inclusive após reinício), sem notificação do sistema operacional, sem diagnóstico clínico e sem auditoria profissional de segurança/acessibilidade. Para dados reais ou publicação, é necessário revisar privacidade, consentimento, segurança, HTTPS, monitoramento, recuperação de dados e requisitos aplicáveis. Utilize informações fictícias na apresentação do TCC.
