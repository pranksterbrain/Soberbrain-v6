'use strict';

const view = require('../controllers/view.controller');
const auth = require('../domain/auth');
const { redirect } = require('../http/response');
const { fail } = require('../domain/errors');

/* URL pública preservada independentemente do caminho físico da View. */
const pages = {
    '/': 'index.html',
    '/index.html': 'index.html',
    '/login.html': 'login.html',
    '/pages/inicio.html': 'pages/inicio.html',
    '/pages/diario.html': 'pages/diario.html',
    '/pages/calendario.html': 'pages/calendario.html',
    '/pages/metas.html': 'pages/metas.html',
    '/pages/perfil.html': 'pages/perfil.html',
    '/pages/checkin.html': 'pages/checkin.html',
    '/pages/privacidade.html': 'pages/privacidade.html'
};

const publicPages = new Set(['/login.html', '/pages/inicio.html', '/pages/privacidade.html']);

function dispatch(req, res, path) {
    // Endereço fixo, sem acesso genérico a arquivos privados.
    if (path === '/manifest.json' || path === '/manifest.webmanifest') {
        return view.manifest(req, res);
    }
    if (Object.hasOwn(pages, path)) {
        if (!['GET', 'HEAD'].includes(req.method)) {
            res.setHeader('Allow', 'GET, HEAD');
            fail('Método inválido.', 405);
        }
        if (!publicPages.has(path) && !auth.user(req)) return redirect(res, '/login.html');
        return view.render(req, res, pages[path]);
    }
    if (/^\/(css|js|assets)\//.test(path)) return view.assets(req, res, path);
    fail('Página não encontrada.', 404);
}

module.exports = { dispatch, pages };
