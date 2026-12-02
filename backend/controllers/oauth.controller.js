'use strict';
const { randomBytes, createHash, timingSafeEqual } = require('node:crypto');
const auth = require('../domain/auth');
const oauth = require('../domain/oauth-provider');
const identities = require('../models/oauth.model');
const { json, redirect } = require('../http/response');

const pending = new Map();
const TTL = 10 * 60 * 1000;
const MAX_PENDING = 2000;
const COOKIE = 'sb_oauth';
const cookieValue = req => (req.headers.cookie || '').match(/(?:^|;\s*)sb_oauth=([a-f0-9]{64})(?:;|$)/)?.[1];
const nonce = () => randomBytes(32).toString('hex');

function cookie(res, value, secure, maxAge) {
    const old = res.getHeader('Set-Cookie');
    const next = COOKIE + '=' + value + '; HttpOnly; SameSite=Lax; Path=/api/auth/; Max-Age=' + maxAge + (secure ? '; Secure' : '');
    res.setHeader('Set-Cookie', [...(Array.isArray(old) ? old : old ? [old] : []), next]);
}
function back(res, code, link = false) {
    redirect(res, (link ? '/pages/perfil.html' : '/login.html') + '?oauth=' + encodeURIComponent(code));
}
function equal(a, b) {
    return typeof a === 'string' && typeof b === 'string' && a.length === b.length &&
        timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

async function route(req, res, path, url) {
    const method = req.method;
    if (path === '/api/auth/providers' && method === 'GET') {
        return json(res, oauth.publicStatus());
    }
    if (path === '/api/auth/connections' && method === 'GET') {
        const id = auth.user(req);
        if (!id) return json(res, { erro: 'Entre na sua conta.' }, 401);
        return json(res, await identities.connections(id));
    }
    const match = path.match(/^\/api\/auth\/(google|discord)(?:\/(callback|link))?$/);
    if (!match) return json(res, { erro: 'Rota não encontrada.' }, 404);
    const [, provider, action] = match;
    const config = oauth.configuration(provider);
    const link = action === 'link';
    if (!config) return link ? json(res, { erro: 'Método não configurado.' }, 503) : back(res, 'disabled');
    const secure = config.origin.startsWith('https:');
    if (req.headers.host !== new URL(config.origin).host) return link
        ? json(res, { erro: 'Abra o endereço localhost configurado.' }, 400)
        : back(res, 'host');

    if (action !== 'callback') {
        if (method !== (link ? 'POST' : 'GET')) return json(res, { erro: 'Método inválido.' }, 405);
        const linkUser = link ? auth.user(req) : null;
        if (link && (!linkUser || req.headers.origin !== config.origin)) {
            return json(res, { erro: 'Entre novamente na sua conta e confirme o endereço do site.' }, 403);
        }
        const now = Date.now();
        for (const [key, item] of pending) if (item.expires <= now) pending.delete(key);
        if (pending.size >= MAX_PENDING) return link ? json(res, { erro: 'Muitas tentativas. Aguarde.' }, 429) : back(res, 'busy');
        // Uma única tentativa ativa por cookie; o estado não pode ser reutilizado.
        const previous = cookieValue(req);
        if (previous) for (const [key, item] of pending) if (item.browser === previous) pending.delete(key);
        const state = nonce(), browser = nonce(), oidcNonce = nonce(), verifier = randomBytes(32).toString('base64url');
        const challenge = createHash('sha256').update(verifier).digest('base64url');
        pending.set(state, { provider, browser, verifier, oidcNonce, expires: now + TTL, linkUser,
            session: link ? auth.token(req) : null });
        cookie(res, browser, secure, TTL / 1000);
        const target = new URL(config.authorize);
        target.search = new URLSearchParams({
            client_id: config.clientId, redirect_uri: config.redirect,
            response_type: 'code', scope: config.scope, state,
            code_challenge: challenge, code_challenge_method: 'S256',
            ...(provider === 'google' ? { nonce:oidcNonce } : {})
        });
        return link ? json(res, { url: target.href }) : redirect(res, target.href);
    }

    if (method !== 'GET') return json(res, { erro: 'Método inválido.' }, 405);
    const state = url.searchParams.get('state');
    const attempt = pending.get(state);
    const linking = attempt?.linkUser != null;
    if (!attempt || attempt.expires <= Date.now() || attempt.provider !== provider ||
        !equal(cookieValue(req), attempt.browser)) return back(res, 'state', linking);
    pending.delete(state);
    cookie(res, '', secure, 0);
    const code = url.searchParams.get('code');
    if (url.searchParams.has('error') || !code || code.length > 4096) return back(res, 'cancelled', linking);
    const original = { headers: { cookie: 'sb=' + (attempt.session || '') } };
    if (linking && auth.user(original) !== attempt.linkUser) return back(res, 'session', true);
    try {
        const identity = await oauth.exchange(provider, config, code, attempt.verifier, attempt.oidcNonce);
        // Verifica a sessão original novamente depois da chamada externa.
        if (linking && auth.user(original) !== attempt.linkUser) return back(res, 'session', true);
        const result = await identities.account(provider, identity, attempt.linkUser);
        // SameSite=Lax permite que a sessão recém-criada seja enviada no retorno OAuth.
        auth.login(linking ? original : req, res, result.id, 'Lax');
        cookie(res, '', secure, 0);
        return redirect(res, linking ? '/pages/perfil.html?oauth=linked' :
            result.created ? '/pages/inicio.html' : '/');
    } catch (e) {
        return back(res, e.oauthCode || 'provider', linking);
    }
}
module.exports = route;
