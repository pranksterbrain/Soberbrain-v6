'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { readSource, sameRows } = require('../database/scripts/migrate-sqlite');

for (const extended of [false,true]) {
    test('Leitura SQLite sem modificar arquivo (' + (extended?'3.1':'3.0') + ')', () => {
        const { sample } = require('./helpers/sqlite');
        const dir = fs.mkdtempSync(path.join(os.tmpdir(),'sober-migration-'));
        const filename = path.join(dir,'original.sqlite');
        try {
            sample(filename,extended);
            const before = fs.readFileSync(filename);
            const data = readSource(filename);
            assert.equal(data.usuarios[0][0],17);
            assert.equal(data.substancias.length,33);
            assert.equal(data.registros.length,extended?2:1);
            assert.equal(data.registros[0][5],'Acentuação e emoji 🌱');
            assert.equal(data.conquistas[0][0],91);
            assert.equal(data.diario_substancias.length,extended?2:0);
            assert.deepEqual(fs.readFileSync(filename),before);
            assert.throws(()=>readSource(filename+'.ausente'),/não encontrado/);
        } finally { fs.rmSync(dir,{recursive:true,force:true}); }
    });
}

test('Conferência da migração diferencia tipos, valores e quantidade de linhas', () => {
    assert.ok(sameRows([[1,'a'],[2,'b']],[[2,'b'],[1,'a']]));
    assert.ok(!sameRows([[1,'a']],[['1','a']]));
    assert.ok(!sameRows([[1,'a']],[[1,'a'],[1,'a']]));
});
