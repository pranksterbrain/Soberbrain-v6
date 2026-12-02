'use strict';

const db = require('../config/connection');
const usuario = require('./usuario.model');
const metas = require('./meta.model');
const diario = require('./diario.model');
const favoritos = require('./favorito.model');
const preferencia = require('./preferencia.model');
const { today } = require('../domain/progresso');

/* Resumo econômico: não transfere todo o histórico para a Home. */
async function summary(id) {
    return db.transaction(async tx => {
        const u = { ...await usuario.profile(id, tx), preferencias: await preferencia.read(id, tx) };
        const counts = await tx.get('SELECT COUNT(*) AS registros,COUNT(DISTINCT data) AS dias FROM registros WHERE usuario_id=?', id);
        const goal = await tx.get('SELECT COUNT(*) AS total FROM metas WHERE usuario_id=?', id);
        return { usuario: u, registros: Number(counts.registros), dias: Number(counts.dias), metas: Number(goal.total), hoje: today() };
    });
}

/* Contrato anterior preservado para clientes e exportação. */
function state(id) {
    return db.transaction(async tx => ({
        usuario: { nome: (await usuario.profile(id, tx)).nome },
        metas: await metas.list(id, tx),
        registros: await diario.list(id, tx),
        hoje: today()
    }));
}

function exportData(id) {
    return db.transaction(async tx => {
        const { nome, email } = await usuario.profile(id, tx);
        return {
            perfil: { nome, email },
            preferencias: await preferencia.read(id, tx),
            metas: await metas.list(id, tx),
            registros: await diario.list(id, tx),
            favoritos_calendario: await favoritos.list(id, tx),
            contas_conectadas: await tx.all('SELECT provedor,provedor_id FROM usuarios_oauth WHERE usuario_id=? ORDER BY provedor', id)
        };
    });
}

module.exports = { summary, state, exportData };
