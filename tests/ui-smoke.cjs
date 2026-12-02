'use strict';
/*
 * Teste suplementar com DOM simulado, sem avaliar geometria ou renderização.
 * Para reproduzir: disponibilize jsdom e execute com --experimental-vm-modules.
 * Requer MariaDB/MySQL local, cria e remove exclusivamente banco de teste.
 */
const { JSDOM, VirtualConsole } = require('jsdom');
const vm = require('node:vm');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { isolated, startServer } = require('./helpers/mysql');
const { today, add } = require('../backend/domain/progresso');
const root = path.resolve(__dirname, '../frontend');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function open(server, url, cookie) {
    const response = await fetch(server.base + url, { headers: cookie ? { Cookie: cookie } : {} });
    assert.equal(response.status, 200);
    const console = new VirtualConsole(), errors = [];
    console.on('jsdomError', error => errors.push(error));
    const dom = new JSDOM(await response.text(), {
        url: server.base + url, runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: console
    });
    const window = dom.window;
    window.fetch = (resource, config = {}) => fetch(new URL(resource, server.base), {
        ...config, headers: { ...config.headers, ...(cookie ? { Cookie: cookie } : {}) }
    });
    window.AbortSignal = AbortSignal;
    window.confirm = () => true;
    window.HTMLElement.prototype.scrollIntoView = () => {};
    window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    window.HTMLDialogElement.prototype.close = function () { this.open = false; };
    const context = dom.getInternalVMContext(), modules = new Map();
    function moduleFor(file) {
        if (!modules.has(file)) modules.set(file, new vm.SourceTextModule(fs.readFileSync(file, 'utf8'), { context, identifier: file }));
        return modules.get(file);
    }
    const entry = window.document.querySelector('script[type=module]').getAttribute('src');
    const main = moduleFor(path.join(root, entry.slice(1)));
    try {
        await main.link((specifier, ref) => moduleFor(path.resolve(path.dirname(ref.identifier), specifier)));
        await main.evaluate();
        const $ = selector => window.document.querySelector(selector);
        async function waitFor(predicate) {
            for (let i = 0; i < 80; i++) {
                if (predicate()) return;
                if (errors.length) throw errors[0];
                await sleep(25);
            }
            throw Error('Tempo esgotado: ' + url + ' / ' + ($('#error')?.textContent || 'sem mensagem'));
        }
        return { dom, window, $, errors, waitFor };
    } catch (error) { dom.window.close(); throw error; }
}

async function main() {
    const db = isolated();
    let server;
    try {
        server = await startServer(db);
        const { call } = server;
        const user = await call('cadastro', 'POST', { nome: 'Teste DOM', email: 'dom@local.invalid', senha: 'testesenha' });
        const cookie = user.cookie;
        const substances = (await call('substancias', 'GET', undefined, cookie)).data;
        const record = await call('registros', 'POST', { data: today(), humor: 3, atividades: ['Estudo'], substancias: [{ substancia_id: substances[0].id, consumo: 'sem_uso' }] }, cookie);
        const goal = await call('metas', 'POST', { titulo: 'Meta em andamento', tipo: 'abstinencia', substancia_id: substances[0].id, inicio: today(), dias: 10 }, cookie);
        const complete = await call('metas', 'POST', { titulo: 'Meta concluída', tipo: 'abstinencia', substancia_id: substances[1].id, inicio: add(today(), -10), dias: 5 }, cookie);
        assert.equal(record.status, 200); assert.equal(goal.status, 200); assert.equal(complete.status, 200);
        const checks = [
            ['/login.html', false, async ({ $, waitFor }) => {
                await waitFor(() => !$('#oauth-login-status')?.textContent.includes('Verificando'));
                assert.ok($('#login-google')); assert.ok($('#login-discord'));
                $('#toggle').click(); assert.equal($('#name-field').hidden, false);
            }],
            ['/pages/inicio.html', false, async ({ $ }) => {
                $('#questions').click(); assert.equal($('#questionnaire').hidden, false);
                $('#skip').click(); assert.equal($('#questionnaire').hidden, true);
            }],
            ['/', true, async ({ $, waitFor }) => {
                await waitFor(() => $('#home-stats .stat'));
                assert.equal($('#hello').textContent, 'Teste');
                $('[data-mood="3"]').click(); assert.match($('#start-diary').href, /humor=3/);
            }],
            ['/pages/diario.html', true, async ({ $, waitFor, window }) => {
                await waitFor(() => !$('#save-record').disabled);
                const select = $('#substance-select');
                select.value = String(substances[0].id); select.dispatchEvent(new window.Event('change')); $('#add-substance').click();
                select.value = String(substances[1].id); select.dispatchEvent(new window.Event('change')); $('#add-substance').click();
                assert.equal($('#substance-list').children.length, 2);
                assert.ok($('#activities input[value="Estudo"]'));
                assert.ok($('#records').textContent.includes('Estudo'));
            }],
            ['/pages/calendario.html', true, async ({ $, waitFor }) => {
                await waitFor(() => $('#calendar .day[data-mood="3"]') && !$('#favorite-day').disabled);
                const day = $('#calendar .day[data-mood="3"]');
                assert.ok(day.classList.contains('is-today'));
                $('#favorite-day').click();
                await waitFor(() => $('#favorite-day').getAttribute('aria-pressed') === 'true');
                $('#prev').click();
                await waitFor(() => !$('#next').disabled);
                $('#go-today').click();
                await waitFor(() => $('#calendar .day[data-mood="3"]'));
                assert.ok($('#activity-chart').textContent.includes('Estudo'));
            }],
            ['/pages/metas.html', true, async ({ $, waitFor }) => {
                await waitFor(() => $('#goals .counter') && $('#goals .milestones'));
                assert.equal($('#goals .milestones').children.length, 5);
                assert.equal($('#goals .counter').children.length, 4);
                $('#new').click(); assert.ok($('dialog').open);
                $('#cancel').click(); assert.ok(!$('dialog').open);
            }],
            ['/pages/perfil.html', true, async ({ $, waitFor, window }) => {
                const form = $('#preferences-form');
                await waitFor(() => !form.querySelector('button').disabled);
                form.elements.tema.value = 'contraste';
                form.dispatchEvent(new window.Event('submit', { cancelable: true }));
                await waitFor(() => window.document.documentElement.dataset.theme === 'contraste');
            }],
            ['/pages/checkin.html', true, async ({ $, waitFor }) => {
                $('[data-mood="2"]').click();
                assert.equal($('[data-mood="2"]').getAttribute('aria-pressed'), 'true');
                await waitFor(() => $('#user-name').textContent === 'Teste DOM');
            }],
            ['/pages/privacidade.html', false, async ({ $, waitFor }) => {
                await waitFor(() => $('#logout').hidden);
                assert.match($('.profile-link').href, /login.html/);
            }]
        ];
        for (const [url, authenticated, check] of checks) {
            const ui = await open(server, url, authenticated ? cookie : undefined);
            try { await check(ui); assert.deepEqual(ui.errors, []); console.log('OK DOM:', url); }
            finally { ui.dom.window.close(); }
        }
    } finally { await server?.stop(); await db.drop(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
