'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { isolated,startServer } = require('./helpers/mysql');

test('Migração SQLite para MySQL: contas, IDs, diário, histórico e proteção de destino', async () => {
    const { sample } = require('./helpers/sqlite');
    const testDb = isolated();
    const dir = fs.mkdtempSync(path.join(os.tmpdir(),'sober-'));
    const filename = path.join(dir,'source.sqlite');
    let server;
    try {
        sample(filename,true);
        const before = fs.readFileSync(filename);
        const migrate = () => spawnSync(process.execPath,['database/scripts/migrate-sqlite.js',filename],{env:testDb.env,encoding:'utf8',timeout:30000});
        const result = migrate();
        assert.equal(result.status,0,result.stderr);
        assert.match(result.stdout,/Importação concluída e verificada/);
        assert.notEqual(migrate().status,0);
        assert.deepEqual(fs.readFileSync(filename),before);
        server = await startServer(testDb);
        const {call} = server;
        const login = await call('login','POST',{email:'teste@local.invalid',senha:'testesenha'});
        assert.equal(login.status,200);
        const recs = (await call('registros','GET',null,login.cookie)).data;
        assert.equal(recs.length,2);
        assert.equal(recs[0].id,32);
        assert.equal(recs[0].sono,7.5);
        assert.equal(recs[0].substancias.length,2);
        assert.deepEqual(recs[0].atividades,['Estudo','Exercício']);
        assert.equal(recs[1].nota,'Acentuação e emoji 🌱');
        const profile = (await call('perfil','GET',null,login.cookie)).data;
        assert.equal(profile.id,17);
        const metas = (await call('metas','GET',null,login.cookie)).data;
        assert.equal(metas[0].id,90);
        assert.ok(metas[0].conquistas.some(c=>c.data==='2026-01-08'));
        assert.equal((await call('registros','POST',{data:'2026-01-03',humor:3,nota:'novo',atividades:['Estudo']},login.cookie)).status,200);
        assert.ok((await call('registros','GET',null,login.cookie)).data[0].id>32);
    } finally {
        await server?.stop();
        await testDb.drop();
        fs.rmSync(dir,{recursive:true,force:true});
    }
});
