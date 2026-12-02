'use strict';

const db = require('../config/connection');

function list(tx = db) {
    return tx.all('SELECT id,nome,categoria FROM substancias ORDER BY categoria,nome');
}

async function ids(tx = db) {
    return new Set((await tx.all('SELECT id FROM substancias')).map(row => row.id));
}

module.exports = { list, ids };
