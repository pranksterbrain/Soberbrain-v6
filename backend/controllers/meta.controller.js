'use strict';

const metas = require('../models/meta.model');
const { identifier } = require('../domain/validation');

const list = ({ id }) => metas.tracked(id);
const create = ({ id, body }) => metas.upsert(id, null, body);
const update = ({ id, params, body }) => metas.upsert(id, identifier(params[0]), body);
const remove = ({ id, params }) => metas.remove(id, identifier(params[0]));

module.exports = { list, create, update, remove };
