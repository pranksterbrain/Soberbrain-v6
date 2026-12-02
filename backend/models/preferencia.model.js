'use strict';

const db = require('../config/connection');
const usuario = require('./usuario.model');
const { fail } = require('../domain/errors');

/* Preferências privadas e independentes dos registros sensíveis. */
async function read(id, tx = db) {
    const item = await tx.get('SELECT tema,lembrete_hora FROM preferencias_usuario WHERE usuario_id=?', id);
    return item || { tema: 'claro', lembrete_hora: null };
}

function update(id, body) {
    const tema = body.tema;
    const hora = body.lembrete_hora ?? null;
    if (!['claro', 'contraste'].includes(tema)) fail('Tema inválido.');
    if (hora !== null && (typeof hora !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(hora))) fail('Horário de lembrete inválido.');
    return usuario.write(id, async tx => {
        await tx.run(
            'INSERT INTO preferencias_usuario(usuario_id,tema,lembrete_hora) VALUES(?,?,?) ON DUPLICATE KEY UPDATE tema=VALUES(tema),lembrete_hora=VALUES(lembrete_hora)',
            id, tema, hora
        );
        return { tema, lembrete_hora: hora };
    });
}

module.exports = { read, update };
