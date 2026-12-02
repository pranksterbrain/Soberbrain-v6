# Soberbrain — Atualização do Calendário (sobre a versão 3.2 MySQL)

Este ZIP é uma atualização parcial. Use **somente sobre o Soberbrain 3.2 com MySQL/MariaDB**. Os cinco arquivos do frontend foram feitos a partir das versões atuais enviadas pelo usuário. Confira antes de aplicar se houve novas mudanças locais.

## Instalar

1. Pare o Node com Ctrl+C. Faça backup da pasta e do banco pelo phpMyAdmin.
2. Extraia o ZIP e copie seu conteúdo para a raiz do Soberbrain, preservando as pastas. Substitua os arquivos coincidentes.
3. Ligue MySQL no XAMPP. Na raiz do projeto execute:

   ```powershell
   npm.cmd run db:setup
   npm.cmd start
   ```

   O setup acrescenta a tabela favoritos_calendario, sem apagar nem alterar as tabelas existentes. Não execute db:migrate de novo. Nenhuma nova dependência.
4. Abra http://localhost:3000 e atualize o navegador (Ctrl+F5).

## Funcionalidades

- Selecione uma data até hoje e clique em Favoritar. Uma estrela aparece no dia e o favorito é salvo por usuário no MySQL. Clique de novo para remover.
- É possível favoritar uma data sem registros (por exemplo, uma data importante). Favoritos são da data, não da emoção ou de um registro. Se um registro for excluído ou passar para outra data, o favorito permanece onde estava até ser removido.
- Clique no ícone de lápis ao lado do registro escolhido. O Diário abre o mesmo registro com todos os campos, inclusive detalhes e substâncias. Salvar atualiza o registro existente e retorna para a data do registro; cancelar retorna à data de origem.
- Clique na lixeira ao lado do registro escolhido. A confirmação informa o dia e permite cancelar. Apenas aquele registro é excluído. Legenda, calendário e estatísticas são atualizados; as metas continuam usando os registros atualizados.
- Dias futuros não podem ser favoritados. O backend fiscaliza a data e a sessão.
- Favoritos são incluídos na exportação do perfil e excluídos em cascata ao excluir a conta.

## Arquivos

- frontend/pages/calendario.html — cabeçalho, estrela e diálogo de confirmação.
- frontend/js/pages/calendario.js — estado, ações, favoritos, calendário e estatísticas.
- frontend/js/pages/diario.js — integração entre edição, salvamento e retorno.
- frontend/css/core/base.css — variáveis centralizadas, sem modificar os valores de cor anteriores.
- frontend/css/pages/geral.css — CSS do usuário preservado e novas seções 7.1 e 7.2.
- backend/routes/api.js — rotas autenticadas de favoritos e inclusão na exportação.
- database/schema.sql — criação aditiva da tabela favoritos_calendario.
- tests/api.test.js — teste integrado adicional (o npm test existente o executa).

## Teste

Com MySQL ligado e Node 24, execute npm.cmd test. Os testes usam bancos temporários e não modificam o banco real. A conta de teste precisa de CREATE/DROP DATABASE.

A atualização não muda a paleta de emoções, a espessura das bordas ou os estados do dia fornecidos nos arquivos enviados. O indicador de foco para teclado fica separado da borda de humor. A tabela nova usa as chaves estrangeiras já adotadas na versão MySQL. O servidor MySQL precisa permanecer ligado.

## Validação desta entrega

- Node.js 24.22.3 e MariaDB 11.8.9 real: 16/16 testes de npm test passaram.
- Teste de atualização a partir do schema 3.2 existente: uma conta antiga
  foi preservada e a tabela de favoritos criada vazia.
- Teste adicional com os scripts do frontend executados em DOM simulado
  e API real: favoritar, manter favorito ao reabrir, preencher edição,
  salvar e retornar ao calendário, cancelar e confirmar exclusão de um
  dos dois registros, e remover favorito.
- A renderização em navegador real não foi validada neste ambiente:
  o executável do Chromium estava ausente. Abra o Calendário localmente
  para conferir o layout desktop e móvel.
