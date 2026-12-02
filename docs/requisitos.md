# Matriz de requisitos · MVP 6.0
Base: descrição, persona, Interface.txt, Estética.txt, diretrizes do TCC e evolução da versão 5.1. A matriz deve ser validada com o orientador; não certifica conformidade integral.

| ID | Requisito funcional | Implementação |
|---|---|---|
| RF01 | Cadastro, login, saída | usuario controller/model |
| RF02 | Cinco humores | Home, Diário, check-in |
| RF03 | Consumo, ausência, vontade, quantidade opcional | Diário, catálogo por categorias |
| RF04 | Múltiplas substâncias, atividades, sono, energia, estresse, notas, contexto, horário opcional | Diário |
| RF05 | CRUD dos registros próprios | Diário e calendário |
| RF06 | Navegar por mês e por dia | Calendário |
| RF07 | Estatísticas mensais de humor, uso e atividade | Calendário |
| RF08 | CRUD de metas (edição do título) | Metas |
| RF09 | Metas independentes por substância | Model e domínio |
| RF10 | Cinco marcos; contador após conclusão | progresso.js e View |
| RF11 | Metas de redução e bem-estar | Model e domínio |
| RF12 | Conquistas históricas e reinício após consumo | Model, transação |
| RF13 | Editar perfil, exportar, excluir dados | Perfil |
| RF14 | Demonstração isolada | Login |
| RF15 | Check-in rápido integrado ao Diário | Check-in |
| RF16 | Boas-vindas e questionário opcional | Início |
| RF17 | Preferências de aparência e lembrete opcional | Perfil; contraste reforçado e aviso dentro da aplicação |
| RF18 | Pesquisa de substâncias, filtros e histórico expansível | Diário |
| RF19 | Favoritos e edição/exclusão pelo calendário | Calendário |
| RF20 | Login Google e Discord e vínculo de conta | OAuth |
| RF21 | Resumo pessoal sem histórico completo | Home |

| ID | Requisito não funcional | Evidência |
|---|---|---|
| RNF01 | Interface responsiva | Layout CSS, media queries; conferência visual no navegador ainda necessária |
| RNF02 | Acessibilidade básica | Semântica, labels, aria, teclado, foco e redução de movimento, contraste opcional; WCAG não certificada |
| RNF03 | Privacidade/isolamento | Sessão, autorização, no-store, exportação e exclusão; testes de integração |
| RNF04 | Validação e erros | Domínio, limites de corpo, tratamento de falhas e estados de interface |
| RNF05 | Senhas e injeções | scrypt, SQL parametrizado, CSP e proteção de origem; sem auditoria externa |
| RNF06 | Manutenibilidade | MVC, arquivos separados por responsabilidade, documentação e testes |
| RNF07 | Persistência relacional | 11 tabelas MySQL/MariaDB, relações, chaves, índices e transações |
| RNF08 | Versionamento | package.json 6.0.0, lockfile e .gitignore; commits/GitHub pela equipe |
| RNF09 | Identidade visual e Karen | Animações CSS, assets por página, botões ilustrados e paleta por emoção |
| RNF10 | Compatibilidade | API/URLs preservados, schema aditivo e utilitário SQLite isolado |
| RNF11 | Eficiência | Pool, filtros mensais, projeção de progresso, resumo, WebP sem perdas |
| RNF12 | Portabilidade local | Node 24, XAMPP/MySQL/MariaDB, scripts .cmd |

Consulte arquitetura.md para DER e testes.md para cobertura, escopo e pendências.
