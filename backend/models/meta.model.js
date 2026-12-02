'use strict';

const db = require('../config/connection');
const usuario = require('./usuario.model');
const diario = require('./diario.model');
const catalogo = require('./substancia.model');
const validation = require('../domain/validation');
const { fail } = require('../domain/errors');
const { today, add, diff, progress } = require('../domain/progresso');

/* 1. Modelo de leitura */
async function list(id, tx = db, records) {
    const metas = await tx.all(
        'SELECT m.*,s.nome AS substancia FROM metas m LEFT JOIN substancias s ON s.id=m.substancia_id WHERE m.usuario_id=? ORDER BY m.id DESC', id
    );
    if (!metas.length) return [];
    if (!records) records = await diario.progressRows(id, tx);
    const history = await tx.all('SELECT c.meta_id,c.ciclo,c.data FROM conquistas c JOIN metas m ON m.id=c.meta_id WHERE m.usuario_id=? ORDER BY c.data DESC,c.id DESC', id);
    const grouped = new Map();
    for (const row of history) {
        if (!grouped.has(row.meta_id)) grouped.set(row.meta_id, []);
        grouped.get(row.meta_id).push({ ciclo: row.ciclo, data: row.data });
    }
    const now = today();
    return metas.map(m => ({ ...m, progresso: progress(m, records, now), conquistas: grouped.get(m.id) || [] }));
}

/* 2. Conquistas: idempotentes, inclusive entre acessos à página. */
async function observe(id, tx, returnList = false) {
    const records = await diario.progressRows(id, tx);
    const metas = await list(id, tx, records);
    let changed = false;
    const now = today();
    const save = async (meta, cycle, day) => {
        if (meta.conquistas.some(item => item.ciclo === cycle)) return;
        await tx.run('INSERT INTO conquistas(meta_id,ciclo,data) VALUES(?,?,?) ON DUPLICATE KEY UPDATE id=id',
            meta.id, cycle, day);
        changed = true;
    };
    for (const m of metas) {
        if (m.tipo === 'abstinencia') {
            const uses = [...new Set(records.filter(r => r.substancia_id === m.substancia_id &&
                r.consumo === 'uso' && r.data >= m.inicio && r.data <= now).map(r => r.data))].sort();
            let anchor = m.inicio;
            for (const data of uses) {
                if (diff(anchor, data) > m.dias) await save(m, anchor, add(anchor, m.dias));
                anchor = data;
            }
        }
        if (m.progresso.complete) {
            const day = m.tipo === 'abstinencia' ? add(m.progresso.anchor, m.dias)
                : m.tipo === 'reducao' ? add(m.inicio, m.dias) : now;
            await save(m, m.progresso.cycle, day);
        }
    }
    if (returnList) return changed ? list(id, tx, records) : metas;
}

function tracked(id) {
    return usuario.write(id, tx => observe(id, tx, true));
}

/* 3. CRUD e invariantes: editar somente título. */
function upsert(id, goalId, body) {
    return usuario.write(id, async tx => {
        const data = validation.goal(body, await catalogo.ids(tx));
        const { titulo, tipo, substancia_id, inicio, dias, limite, atividade } = data;
        if (goalId !== null) {
            const old = await tx.get('SELECT * FROM metas WHERE id=? AND usuario_id=? FOR UPDATE', goalId, id);
            if (!old) fail('Meta não encontrada.', 404);
            if (['tipo', 'substancia_id', 'inicio', 'dias', 'limite', 'atividade'].some(key => old[key] !== data[key])) {
                fail('Para mudar as regras, crie outra meta. A edição altera apenas o título.');
            }
            await tx.run('UPDATE metas SET titulo=? WHERE id=? AND usuario_id=?', titulo, goalId, id);
        } else {
            const row = await tx.run('INSERT INTO metas(usuario_id,titulo,tipo,substancia_id,inicio,dias,limite,atividade) VALUES(?,?,?,?,?,?,?,?)',
                id, titulo, tipo, substancia_id, inicio, dias, limite, atividade);
            goalId = Number(row.lastInsertRowid);
            await observe(id, tx);
        }
        return { ok: true, id: goalId };
    });
}

function remove(id, goalId) {
    return usuario.write(id, async tx => {
        if (!(await tx.run('DELETE FROM metas WHERE id=? AND usuario_id=?', goalId, id)).changes) fail('Meta não encontrada.', 404);
        return { ok: true };
    });
}

module.exports = { list, tracked, observe, upsert, remove };
