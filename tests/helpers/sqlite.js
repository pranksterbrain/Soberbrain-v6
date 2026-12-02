'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { hash } = require('../../backend/domain/auth');

function sample(filename, extended = true) {
    const source = new DatabaseSync(filename);
    try {
        let schema = fs.readFileSync(path.resolve(__dirname,'../fixtures/schema-sqlite.sql'),'utf8');
        if (!extended) schema = schema.split('-- Diário ampliado:')[0];
        source.exec(schema);
        source.prepare('INSERT INTO usuarios VALUES(?,?,?,?)').run(17,'Pessoa Teste','teste@local.invalid',hash('testesenha'));
        source.prepare('INSERT INTO registros VALUES(?,?,?,?,?,?,?,?,?)').run(31,17,'2026-01-01',4,'Estudo','Acentuação e emoji 🌱','',1,'sem_uso');
        source.prepare('INSERT INTO metas VALUES(?,?,?,?,?,?,?,?,?)').run(90,17,'Meta','abstinencia',1,'2026-01-01',7,0,null);
        source.prepare('INSERT INTO conquistas VALUES(?,?,?,?)').run(91,90,'2026-01-01','2026-01-08');
        if (extended) {
            source.prepare('INSERT INTO registros(id,usuario_id,data,humor,nota) VALUES(?,?,?,?,?)').run(32,17,'2026-01-02',2,'Diário múltiplo');
            source.prepare('INSERT INTO diario_detalhes VALUES(?,?,?,?)').run(32,7.5,3,2);
            source.prepare('INSERT INTO diario_atividades VALUES(?,?)').run(32,'Exercício');
            source.prepare('INSERT INTO diario_atividades VALUES(?,?)').run(32,'Estudo');
            source.prepare('INSERT INTO diario_substancias VALUES(?,?,?,?,?,?,?)').run(32,2,'sem_uso','','','',2);
            source.prepare('INSERT INTO diario_substancias VALUES(?,?,?,?,?,?,?)').run(32,1,'uso','registro fictício','12:00','teste',4);
        }
    } finally { source.close(); }
}

module.exports = { sample };
