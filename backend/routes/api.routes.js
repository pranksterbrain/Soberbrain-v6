'use strict';

const usuario = require('../controllers/usuario.controller');
const diario = require('../controllers/diario.controller');
const metas = require('../controllers/meta.controller');
const calendario = require('../controllers/calendario.controller');
const painel = require('../controllers/painel.controller');
const preferencia = require('../controllers/preferencia.controller');
const oauth = require('../controllers/oauth.controller');
const security = require('../middleware/security');
const { jsonBody } = require('../http/request');
const { json } = require('../http/response');
const { fail } = require('../domain/errors');

/* Tabela de roteamento. A rota só seleciona o controller. */
const routes = [
    { method: 'POST', path: /^\/api\/cadastro$/, action: usuario.cadastro, public: true, limit: true },
    { method: 'POST', path: /^\/api\/login$/, action: usuario.login, public: true, limit: true },
    { method: 'POST', path: /^\/api\/demo$/, action: usuario.demo, public: true, limit: true },
    { method: 'POST', path: /^\/api\/sair$/, action: usuario.logout },
    { method: 'GET', path: /^\/api\/perfil$/, action: usuario.profile },
    { method: 'PUT', path: /^\/api\/perfil$/, action: usuario.update },
    { method: 'DELETE', path: /^\/api\/perfil$/, action: usuario.remove },
    { method: 'GET', path: /^\/api\/preferencias$/, action: preferencia.read },
    { method: 'PUT', path: /^\/api\/preferencias$/, action: preferencia.update },
    { method: 'GET', path: /^\/api\/substancias$/, action: diario.substances },
    { method: 'GET', path: /^\/api\/registros$/, action: diario.list },
    { method: 'POST', path: /^\/api\/registros$/, action: diario.create },
    { method: 'PUT', path: /^\/api\/registros\/(\d+)$/, action: diario.update },
    { method: 'DELETE', path: /^\/api\/registros\/(\d+)$/, action: diario.remove },
    { method: 'GET', path: /^\/api\/metas$/, action: metas.list },
    { method: 'POST', path: /^\/api\/metas$/, action: metas.create },
    { method: 'PUT', path: /^\/api\/metas\/(\d+)$/, action: metas.update },
    { method: 'DELETE', path: /^\/api\/metas\/(\d+)$/, action: metas.remove },
    { method: 'GET', path: /^\/api\/favoritos-calendario$/, action: calendario.list },
    { method: 'PUT', path: /^\/api\/favoritos-calendario\/([^/]+)$/, action: calendario.create },
    { method: 'DELETE', path: /^\/api\/favoritos-calendario\/([^/]+)$/, action: calendario.remove },
    { method: 'GET', path: /^\/api\/resumo$/, action: painel.summary },
    { method: 'GET', path: /^\/api\/estado$/, action: painel.state },
    { method: 'GET', path: /^\/api\/exportar$/, action: painel.exportData }
];

async function dispatch(req, res, path, url) {
    security.sameOrigin(req);
    if (path.startsWith('/api/auth/')) {
        if (req.method === 'POST') {
            security.rateLimit(req);
            await jsonBody(req);
        }
        return oauth(req, res, path, url);
    }

    const candidates = routes.filter(route => route.path.test(path));
    if (!candidates.length) fail('Rota não encontrada.', 404);
    const route = candidates.find(route => route.method === req.method);
    if (!route) {
        res.setHeader('Allow', candidates.map(r => r.method).join(', '));
        fail('Método inválido.', 405);
    }
    if (route.limit) security.rateLimit(req);
    const id = route.public ? null : security.requireUser(req);
    const body = req.method === 'GET' ? {} : await jsonBody(req);
    const params = path.match(route.path).slice(1);
    return json(res, await route.action({ req, res, id, params, body, url }));
}

module.exports = { dispatch, routes };
