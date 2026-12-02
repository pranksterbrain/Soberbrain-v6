'use strict';

const { randomBytes, scrypt, scryptSync, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const derive = promisify(scrypt);

/* 1. Senhas: formato compatível com a versão anterior.
   A variante síncrona serve exclusivamente aos utilitários de migração/teste. */
function hash(password) {
    const salt = randomBytes(16).toString('hex');
    return salt + ':' + scryptSync(password, salt, 64).toString('hex');
}

async function hashAsync(password) {
    const salt = randomBytes(16).toString('hex');
    const key = await derive(password, salt, 64);
    return salt + ':' + key.toString('hex');
}

const dummy = '0'.repeat(32) + ':' + '0'.repeat(128);

async function check(password, stored) {
    const valid = typeof stored === 'string' && /^[a-f0-9]{32}:[a-f0-9]{128}$/i.test(stored);
    const [salt, key] = (valid ? stored : dummy).split(':');
    const candidate = await derive(password, salt, 64);
    return timingSafeEqual(Buffer.from(key, 'hex'), candidate) && valid;
}

/* 2. Sessões de curta duração, apenas em memória.
   Nenhum token ou senha é enviado no JSON. */
const sessions = new Map();
const TTL = 86400000;
const MAX_SESSIONS = 10000;

const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, session] of sessions) {
        if (session.exp <= now) sessions.delete(key);
    }
}, 60000);
cleanup.unref();

function token(req) {
    return (req.headers.cookie || '').match(/(?:^|;\s*)sb=([a-f0-9]{64})(?:;|$)/)?.[1];
}

function user(req) {
    const key = token(req);
    const session = sessions.get(key);
    if (!session) return null;
    if (session.exp <= Date.now()) {
        sessions.delete(key);
        return null;
    }
    return session.id;
}

function setCookie(res, cookie) {
    const current = res.getHeader('Set-Cookie');
    res.setHeader('Set-Cookie', [...(Array.isArray(current) ? current : current ? [current] : []), cookie]);
}

const secure = () => process.env.SOBER_SECURE === '1' ? '; Secure' : '';

function login(req, res, id, sameSite = 'Strict') {
    sessions.delete(token(req));
    if (sessions.size >= MAX_SESSIONS) {
        // Remove as sessões mais antigas, mantendo o uso de memória limitado.
        while (sessions.size >= MAX_SESSIONS) sessions.delete(sessions.keys().next().value);
    }
    const key = randomBytes(32).toString('hex');
    sessions.set(key, { id, exp: Date.now() + TTL });
    setCookie(res, `sb=${key}; HttpOnly; SameSite=${sameSite}; Path=/; Max-Age=86400${secure()}`);
}

function logout(req, res) {
    sessions.delete(token(req));
    setCookie(res, 'sb=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0' + secure());
}

function revoke(id) {
    for (const [key, session] of sessions) {
        if (session.id === id) sessions.delete(key);
    }
}

module.exports = { hash, hashAsync, check, token, user, login, logout, revoke };
