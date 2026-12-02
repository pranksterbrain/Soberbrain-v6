'use strict';

const diario = require('../models/diario.model');
const jornada = require('../services/jornada.service');
const catalogo = require('../models/substancia.model');
const { identifier, month } = require('../domain/validation');

function list({ id, url }) {
    const value = url.searchParams.get('mes');
    return diario.history(id, value === null ? null : month(value));
}

const create = ({ id, body }) => jornada.upsert(id, null, body);
const update = ({ id, params, body }) => jornada.upsert(id, identifier(params[0]), body);
const remove = ({ id, params }) => jornada.remove(id, identifier(params[0]));
const substances = () => catalogo.list();

module.exports = { list, create, update, remove, substances };
