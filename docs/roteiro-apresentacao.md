# Roteiro de demonstração à banca (8–10 min)

Use dados inventados e uma conta de demonstração, não registros reais.

1. Contexto do projeto: autoconhecimento, acompanhamento pessoal, interface acolhedora e limites clínicos.
2. Inicie MySQL no XAMPP; abra Soberbrain (npm.cmd start). Mostre a página de login, registro e demonstração; deixe OAuth para o final se os provedores estiverem configurados.
3. Na Home, escolha um humor e acesse o Diário. Registre duas atividades, duas substâncias e uma nota fictícia. Explique os campos opcionais.
4. No calendário, mostre o dia com a borda da emoção, favorite o dia e abra um registro para editar. Observe os gráficos do mês. Mostre o contorno da estrela e a paleta azul neutra.
5. Em Metas, crie uma meta com 10 dias, cinco marcos; para demonstrar o contador, crie uma meta fictícia com início anterior, sem alterar o relógio do computador. Explique a diferença entre tempo sem consumo relatado e ausência confirmada.
6. No Perfil, mostre a preferência de contraste, o lembrete (somente dentro do app), exportação e o controle de privacidade.
7. Apresente a árvore MVC e o DER de arquitetura.md; percorra a rota /api/registros até jornada.service.js, diario.model.js, meta.model.js e MySQL.
8. Rode npm.cmd test ou mostre o relatório reproduzível. Explique que cada execução utiliza bancos de teste separados, sem atingir a base da apresentação.
9. Finalize com limitações honestas: qualidade de MVP local, não produto clínico; necessidade de validação em navegador, OAuth real, segurança em produção e avaliação de acessibilidade.

## Plano de contingência

- Se o login externo falhar, use e-mail/senha ou demonstração.
- Se a porta 3000 estiver ocupada, encerre a instância antiga antes de iniciar. Alterar a porta exige ajustar os callbacks OAuth.
- Se MySQL não iniciar, confira a porta no XAMPP e DB_PORT. Não apague o banco para corrigir uma falha de conexão.
