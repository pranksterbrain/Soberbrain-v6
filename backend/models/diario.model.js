const db = require('../config/connection');
const { activities } = require('../domain/catalogos');
const validation = require('../domain/validation');
const catalogo = require('./substancia.model');
const { fail } = require('../domain/errors');

async function list(user, tx = db, range = null) {
    const { all } = tx;
    // O calendário solicita apenas o mês exibido; exportação mantém o histórico inteiro.
    const where = 'r.usuario_id=?' + (range ? ' AND r.data>=? AND r.data<?' : '');
    const params = range ? [user, range.start, range.end] : [user];
    const rows = await all('SELECT r.*, s.nome AS substancia FROM registros r LEFT JOIN substancias s ON s.id=r.substancia_id WHERE ' + where + ' ORDER BY r.data DESC,r.id DESC', ...params);
    const details = new Map((await all('SELECT d.* FROM diario_detalhes d JOIN registros r ON r.id=d.registro_id WHERE ' + where, ...params)).map(d => [d.registro_id, d]));
    const group = rows => {
        const map = new Map();
        for (const row of rows) {
            if (!map.has(row.registro_id)) map.set(row.registro_id, []);
            map.get(row.registro_id).push(row);
        }
        return map;
    };
    const substances = group(await all('SELECT d.*,s.nome AS substancia FROM diario_substancias d JOIN registros r ON r.id=d.registro_id JOIN substancias s ON s.id=d.substancia_id WHERE ' + where + ' ORDER BY d.substancia_id', ...params));
    const acts = group(await all('SELECT a.* FROM diario_atividades a JOIN registros r ON r.id=a.registro_id WHERE ' + where + ' ORDER BY a.atividade', ...params));
    return rows.map(r => {
        const extended = details.has(r.id);
        const subs = extended ? (substances.get(r.id) || []) : r.substancia_id ? [{substancia_id:r.substancia_id, substancia:r.substancia, consumo:r.consumo, quantidade:r.quantidade, horario:'', contexto:'', vontade:null}] : [];
        const atividades = extended ? (acts.get(r.id) || []).map(a => a.atividade) : r.atividade ? [r.atividade] : [];
        const d = details.get(r.id) || {};
        // Keep legacy scalar properties for existing clients; arrays are authoritative.
        return {...r, substancia_id:subs[0]?.substancia_id ?? null, substancia:subs[0]?.substancia ?? null, consumo:subs[0]?.consumo ?? null, quantidade:subs[0]?.quantidade ?? '', atividade:atividades[0] ?? null, substancias:subs, atividades, sono:d.sono ?? null, energia:d.energia ?? null, estresse:d.estresse ?? null};
    });
}

/* Projeção mínima: sem notas, quantidades, detalhes nem nomes.
   Evita carregar textos sensíveis e montar todo o Diário para calcular metas. */
async function progressRows(user, tx = db) {
    const rows = await tx.all(
        `SELECT r.data,r.humor,
                 CASE WHEN d.registro_id IS NULL THEN r.atividade ELSE NULL END AS atividade,
                 CASE WHEN d.registro_id IS NULL THEN r.substancia_id ELSE NULL END AS substancia_id,
                 CASE WHEN d.registro_id IS NULL THEN r.consumo ELSE NULL END AS consumo
          FROM registros r LEFT JOIN diario_detalhes d ON d.registro_id=r.id
          WHERE r.usuario_id=?
          UNION ALL
          SELECT r.data,NULL,a.atividade,NULL,NULL
          FROM diario_atividades a JOIN registros r ON r.id=a.registro_id WHERE r.usuario_id=?
          UNION ALL
          SELECT r.data,NULL,NULL,s.substancia_id,s.consumo
          FROM diario_substancias s JOIN registros r ON r.id=s.registro_id WHERE r.usuario_id=?`,
        user, user, user
    );
    // UNION/CASE pode promover inteiros para DECIMAL, retornado como string pelo driver.
    return rows.map(row => ({
        ...row,
        humor: row.humor == null ? null : Number(row.humor),
        substancia_id: row.substancia_id == null ? null : Number(row.substancia_id)
    }));
}

async function save(user, id, entry, tx) {
    if (!tx) return db.transaction(connection => save(user, id, entry, connection));
    const { get, run } = tx;
    if (id != null) {
        if (!await get('SELECT id FROM registros WHERE id=? AND usuario_id=? FOR UPDATE', id,user)) throw Object.assign(new Error('Registro não encontrado.'), {status:404});
        await run('UPDATE registros SET data=?,humor=?,nota=?,atividade=NULL,substancia_id=NULL,consumo=NULL,quantidade=\'\' WHERE id=? AND usuario_id=?',entry.data,entry.humor,entry.nota,id,user);
        await run('DELETE FROM diario_detalhes WHERE registro_id=?',id);
        await run('DELETE FROM diario_atividades WHERE registro_id=?',id);
        await run('DELETE FROM diario_substancias WHERE registro_id=?',id);
    } else {
        id = (await run('INSERT INTO registros(usuario_id,data,humor,nota) VALUES(?,?,?,?)',user,entry.data,entry.humor,entry.nota)).lastInsertRowid;
    }
    await run('INSERT INTO diario_detalhes(registro_id,sono,energia,estresse) VALUES(?,?,?,?)',id,entry.sono,entry.energia,entry.estresse);
    for (const a of entry.atividades) await run('INSERT INTO diario_atividades(registro_id,atividade) VALUES(?,?)',id,a);
    for (const s of entry.substancias) await run('INSERT INTO diario_substancias(registro_id,substancia_id,consumo,quantidade,horario,contexto,vontade) VALUES(?,?,?,?,?,?,?)',id,s.substancia_id,s.consumo,s.quantidade,s.horario,s.contexto,s.vontade);
    return {ok:true,id};
}
/* Entrada validada e gravação integral, inclusive clientes legados. */
async function upsert(user, id, body, tx) {
    const entry = validation.entry(body, await catalogo.ids(tx));
    let result;
    if (validation.extended(body)) {
        result = await save(user, id, entry, tx);
    } else {
        if (id !== null) {
            if (!await tx.get('SELECT id FROM registros WHERE id=? AND usuario_id=? FOR UPDATE', id, user)) fail('Registro não encontrado.', 404);
            if (await tx.get('SELECT registro_id FROM diario_detalhes WHERE registro_id=?', id)) fail('Abra o Diário atualizado para editar este registro.', 409);
        }
        const { data, humor, atividade, nota, quantidade, substancia_id, consumo } = entry;
        if (id !== null) {
            await tx.run('UPDATE registros SET data=?,humor=?,atividade=?,nota=?,quantidade=?,substancia_id=?,consumo=? WHERE id=? AND usuario_id=?',
                data, humor, atividade, nota, quantidade, substancia_id, consumo, id, user);
        } else {
            const row = await tx.run('INSERT INTO registros(usuario_id,data,humor,atividade,nota,quantidade,substancia_id,consumo) VALUES(?,?,?,?,?,?,?,?)',
                user, data, humor, atividade, nota, quantidade, substancia_id, consumo);
            id = Number(row.lastInsertRowid);
        }
        result = { ok: true, id };
    }
    return result;
}

async function remove(user, id, tx) {
    if (!(await tx.run('DELETE FROM registros WHERE id=? AND usuario_id=?', id, user)).changes) fail('Registro não encontrado.', 404);
    return { ok: true };
}

function history(user, range) {
    return db.transaction(tx => list(user, tx, range));
}

module.exports = { list, history, progressRows, upsert, remove, activities };
