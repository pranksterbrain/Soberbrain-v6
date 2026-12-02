'use strict';

const preferencia = require('../models/preferencia.model');

const read = ({ id }) => preferencia.read(id);
const update = ({ id, body }) => preferencia.update(id, body);

module.exports = { read, update };
