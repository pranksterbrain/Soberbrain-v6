'use strict';

const db = require('../config/connection');
const usuario = require('./usuario.model');
const validation = require('../domain/validation');

/* Favoritos independentes dos registros, sempre isolados por usuário. */
async function list(id, tx = db, range = null) {
    const rows = range
        ? await tx.all('SELECT data FROM favoritos_calendario WHERE usuario_id=? AND data>=? AND data<? ORDER BY data', id, range.start, range.end)
        : await tx.all('SELECT data FROM favoritos_calendario WHERE usuario_id=? ORDER BY data', id);
    return rows.map(row => row.data);
}

function set(id, value, favored) {
    const day = validation.date(value);
    return usuario.write(id, async tx => {
        if (favored) {
            await tx.run('INSERT INTO favoritos_calendario(usuario_id,data) VALUES(?,?) ON DUPLICATE KEY UPDATE data=data', id, day);
        } else {
            await tx.run('DELETE FROM favoritos_calendario WHERE usuario_id=? AND data=?', id, day);
        }
        return { ok: true, favorito: favored };
    });
}

module.exports = { list, set };
