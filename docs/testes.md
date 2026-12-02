# Validação da versão 6.0 — 02/12/2026

## Resultados reproduzíveis

Ambiente: Node.js 24.22.3 e MariaDB 11.8.9, driver mysql2 incluído no lockfile. As integrações usaram um servidor real local, com bancos temporários exclusivos. O XAMPP do computador de destino ainda precisa ser testado.

- npm test: **22/22 aprovados**.
- Teste suplementar ui-smoke.cjs com JSDOM e HTTP real: **9/9 Views exercitadas**.
- Verificação de sintaxe dos módulos JavaScript e referências de arquivos: aprovada.
- Arquivos WebP lossless de Karen: sete imagens comparadas por pixels ao PNG original; total de 6.815.882 para 4.305.752 bytes, redução de 36,8%.

A suíte cobre:
- progresso diário, substâncias independentes, cinco marcos, datas, redução, bem-estar, ausência de informação e novo consumo;
- cadastro, sessão, CRUD e isolamento por usuário;
- múltiplas substâncias/atividades e campos do Diário;
- calendário, favoritos, edição e exclusão;
- persistência, rollback, exclusão em cascata;
- migração opcional de SQLite para MySQL e proteção do banco de destino;
- OAuth com respostas simuladas dos provedores, state, PKCE, cadastro/vínculo e configuração;
- preferências, resumo, filtro mensal, exportação;
- proteção de Views, CSRF, recursos privados, métodos HTTP e integridade dos recursos de frontend.

Arquivos de saída: resultados-npm-test.txt e resultados-dom.txt.

### Teste DOM suplementar

O script tests/ui-smoke.cjs usa jsdom apenas como ferramenta de validação, não como dependência do aplicativo. Para reproduzir, em uma instalação de testes com acesso ao npm, instale jsdom separadamente (por exemplo, em uma cópia do projeto com npm install --no-save --package-lock=false jsdom) e execute:

```powershell
node --experimental-vm-modules tests/ui-smoke.cjs
```

O teste executa os ES modules das nove Views, usa HTTP real e verifica interações/estado do DOM. A simulação não mede dimensões, aparência, renderização gráfica, animações nem compatibilidade de navegação real com provedores.

## Checklist manual antes da banca

Abra no navegador de destino, com um usuário fictício. Recomenda-se testar Chrome/Brave e modo responsivo do DevTools em 360, 550, 768 e 1366 px.

- [ ] Sem rolagem horizontal, textos truncados ou elementos sobrepostos.
- [ ] Todas as imagens e ícones aparecem; Karen mantém proporções por página.
- [ ] Login com e-mail, cadastro e demonstração. Botões sociais visíveis e sem recorte.
- [ ] Google e Discord reais: consentimento, retorno, sessão, cancelamento e vínculo.
- [ ] Home: seleção de humor e atalho para o Diário.
- [ ] Diário: múltiplas substâncias, atividades, detalhes, salvar, editar, excluir e filtrar histórico.
- [ ] Calendário: cores/bordas, dia atual na cor do humor, data selecionada, estrela vazada da cor do número, gráfico e navegação.
- [ ] Metas: criar, editar título, cinco marcos, contador após conclusão, novo uso e histórico.
- [ ] Perfil: contraste, lembrete, exportação, saída e exclusão de conta fictícia.
- [ ] Tab/Shift+Tab, Enter, Escape, foco visível e preferência de redução de movimento.
- [ ] Pare o servidor durante uma consulta: deverá aparecer feedback de falha; reinicie e repita.
- [ ] Execute npm.cmd test com MySQL iniciado.

## Limitações

Não foi possível abrir um navegador gráfico neste ambiente; a verificação estética foi feita na estrutura HTML, regras CSS, integridade dos recursos e interações em DOM simulado. A aparência final, leitores de tela, auditoria de segurança externa e desempenho em equipamentos reais precisam de avaliação. Login real Google/Discord depende do .env e da aprovação/configuração dos provedores. Não é validação clínica nem garantia de conformidade em produção.
