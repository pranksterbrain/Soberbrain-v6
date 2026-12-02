'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isolated } = require('./helpers/mysql');

test('MySQL/MariaDB: persistência entre processos, rollback e exclusão em cascata', async () => {
    const testDb = isolated();
    const execute = code => {
        const result = spawnSync(process.execPath,['-e',`
            const db=require('./backend/config/connection');
            (async()=>{try{await db.init(); ${code}} finally{await db.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
        `],{env:testDb.env,encoding:'utf8',timeout:20000});
        assert.equal(result.status,0,result.stderr || result.error?.message);
    };
    try {
        execute(`
            const u=(await db.run('INSERT INTO usuarios(nome,email,senha) VALUES(?,?,?)','Teste','teste@local.invalid','ficticia')).lastInsertRowid;
            await db.transaction(async tx=>{
                await tx.run('INSERT INTO metas(usuario_id,titulo,tipo,inicio,dias,atividade) VALUES(?,?,?,?,?,?)',u,'Teste','bemestar','2026-01-01',7,'humor');
                const r=(await tx.run('INSERT INTO registros(usuario_id,data,nota) VALUES(?,?,?)',u,'2026-01-01','Teste')).lastInsertRowid;
                await tx.run('INSERT INTO diario_detalhes(registro_id,sono) VALUES(?,?)',r,7.5);
                await tx.run('INSERT INTO diario_atividades(registro_id,atividade) VALUES(?,?)',r,'Estudo');
                await tx.run('INSERT INTO diario_substancias(registro_id,substancia_id,consumo) VALUES(?,?,?)',r,1,'sem_uso');
            });
            const assert=require('node:assert/strict');
            await assert.rejects(db.transaction(async tx=>{
                await tx.run('INSERT INTO registros(usuario_id,data) VALUES(?,?)',u,'2026-01-02');
                await tx.run('INSERT INTO diario_atividades(registro_id,atividade) VALUES(?,?)',99999999,'Estudo');
            }));
            assert.equal((await db.all('SELECT * FROM registros')).length,1);
        `);
        execute(`
            const assert=require('node:assert/strict');
            const u=await db.get('SELECT id FROM usuarios WHERE email=?','teste@local.invalid');
            assert.equal((await db.all('SELECT * FROM metas WHERE usuario_id=?',u.id)).length,1);
            const r=await db.get('SELECT * FROM registros WHERE usuario_id=?',u.id);
            assert.equal(r.data,'2026-01-01');
            assert.equal((await db.get('SELECT sono FROM diario_detalhes WHERE registro_id=?',r.id)).sono,7.5);
            await db.run('DELETE FROM usuarios WHERE id=?',u.id);
        `);
        execute(`
            const assert=require('node:assert/strict');
            for(const t of ['usuarios','metas','registros','conquistas','diario_detalhes','diario_atividades','diario_substancias']){
                assert.equal((await db.all('SELECT * FROM '+t)).length,0);
            }
        `);
    } finally { await testDb.drop(); }
});
