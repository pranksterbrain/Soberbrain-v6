'use strict';

const { fail } = require('../domain/errors');
const auth = require('../domain/auth');

/* 1. Cabeçalhos: dados privados nunca entram no cache.
   same-origin mantém o Origin válido nos formulários locais. */
function headers(res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Content-Security-Policy',
        "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    res.setHeader('Cache-Control', 'no-store');
    if (process.env.SOBER_SECURE === '1') {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    }
}

/* 2. CSRF: origem exata, Fetch Metadata e tipo JSON (preflight).
   Clientes de linha de comando não enviam Origin/Sec-Fetch-Site.
   Não emitimos cabeçalhos CORS; formulários externos não podem alterar dados. */
function sameOrigin(req) {
    if (['GET', 'HEAD'].includes(req.method)) return;

    const origin = req.headers.origin;
    const site = req.headers['sec-fetch-site'];
    const scheme = process.env.SOBER_SECURE === '1' ? 'https:' : 'http:';
    if ((origin && origin !== scheme + '//' + req.headers.host) ||
        (site && !['same-origin', 'none'].includes(site))) {
        fail('Origem inválida.', 403);
    }
    if ((origin || site) && req.headers['x-soberbrain-request'] !== '1') {
        fail('Solicitação inválida. Recarregue a página.', 403);
    }
}

function requireUser(req) {
    const id = auth.user(req);
    if (!id) fail('Entre na sua conta.', 401);
    return id;
}

/* 3. Limites de autenticação por IP; memória limitada e expiração. */
const attempts = new Map();
const WINDOW = 60000;
const MAX_KEYS = 10000;
const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
}, WINDOW);
timer.unref();

function rateLimit(req) {
    const key = req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    let item = attempts.get(key);
    if (!item || item.until <= now) {
        if (attempts.size >= MAX_KEYS) fail('Servidor ocupado. Tente novamente em instantes.', 429);
        item = { count: 0, until: now + WINDOW };
        attempts.set(key, item);
    }
    if (++item.count > 20) fail('Muitas tentativas. Tente novamente em um minuto.', 429);
}

module.exports = { headers, sameOrigin, requireUser, rateLimit };
