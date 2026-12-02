'use strict';

const usuario = require('../models/usuario.model');
const auth = require('../domain/auth');
const preferencias = require('../models/preferencia.model');

/* Controllers traduzem HTTP em operações do Model. Não contêm SQL. */
async function cadastro({ req, res, body }) {
    const id = await usuario.create(body);
    auth.login(req, res, id);
    return { ok: true };
}

async function login({ req, res, body }) {
    const id = await usuario.authenticate(body);
    auth.login(req, res, id);
    return { ok: true };
}

async function demo({ req, res }) {
    const id = await usuario.demo();
    auth.login(req, res, id);
    return { ok: true };
}

function logout({ req, res }) {
    auth.logout(req, res);
    return { ok: true };
}

const profile = async ({ id }) => ({ ...await usuario.profile(id), preferencias: await preferencias.read(id) });
const update = ({ id, body }) => usuario.update(id, body);

async function remove({ req, res, id }) {
    const result = await usuario.remove(id);
    auth.revoke(id);
    auth.logout(req, res);
    return result;
}

module.exports = { cadastro, login, demo, logout, profile, update, remove };
