'use strict';

const usuario = require('../models/usuario.model');
const diario = require('../models/diario.model');
const metas = require('../models/meta.model');

/* Caso de uso: alterações no Diário e atualização de conquistas
   pertencem à mesma transação. Modelos não dependem circularmente. */
function upsert(user, id, body) {
    return usuario.write(user, async tx => {
        const result = await diario.upsert(user, id, body, tx);
        await metas.observe(user, tx);
        return result;
    });
}

function remove(user, id) {
    return usuario.write(user, async tx => {
        const result = await diario.remove(user, id, tx);
        await metas.observe(user, tx);
        return result;
    });
}

module.exports = { upsert, remove };
