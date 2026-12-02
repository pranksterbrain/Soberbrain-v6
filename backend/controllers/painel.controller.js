'use strict';

const painel = require('../models/painel.model');

const summary = ({ id }) => painel.summary(id);
const state = ({ id }) => painel.state(id);
const exportData = ({ id }) => painel.exportData(id);

module.exports = { summary, state, exportData };
