'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { isolated, startServer } = require('./helpers/mysql');
const { today } = require('../backend/domain/progresso');

test('MVC: preferências privadas, resumo, filtro mensal e exportação', async () => {
    const database = isolated();
    let server;
    try {
        server = await startServer(database);
        const { call } = server;
        const a = await call('cadastro', 'POST', { nome: 'Teste A', email: 'a@local.invalid', senha: 'testesenha' });
        const b = await call('cadastro', 'POST', { nome: 'Teste B', email: 'b@local.invalid', senha: 'testesenha' });
        assert.equal(a.status, 200);
        assert.equal(b.status, 200);
        assert.deepEqual((await call('preferencias', 'GET', undefined, a.cookie)).data, { tema: 'claro', lembrete_hora: null });
        assert.equal((await call('preferencias', 'PUT', { tema: 'inventado' }, a.cookie)).status, 400);
        assert.equal((await call('preferencias', 'PUT', { tema: 'claro', lembrete_hora: '29:00' }, a.cookie)).status, 400);
        const preferences = { tema: 'contraste', lembrete_hora: '20:00' };
        assert.deepEqual((await call('preferencias', 'PUT', preferences, a.cookie)).data, preferences);
        assert.deepEqual((await call('perfil', 'GET', undefined, a.cookie)).data.preferencias, preferences);
        assert.deepEqual((await call('preferencias', 'GET', undefined, b.cookie)).data, { tema: 'claro', lembrete_hora: null });
        const now = today();
        for (const data of ['2024-01-15', now]) {
            assert.equal((await call('registros', 'POST', { data, humor: 3 }, a.cookie)).status, 200);
            assert.equal((await call('favoritos-calendario/' + data, 'PUT', undefined, a.cookie)).status, 200);
        }
        const records = await call('registros?mes=' + now.slice(0, 7), 'GET', undefined, a.cookie);
        assert.equal(records.data.length, 1);
        assert.equal(records.data[0].data, now);
        assert.equal((await call('registros?mes=2024-13', 'GET', undefined, a.cookie)).status, 400);
        assert.equal((await call('favoritos-calendario?mes=' + now.slice(0, 7), 'GET', undefined, a.cookie)).data.length, 1);
        const summary = (await call('resumo', 'GET', undefined, a.cookie)).data;
        assert.equal(summary.registros, 2);
        assert.equal(summary.dias, 2);
        assert.equal(summary.metas, 0);
        assert.equal((await call('resumo', 'GET', undefined, b.cookie)).data.registros, 0);
        const exported = (await call('exportar', 'GET', undefined, a.cookie)).data;
        assert.deepEqual(exported.preferencias, preferences);
        assert.equal(exported.registros.length, 2);
        assert.equal(exported.favoritos_calendario.length, 2);
    } finally { await server?.stop(); await database.drop(); }
});

test('MVC: proteção de views, rotas, origem e arquivos públicos', async () => {
    const database = isolated();
    let server;
    try {
        server = await startServer(database);
        const { base, call } = server;
        const privatePage = await fetch(base + '/pages/calendario.html', { redirect: 'manual' });
        assert.equal(privatePage.status, 303);
        assert.equal(privatePage.headers.get('location'), '/login.html');
        assert.equal((await call('registros')).status, 401);
        const response = await fetch(base + '/login.html');
        assert.equal(response.status, 200);
        assert.match(response.headers.get('content-security-policy'), /script-src 'self'/);
        assert.equal(response.headers.get('cache-control'), 'no-store');
        const a = await call('cadastro', 'POST', { nome: 'Teste A', email: 'a@local.invalid', senha: 'testesenha' });
        const headers = { Cookie: a.cookie, 'Content-Type': 'application/json', Origin: base, 'Sec-Fetch-Site': 'same-origin' };
        const payload = { method: 'PUT', body: JSON.stringify({ nome: 'Novo nome' }) };
        assert.equal((await fetch(base + '/api/perfil', { ...payload, headers })).status, 403);
        assert.equal((await fetch(base + '/api/perfil', { ...payload, headers: { ...headers, Origin: 'https://outro.invalid', 'X-Soberbrain-Request': '1' } })).status, 403);
        assert.equal((await fetch(base + '/api/perfil', { ...payload, headers: { ...headers, 'X-Soberbrain-Request': '1' } })).status, 200);
        assert.equal((await fetch(base + '/pages/calendario.html', { headers: { Cookie: a.cookie } })).status, 200);
        assert.equal((await fetch(base + '/.env')).status, 404);
        assert.equal((await fetch(base + '/backend/config/database.js')).status, 404);
        assert.equal((await fetch(base + '/api/perfil', { method: 'PATCH' })).status, 405);
        const css = await fetch(base + '/css/core/base.css');
        assert.equal(css.status, 200);
        assert.match(css.headers.get('content-type'), /text\/css/);
    } finally { await server?.stop(); await database.drop(); }
});
