'use strict';
const { randomBytes } = require('node:crypto');
const db = require('../config/connection');
const auth = require('../domain/auth');
const { oauthError } = require('../domain/oauth-provider');
const providers = ['google', 'discord'];

async function account(provider, identity, linkUser = null) {
    if (!providers.includes(provider) ||
        typeof identity.id !== 'string' || !identity.id || identity.id.length > 255) throw oauthError('provider');
    try {
        return await db.transaction(async tx => {
            const existing = await tx.get(
                'SELECT usuario_id FROM usuarios_oauth WHERE provedor=? AND provedor_id=? FOR UPDATE',
                provider, identity.id
            );
            if (existing) {
                if (linkUser !== null && existing.usuario_id !== linkUser) throw oauthError('collision');
                return { id: existing.usuario_id, created: false };
            }
            // E-mail verificado é necessário para novas identidades.
            const email = typeof identity.email === 'string' ? identity.email.trim().toLowerCase() : '';
            if (!identity.verified || email.length > 120 || !/^\S+@\S+\.\S+$/.test(email)) throw oauthError('email');
            let id = linkUser;
            let created = false;
            if (id !== null) {
                if (!await tx.get('SELECT id FROM usuarios WHERE id=? FOR UPDATE', id)) throw oauthError('session');
                if (await tx.get('SELECT id FROM usuarios_oauth WHERE usuario_id=? AND provedor=? FOR UPDATE', id, provider)) {
                    throw oauthError('already');
                }
            } else {
                // Não vincula automaticamente contas só porque o e-mail coincide.
                if (await tx.get('SELECT id FROM usuarios WHERE email=? FOR UPDATE', email)) throw oauthError('existing');
                const name = (typeof identity.name === 'string' ? identity.name.trim().slice(0, 60) : '') || 'Meu espaço';
                const user = await tx.run('INSERT INTO usuarios(nome,email,senha) VALUES(?,?,?)',
                    name, email, await auth.hashAsync(randomBytes(32).toString('hex')));
                id = Number(user.lastInsertRowid);
                created = true;
            }
            await tx.run('INSERT INTO usuarios_oauth(usuario_id,provedor,provedor_id) VALUES(?,?,?)',
                id, provider, identity.id);
            return { id, created };
        });
    } catch (e) {
        if (e.code === 'ER_DUP_ENTRY' || e.code === 'ER_LOCK_DEADLOCK') throw oauthError('collision');
        throw e;
    }
}

async function connections(id) {
    const rows = await db.all('SELECT provedor FROM usuarios_oauth WHERE usuario_id=?', id);
    return Object.fromEntries(providers.map(p => [p, rows.some(r => r.provedor === p)]));
}
module.exports = { account, connections };
