# Referências técnicas e código aberto

A melhoria aplicou padrões de projetos e documentação aberta; não incorporou indiscriminadamente código de repositórios externos. A aplicação continua usando Node.js, tecnologia web nativa e mysql2, evitando adicionar dependências desnecessárias ao MVP.

| Fonte | Aplicação nesta versão |
|---|---|
| [MDN / LocalLibrary — exemplo MVC (GitHub)](https://github.com/mdn/express-locallibrary-tutorial) | Separar Models, Controllers, Routes e Views; referência de organização, não cópia de código |
| [MDN — Express routes and controllers](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Server-side/Express_Nodejs/routes) | Fluxo de rotas e delegação ao controlador, adaptado ao HTTP nativo |
| [mysql2 (GitHub)](https://github.com/sidorares/node-mysql2) | Dependência existente para pool de conexões e prepared statements |
| [mysql2 — prepared statements](https://sidorares.github.io/node-mysql2/docs/documentation/prepared-statements) | Consultas parametrizadas e reutilização |
| [mysql2 — documentação](https://sidorares.github.io/node-mysql2/docs) | Conexões assíncronas e transações |
| [OWASP — CSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) | Validação de origem, Fetch Metadata e cabeçalho personalizado, como camadas defensivas |
| [OWASP — Node.js security](https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html) | Limites de requisição, não bloquear loop em senhas, gestão de erros |

Licenças das dependências instaladas permanecem nas pastas respectivas de node_modules. O MDN LocalLibrary disponibiliza seu exemplo sob CC0; o mysql2 utiliza licença MIT. Os assets Karen e a identidade Soberbrain presentes no projeto foram reaproveitados do material fornecido. Não se atribui ao projeto licença de terceiros nem se presume autorização para licenciar publicamente os assets. A equipe deve definir a licença do seu código e verificar direitos dos materiais antes de publicar.
