'use strict';

const favoritos = require('../models/favorito.model');
const { month } = require('../domain/validation');

function list({ id, url }) {
    const value = url.searchParams.get('mes');
    return favoritos.list(id, undefined, value === null ? null : month(value));
}

const create = ({ id, params }) => favoritos.set(id, params[0], true);
const remove = ({ id, params }) => favoritos.set(id, params[0], false);

module.exports = { list, create, remove };
