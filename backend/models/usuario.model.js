'use strict';

const db = require('../config/connection');
const auth = require('../domain/auth');
const validation = require('../domain/validation');
const { fail } = require('../domain/errors');
const { randomBytes } = require('node:crypto');
const { today, add } = require('../domain/progresso');

/* Cadastro e autenticação. Não depende do navegador nem de HTTP. */
async function create(body) {
    const { nome, email, senha } = validation.registration(body);
    const hashed = await auth.hashAsync(senha);
    try {
        const result = await db.transaction(tx => tx.run(
            'INSERT INTO usuarios(nome,email,senha) VALUES(?,?,?)', nome, email, hashed
        ));
        return Number(result.lastInsertRowid);
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') fail('Não foi possível criar a conta.', 409);
        throw error;
    }
}

async function authenticate(body) {
    const { email, senha } = validation.credentials(body);
    const row = await db.get('SELECT id,senha FROM usuarios WHERE email=?', email);
    if (!await auth.check(senha, row?.senha)) fail('Credenciais inválidas.', 401);
    return row.id;
}

async function demo() {
    const hashed = await auth.hashAsync(randomBytes(24).toString('hex'));
    return db.transaction(async tx => {
        const result = await tx.run(
            'INSERT INTO usuarios(nome,email,senha) VALUES(?,?,?)',
            'Visitante', 'demo-' + randomBytes(12).toString('hex') + '@local.invalid', hashed
        );
        const id = Number(result.lastInsertRowid);
        const cannabis = await tx.get("SELECT id FROM substancias WHERE nome='Cannabis'");
        const nicotine = await tx.get("SELECT id FROM substancias WHERE nome='Nicotina'");
        await tx.run('INSERT INTO metas(usuario_id,titulo,tipo,substancia_id,inicio,dias) VALUES(?,?,?,?,?,?)',
            id, 'Meu primeiro passo', 'abstinencia', cannabis.id, add(today(), -12), 30);
        await tx.run('INSERT INTO metas(usuario_id,titulo,tipo,substancia_id,inicio,dias) VALUES(?,?,?,?,?,?)',
            id, 'Mais espaço para mim', 'abstinencia', nicotine.id, add(today(), -35), 30);
        // Dados inteiramente fictícios, em uma conta exclusiva desta demonstração.
        for (const [offset, mood, activity] of [[0, 2, 'Descanso'], [-1, 3, 'Estudo'], [-3, 1, 'Lazer'], [-5, 4, 'Social']]) {
            await tx.run('INSERT INTO registros(usuario_id,data,humor,atividade,nota) VALUES(?,?,?,?,?)',
                id, add(today(), offset), mood, activity, 'Exemplo fictício da demonstração.');
        }
        return id;
    });
}

/* Perfil e operações serializadas por usuário. */
async function profile(id, tx = db) {
    const result = await tx.get('SELECT id,nome,email FROM usuarios WHERE id=?', id);
    if (!result) fail('Entre na sua conta.', 401);
    return result;
}

async function lock(id, tx) {
    if (!await tx.get('SELECT id FROM usuarios WHERE id=? FOR UPDATE', id)) fail('Entre na sua conta.', 401);
}

function write(id, work) {
    return db.transaction(async tx => {
        await lock(id, tx);
        return work(tx);
    });
}

function update(id, body) {
    const name = validation.text(body.nome, 60, true);
    return write(id, async tx => {
        await tx.run('UPDATE usuarios SET nome=? WHERE id=?', name, id);
        return { ok: true };
    });
}

function remove(id) {
    return write(id, async tx => {
        await tx.run('DELETE FROM usuarios WHERE id=?', id);
        return { ok: true };
    });
}

module.exports = { create, authenticate, demo, profile, write, update, remove };
