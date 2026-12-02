# Soberbrain 3.2 — MySQL/MariaDB

A versão 3.2 substitui SQL.js/SQLite por MySQL/MariaDB. Consulte [LEIA-ME-ATUALIZACAO-MYSQL.md](LEIA-ME-ATUALIZACAO-MYSQL.md) para instruções atuais. O [ATUALIZACAO-DIARIO.md](ATUALIZACAO-DIARIO.md) descreve historicamente a versão 3.1; não siga suas etapas de instalação para a 3.2.

# Soberbrain 3.0 — identidade visual renovada

Revisão visual do Soberbrain 2.0.1 para o TCC, baseada nos protótipos Home(3).png e Inicio.png. O back-end, o schema SQL, os serviços, as rotas e as regras de metas foram preservados sem alterações. Navegação horizontal, ilustrações PNG temáticas e nova tela de boas-vindas.

## Executar no Windows (versão 3.2, MySQL/MariaDB)

**Leia [LEIA-ME-ATUALIZACAO-MYSQL.md](LEIA-ME-ATUALIZACAO-MYSQL.md)** para a atualização parcial, configuração do XAMPP, migração opcional do SQLite antigo e testes.

1. Abra o XAMPP e inicie MySQL (MariaDB). Node.js 24 recomendado.
2. Na pasta que contém package.json, execute `npm.cmd ci` e `npm.cmd run db:setup`.
3. Se houver dados antigos, execute `npm.cmd run db:migrate` antes de criar uma nova conta.
4. Execute `npm.cmd start` e abra http://localhost:3000.
5. Encerrar: Ctrl+C; testes: `npm.cmd test`.

O servidor escuta em 127.0.0.1 por padrão. Não abra os HTML por duplo clique ou Live Server.
A aplicação usa mysql2 e o banco MySQL/MariaDB; Apache é opcional para o phpMyAdmin.
Não coloque credenciais, arquivos .env ou bancos no Git.

## Estrutura

```text
frontend/
  index.html                  # Início
  login.html
  pages/                      # Diário, Evolução, Metas, Perfil, Privacidade, Check-in, Boas-vindas
  css/core/                   # tokens, layout, responsividade
  css/components/             # formulários, botões, diálogos
  css/pages/                  # estilos por tela, metas.css dedicado
  js/core/                    # API, componentes e navegação
  js/pages/                   # comportamento de cada página
  assets/karen/               # sete ilustrações PNG com transparência
  assets/icons/               # expressões de humor e ícones
backend/
  server.js                   # servidor HTTP e proteção básica
  routes/api.js               # endpoints e validação
  services/                   # persistência, autenticação e progresso
database/                   # schema.sql, seed.sql e scripts de setup/migração
 tests/                      # testes unitários e integração HTTP
 docs/                       # requisitos e modelo relacional
```

## Metas

- A data inicial é o dia zero. Contagem por datas civis em America/Sao_Paulo, não blocos de 24 horas.
- Cinco pontos em `ceil(n * duração / 5)` para n=1..5; metas menores que 5 dias podem ter pontos com a mesma data. Ao abrir Metas depois de atingir o prazo, a linha é substituída por quatro unidades totais (dias, semanas completas, meses de calendário completos e anos completos). Também atualiza ao voltar o foco ou após 60 segundos enquanto a página estiver aberta.
- A data do último uso registrado da mesma substância, a partir do início da meta, passa a ser o dia zero. Desejo de consumir ou consumo de outra substância não reinicia. Se houver uso e ausência no mesmo dia, o uso prevalece para a sequência. A ausência de registro não comprova abstinência: o tempo é rotulado como sem consumo *relatado*, e os dias confirmados aparecem separadamente.
- As conquistas persistidas são históricas, inclusive após novo uso. Ciclos anteriores identificáveis pelos registros também são recuperados na consulta de Metas; uma correção retroativa recalcula a sequência atual, mas não apaga o histórico já registrado. Excluir a meta exclui suas conquistas, com confirmação; o Diário permanece.
- Redução: estabelece um limite de dias com uso em uma janela inclusiva de N dias. Conclusão após o fim da janela, se todos os dias foram explicitamente registrados e o limite não foi excedido. Dias duplicados contam uma vez. Sem registro suficiente o período fica encerrado, mas não concluído. Bem-estar conta dias distintos com humor/atividade no intervalo.
- O título pode ser alterado; para mudar regras, prazo ou substância, crie outra meta (preserva o significado das conquistas anteriores).
- Catálogo local de 33 substâncias agrupadas por categoria, sem instruções de uso. Inspirado no conceito de registro por substância de Journal/PsychonautWiki Journal, não é uma importação do catálogo nem inclui cálculos de dose ou interações.

## Segurança, limites e entrega

Aplicação acadêmica local para dados fictícios: consultas parametrizadas, validação do servidor, hash scrypt com sal, cookie HttpOnly/SameSite, verificação de origem, limite básico de tentativas, controles de acesso por usuário, exportação/exclusão. O MySQL/MariaDB não tem criptografia em repouso configurada por esta atualização; sessões são mantidas em memória e terminam ao reiniciar o servidor. Para publicar: HTTPS, cookies Secure, auditoria de segurança, backups protegidos, política real de privacidade, revisão de requisitos legais, acessibilidade e testes completos. Não há notificações automáticas nem troca de tema. A tela de boas-vindas oferece uma escolha opcional de interesse, que direciona ao Diário ou Metas sem armazenar respostas. Não é aconselhamento médico; não alterar medicação sem orientação profissional.

O módulo complementar `pages/checkin.html` integra os registros de humor à mesma API. A interface foi construída de modo responsivo com CSS e redução de movimento conforme preferência do usuário, porém a automação do navegador foi bloqueada no ambiente de criação; falta validação visual e navegação manual completa. As imagens PNG seguem a estética low-poly das referências. Os símbolos de humor, o logotipo e os ícones de benefícios foram recortados dos protótipos enviados. A mascote da Home usa o tablet em vez de fumar. Metas e Perfil têm poses próprias; privacidade e login reutilizam a ilustração temática mais próxima. As animações são transições CSS (não um rig 3D). Links sociais não foram criados porque não foram fornecidos endereços oficiais.

Veja a documentação da atualização 3.2 para o resultado dos testes e requisitos de execução.

Para a entrega da PROZ, acrescente identificação dos integrantes, documentação final, capturas reais do site em execução, revisão do DER, apresentação e histórico real de commits. Este pacote não altera nem publica um repositório GitHub.

© The Creks — Soberbrain.
