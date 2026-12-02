# Arquitetura Soberbrain 6.0

## 1. Padrão adotado

MVC (Model–View–Controller) em aplicação web cliente-servidor, com arquitetura em camadas complementares. O Model concentra persistência e regras de dados. O domínio fornece funções de negócio independentes de HTTP e do navegador. O Controller recebe os dados da requisição e delega ao Model ou a um Service. A View HTML, CSS e JS apresenta os dados, sem emitir SQL ou recalcular regras centrais de negócio. Routes apenas selecionam o Controller. Services reúnem alterações múltiplas em transações; Middleware aplica políticas transversais.

```mermaid
flowchart LR
 V[View HTML/CSS/JS] -->|HTTP| R[Routes]
 R --> MW[Middleware]
 MW --> C[Controller]
 C -->|casos simples| M[Model]
 C -->|casos compostos| S[Service]
 S --> M
 M --> D[Domain]
 M --> DB[(MySQL / MariaDB)]
 C -->|JSON| V
 C -->|HTML| V
```

### Exemplo: registrar uma substância no Diário

1. A View diario.html e seu módulo diario.js coletam os dados.
2. core/api.js envia POST /api/registros.
3. app.js aplica cabeçalhos; api.routes.js valida origem, sessão e corpo e seleciona diario.controller.js.
4. O controller delega ao jornada.service.js. Este inicia transação por usuário e chama diario.model.js.
5. A validação de domínio confere datas, catálogo e detalhes. O modelo grava o registro e suas relações.
6. meta.model.js usa a projeção dos registros e domain/progresso.js para observar conquistas de forma idempotente.
7. A transação confirma o conjunto, JSON retorna ao Diário, que atualiza o histórico. Calendário e Metas consultam a mesma base.

A View não tem credenciais de banco; IDs enviados pelo cliente jamais são aceitos como autorização. Cada consulta privada é vinculada à sessão.

## 2. Estrutura do banco

O arquivo database/schema.sql é a fonte canônica do DER. Tabelas InnoDB, chaves estrangeiras, unicidade, transações e índices preservam integridade.

```mermaid
erDiagram
 USUARIOS ||--o{ REGISTROS : possui
 USUARIOS ||--o{ METAS : define
 SUBSTANCIAS o|--o{ REGISTROS : classifica_legado
 SUBSTANCIAS o|--o{ METAS : acompanha
 METAS ||--o{ CONQUISTAS : gera
 REGISTROS ||--o| DIARIO_DETALHES : detalha
 REGISTROS ||--o{ DIARIO_ATIVIDADES : inclui
 REGISTROS ||--o{ DIARIO_SUBSTANCIAS : inclui
 SUBSTANCIAS ||--o{ DIARIO_SUBSTANCIAS : identifica
 USUARIOS ||--o{ FAVORITOS_CALENDARIO : favorita
 USUARIOS ||--o{ USUARIOS_OAUTH : conecta
 USUARIOS ||--o| PREFERENCIAS_USUARIO : configura
```

Os campos escalares legados em registros foram mantidos para compatibilidade; novos registros usam relações normalizadas e arrays. Não há alteração destrutiva em tabelas existentes. O utilitário de migração a partir de SQLite permanece isolado; o runtime não utiliza SQLite.

## 3. Contrato HTTP

Todas as rotas abaixo estão sob /api/; as privadas exigem sessão.

| Recurso | Verbo | Controller |
|---|---|---|
| cadastro, login, demo | POST | usuario |
| sair | POST | usuario |
| perfil | GET, PUT, DELETE | usuario |
| preferencias | GET, PUT | preferencia |
| substancias | GET | diario |
| registros | GET, POST | diario |
| registros/:id | PUT, DELETE | diario |
| metas | GET, POST | meta |
| metas/:id | PUT, DELETE | meta |
| favoritos-calendario | GET | calendario |
| favoritos-calendario/:data | PUT, DELETE | calendario |
| resumo, estado, exportar | GET | painel |
| auth/... | GET, POST (por ação) | oauth |

Consultas de registros e favoritos aceitam mes=AAAA-MM. A Home usa resumo, evitando carregar registros sensíveis completos. Os endereços públicos das páginas e dos assets foram preservados; os arquivos HTML agora estão em frontend/views. Status HTTP distingue entrada inválida, sessão ausente, acesso, recurso ausente e método inválido.

## 4. Decisões de implementação

- Node.js nativo HTTP + mysql2, mantendo as dependências pequenas e compatibilidade XAMPP. Não foi adicionado Express ou um framework SPA apenas para adotar MVC.
- CSS organizado por tokens de base, componentes comuns e páginas. Tema de contraste altera tokens.
- JavaScript sem jQuery; ES Modules na View e CommonJS no backend, com responsabilidade explícita e testes.
- Datas civis no fuso America/Sao_Paulo; metas independentes por substância. Cinco marcos calculados no domínio, contador de unidades equivalentes após conclusão. Dias sem registro não significam ausência confirmada de consumo.
- OAuth mantém configuração por ambiente, state, PKCE, sessão e vínculo seguro. Acesso externo depende do cadastro correto dos provedores.
- Recursos estáticos servidos em streaming, ETag nos assets; respostas privadas sem cache. Requisições autenticadas do frontend têm proteção de origem.
