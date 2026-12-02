'use strict';
const fs = require('node:fs');
const path = require('node:path');

const tables = [
    { name:'usuarios', columns:['id','nome','email','senha'], keys:['id'] },
    { name:'substancias', columns:['id','nome','categoria'], keys:['id'] },
    { name:'registros', columns:['id','usuario_id','data','humor','atividade','nota','quantidade','substancia_id','consumo'], keys:['id'] },
    { name:'metas', columns:['id','usuario_id','titulo','tipo','substancia_id','inicio','dias','limite','atividade'], keys:['id'] },
    { name:'conquistas', columns:['id','meta_id','ciclo','data'], keys:['id'] },
    { name:'diario_detalhes', columns:['registro_id','sono','energia','estresse'], keys:['registro_id'] },
    { name:'diario_atividades', columns:['registro_id','atividade'], keys:['registro_id','atividade'] },
    { name:'diario_substancias', columns:['registro_id','substancia_id','consumo','quantidade','horario','contexto','vontade'], keys:['registro_id','substancia_id'] }
];
const ident = value => '`' + value + '`'; // Apenas identificadores constantes definidos acima.
const columnList = table => table.columns.map(ident).join(',');
function select(table) {
    return 'SELECT ' + columnList(table) + ' FROM ' + ident(table.name);
}
function values(table, row) {
    return table.columns.map(col => row[col]);
}

// Lê exclusivamente o arquivo local; nunca escreve ou altera o SQLite.
function readSource(filename) {
    if (!fs.existsSync(filename) || !fs.statSync(filename).isFile()) throw new Error('Arquivo SQLite não encontrado: ' + filename);
    let DatabaseSync;
    try { ({ DatabaseSync } = require('node:sqlite')); }
    catch { throw new Error('Para importar SQLite, use Node.js 24.'); }

    const source = new DatabaseSync(filename, { readOnly:true });
    try {
        source.exec('PRAGMA query_only=ON; BEGIN');
        if (source.prepare('PRAGMA quick_check').all().some(r => Object.values(r)[0] !== 'ok')) {
            throw new Error('O SQLite original não passou pela verificação de integridade.');
        }
        if (source.prepare('PRAGMA foreign_key_check').all().length) {
            throw new Error('O SQLite original contém referências inválidas. Corrija uma cópia antes de importar.');
        }
        const names = new Set(source.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map(r => r.name));
        if ([...names].some(n => !tables.some(t => t.name === n))) {
            throw new Error('O SQLite contém tabelas adicionais. Esta atualização reconhece somente a estrutura 3.0/3.1.');
        }
        const extendedCount = tables.slice(5).filter(t => names.has(t.name)).length;
        if (extendedCount !== 0 && extendedCount !== 3) throw new Error('Estrutura ampliada incompleta no SQLite.');
        const data = {};
        for (const [index, table] of tables.entries()) {
            if (!names.has(table.name)) {
                if (index < 5) throw new Error('Tabela obrigatória ausente: ' + table.name);
                data[table.name] = [];
                continue;
            }
            const actual = source.prepare('PRAGMA table_info(' + ident(table.name) + ')').all().map(c => c.name);
            if (actual.length !== table.columns.length || !table.columns.every(c => actual.includes(c))) {
                throw new Error('Colunas diferentes das esperadas em ' + table.name + '. A importação foi interrompida.');
            }
            data[table.name] = source.prepare(select(table)).all().map(row => values(table, row));
        }
        if (!data.substancias.length) throw new Error('O catálogo de substâncias do SQLite está vazio.');
        source.exec('COMMIT');
        return data;
    } finally {
        source.close();
    }
}

function canonical(rows) {
    // Compara todos os campos, independentemente da ordem de collation do servidor.
    return rows.map(row => JSON.stringify(row)).sort();
}
function sameRows(expected, actual) {
    return JSON.stringify(canonical(expected)) === JSON.stringify(canonical(actual));
}
function defaultCatalog() {
    const sql = fs.readFileSync(path.resolve(__dirname, '../seed.sql'), 'utf8');
    return [...sql.matchAll(/\((\d+),'([^']+)','([^']+)'\)/g)].map(m => [+m[1],m[2],m[3]]);
}

async function importData(tx, data) {
    const existing = {};
    // O servidor web deve estar desligado durante a importação.
    // FOR UPDATE protege os dados de destino durante a conferência e a cópia.
    for (const table of tables) {
        existing[table.name] = (await tx.all(select(table) + ' FOR UPDATE')).map(row => values(table,row));
        if (table.name !== 'substancias' && existing[table.name].length) {
            throw new Error('O destino já contém dados em ' + table.name + '. Use outro DB_NAME vazio; não haverá sobrescrita.');
        }
    }
    if (existing.substancias.length && !sameRows(defaultCatalog(), existing.substancias) && !sameRows(data.substancias, existing.substancias)) {
        throw new Error('O destino contém um catálogo personalizado. Use um banco novo para não sobrescrevê-lo.');
    }
    // Somente o catálogo padrão de um destino vazio é substituído pelo original,
    // preservando IDs mesmo quando seu catálogo local foi personalizado.
    await tx.run('DELETE FROM substancias');
    for (const table of tables) {
        const insert = 'INSERT INTO ' + ident(table.name) + ' (' + columnList(table) + ') VALUES (' + table.columns.map(() => '?').join(',') + ')';
        for (const row of data[table.name]) await tx.run(insert, ...row);
    }
    for (const table of tables) {
        const actual = (await tx.all(select(table))).map(row => values(table,row));
        // Erros não mostram notas, e-mails ou hashes na saída do terminal.
        if (!sameRows(data[table.name],actual)) throw new Error('Conferência de dados falhou em ' + table.name + '. A cópia foi cancelada.');
    }
    return Object.fromEntries(tables.map(t => [t.name, data[t.name].length]));
}

async function main() {
    const filename = path.resolve(process.argv[2] || process.env.SOBER_DB || path.join(__dirname,'../soberbrain.sqlite'));
    const data = readSource(filename);
    const db = require('../../backend/config/connection');
    const { name } = require('../../backend/config/database');
    try {
        await db.init();
        const counts = await db.transaction(tx => importData(tx,data));
        console.log('Importação concluída e verificada em:', name);
        for (const [table,count] of Object.entries(counts)) console.log('  ' + table + ': ' + count);
        console.log('O arquivo SQLite original permanece intacto.');
    } finally {
        await db.close();
    }
}

if (require.main === module) main().catch(error => {
    console.error('Importação interrompida:', error.code ? error.code + ' (verifique estrutura, permissões e valores; nenhuma cópia parcial foi confirmada)' : error.message);
    process.exitCode = 1;
});
module.exports = { readSource, importData, tables, sameRows };
