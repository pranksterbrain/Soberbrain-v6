'use strict';
const { randomBytes, createPublicKey, verify } = require('node:crypto');

const providers = {
    google: {
        authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
        token: 'https://oauth2.googleapis.com/token',
        userinfo: 'https://openidconnect.googleapis.com/v1/userinfo',
        scope: 'openid email profile',
        identity: data => ({ id: data.sub, name: data.name, email: data.email, verified: data.email_verified === true })
    },
    discord: {
        authorize: 'https://discord.com/oauth2/authorize',
        token: 'https://discord.com/api/oauth2/token',
        userinfo: 'https://discord.com/api/v10/users/@me',
        scope: 'identify email',
        identity: data => ({ id: data.id, name: data.global_name || data.username, email: data.email, verified: data.verified === true })
    }
};

function configuration(provider) {
    if (!Object.hasOwn(providers, provider)) return null;
    const prefix = provider.toUpperCase();
    const clientId = process.env[prefix + '_CLIENT_ID'];
    const clientSecret = process.env[prefix + '_CLIENT_SECRET'];
    if (!clientId || !clientSecret) return null;
    let url;
    try {
        url = new URL(process.env[prefix + '_REDIRECT_URI'] ||
            'http://localhost:3000/api/auth/' + provider + '/callback');
    } catch { return null; }
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) ||
        url.username || url.password || url.search || url.hash ||
        url.pathname !== '/api/auth/' + provider + '/callback') return null;
    if (url.protocol === 'https:' && process.env.SOBER_SECURE !== '1') return null;
    return { ...providers[provider], clientId, clientSecret, redirect: url.href, origin: url.origin };
}

function publicStatus() {
    return Object.fromEntries(Object.keys(providers).map(p => [p, !!configuration(p)]));
}

function oauthError(code) {
    return Object.assign(new Error(code), { oauthCode: code });
}

// Google OIDC: valida assinatura, emissor, destinatário, expiração e nonce.
async function googleSubject(token, clientId, nonce) {
    if (typeof token !== 'string' || token.length > 20000) throw oauthError('provider');
    const parts = token.split('.');
    if (parts.length !== 3 || parts.some(p => !/^[A-Za-z0-9_-]+$/.test(p))) throw oauthError('provider');
    const [header, claims] = parts.slice(0,2).map(p => JSON.parse(Buffer.from(p, 'base64url').toString('utf8')));
    const now = Math.floor(Date.now() / 1000);
    if (header.alg !== 'RS256' || typeof header.kid !== 'string' || header.kid.length > 200 ||
        !['https://accounts.google.com','accounts.google.com'].includes(claims.iss) ||
        !(Array.isArray(claims.aud) ? claims.aud.includes(clientId) && claims.azp === clientId : claims.aud === clientId) ||
        (claims.azp && claims.azp !== clientId) ||
        !Number.isFinite(claims.exp) || claims.exp <= now ||
        !Number.isFinite(claims.iat) || claims.iat > now + 60 ||
        (claims.nbf !== undefined && (!Number.isFinite(claims.nbf) || claims.nbf > now + 60)) ||
        claims.nonce !== nonce || typeof claims.sub !== 'string' || !claims.sub) throw oauthError('provider');
    const response = await fetch('https://www.googleapis.com/oauth2/v3/certs', {
        redirect:'error', signal:AbortSignal.timeout(12000), headers:{Accept:'application/json'}
    });
    if (!response.ok) throw oauthError('provider');
    const { keys } = await response.json();
    const jwk = Array.isArray(keys) && keys.find(k => k.kid === header.kid && k.kty === 'RSA' &&
        (!k.alg || k.alg === 'RS256') && (!k.use || k.use === 'sig'));
    if (!jwk || !verify('RSA-SHA256', Buffer.from(parts[0] + '.' + parts[1]),
        createPublicKey({key:jwk,format:'jwk'}), Buffer.from(parts[2],'base64url'))) throw oauthError('provider');
    return claims.sub;
}

// Os tokens e perfis vêm diretamente dos endpoints HTTPS fixos dos provedores.
// Não aceitamos identidades, e-mails ou tokens enviados pelo navegador.
async function exchange(provider, config, code, verifier, nonce) {
    const response = await fetch(config.token, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body: new URLSearchParams({
            grant_type: 'authorization_code',
            client_id: config.clientId,
            client_secret: config.clientSecret,
            redirect_uri: config.redirect,
            code,
            code_verifier: verifier
        }),
        redirect: 'error',
        signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) throw oauthError('provider');
    const result = await response.json();
    if (typeof result.access_token !== 'string' || String(result.token_type).toLowerCase() !== 'bearer') {
        throw oauthError('provider');
    }
    const subject = provider === 'google' ? await googleSubject(result.id_token, config.clientId, nonce) : null;
    const profile = await fetch(config.userinfo, {
        headers: { Authorization: 'Bearer ' + result.access_token, Accept: 'application/json' },
        redirect: 'error',
        signal: AbortSignal.timeout(12000)
    });
    if (!profile.ok) throw oauthError('provider');
    const identity = config.identity(await profile.json());
    if (subject !== null && subject !== identity.id) throw oauthError('provider');
    return identity;
}

module.exports = { configuration, publicStatus, exchange, oauthError };
