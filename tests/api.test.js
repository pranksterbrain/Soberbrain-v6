const test=require('node:test'),assert=require('node:assert/strict');
const {today,add}=require('../backend/domain/progresso');
const {isolated,startServer}=require('./helpers/mysql');
test('API: cadastro, CRUD, isolamento, conclusão e novo consumo',async()=>{
    const testDb=isolated();
    let server;
    try {
        server=await startServer(testDb);
        const {call}=server;
        assert.equal((await call('metas')).status,401);const a=await call('cadastro','POST',{nome:'A',email:'a@teste.local',senha:'testesenha'});const b=await call('cadastro','POST',{nome:'B',email:'b@teste.local',senha:'testesenha'});assert.equal(a.status,200);assert.equal(b.status,200);const c=a.cookie;assert.equal((await call('cadastro','POST',{nome:'A',email:'a@teste.local',senha:'testesenha'})).status,409);const catalog=(await call('substancias','GET',null,c)).data;assert.equal(catalog.length,33);const sid=catalog.find(x=>x.nome==='Cannabis').id,goal={titulo:'Meta teste',tipo:'abstinencia',substancia_id:sid,inicio:add(today(),-35),dias:30};assert.equal((await call('metas','POST',goal,c)).status,200);let m=(await call('metas','GET',null,c)).data[0];assert.equal(m.progresso.complete,true);assert.equal(m.conquistas.length,1);assert.equal((await call('metas/'+m.id,'DELETE',null,b.cookie)).status,404);assert.equal((await call('metas/'+m.id,'PUT',{...goal,titulo:'Editada'},c)).status,200);assert.equal((await call('registros','POST',{data:today(),substancia_id:sid,consumo:'uso',quantidade:'registro fictício'},c)).status,200);const rec=(await call('registros','GET',null,c)).data[0];assert.equal(rec.quantidade,'registro fictício');assert.equal(rec.data,today());assert.equal(typeof rec.id,'number');m=(await call('metas','GET',null,c)).data[0];assert.equal(m.progresso.value,0);assert.equal(m.conquistas.length,1);assert.equal((await call('registros/'+rec.id,'PUT',{data:today(),substancia_id:sid,consumo:'vontade'},c)).status,200);assert.equal((await call('registros/'+rec.id,'PUT',{data:today(),substancia_id:sid,consumo:'vontade'},c)).status,200);assert.equal((await call('registros/'+rec.id,'DELETE',null,c)).status,200);assert.equal((await call('metas/'+m.id,'DELETE',null,c)).status,200);assert.equal((await call('metas','GET',null,c)).data.length,0);assert.equal((await call('perfil','DELETE',null,c)).status,200);assert.equal((await call('metas','GET',null,c)).status,401);
    } finally {
        await server?.stop();
        await testDb.drop();
    }
});

test('Calendário: favoritos por usuário, edição, exclusão individual e persistência', async () => {
    const testDb = isolated();
    let server;
    const day = today();
    try {
        server = await startServer(testDb);
        let call = server.call;
        assert.equal((await call('favoritos-calendario')).status, 401);

        const a = await call('cadastro','POST',{nome:'Pessoa A',email:'cal-a@teste.local',senha:'testesenha'});
        const b = await call('cadastro','POST',{nome:'Pessoa B',email:'cal-b@teste.local',senha:'testesenha'});
        assert.equal(a.status,200);
        assert.equal(b.status,200);
        const ca = a.cookie, cb = b.cookie;
        const first = await call('registros','POST',{data:day,humor:1,atividades:['Estudo'],nota:'Registro A'},ca);
        const second = await call('registros','POST',{data:day,humor:3,atividades:['Descanso'],nota:'Registro B'},ca);
        assert.equal(first.status,200);
        assert.equal(second.status,200);

        assert.equal((await call('favoritos-calendario/'+day,'PUT',null,ca)).status,200);
        assert.equal((await call('favoritos-calendario/'+day,'PUT',null,ca)).status,200);
        assert.deepEqual((await call('favoritos-calendario','GET',null,ca)).data,[day]);
        assert.deepEqual((await call('favoritos-calendario','GET',null,cb)).data,[]);
        assert.equal((await call('favoritos-calendario/'+day,'DELETE',null,cb)).status,200);
        assert.deepEqual((await call('favoritos-calendario','GET',null,ca)).data,[day]);
        assert.equal((await call('favoritos-calendario/2026-02-30','PUT',null,ca)).status,400);
        assert.equal((await call('favoritos-calendario/'+add(day,1),'PUT',null,ca)).status,400);
        assert.deepEqual((await call('exportar','GET',null,ca)).data.favoritos_calendario,[day]);

        const rid = first.data.id;
        assert.equal((await call('registros/'+rid,'PUT',{data:day,humor:5,atividades:['Estudo'],nota:'Editado'},cb)).status,404);
        assert.equal((await call('registros/'+rid,'PUT',{data:day,humor:5,atividades:['Estudo'],nota:'Editado'},ca)).status,200);
        assert.equal((await call('registros/'+rid,'DELETE',null,cb)).status,404);
        assert.equal((await call('registros/'+rid,'DELETE',null,ca)).status,200);
        let remaining=(await call('registros','GET',null,ca)).data;
        assert.deepEqual(remaining.map(r=>r.id),[second.data.id]);
        assert.equal(remaining[0].humor,3);

        await server.stop();
        server=await startServer(testDb);
        call=server.call;
        const login=await call('login','POST',{email:'cal-a@teste.local',senha:'testesenha'});
        assert.equal(login.status,200);
        assert.deepEqual((await call('favoritos-calendario','GET',null,login.cookie)).data,[day]);
        assert.equal((await call('favoritos-calendario/'+day,'DELETE',null,login.cookie)).status,200);
        assert.deepEqual((await call('favoritos-calendario','GET',null,login.cookie)).data,[]);
        assert.equal((await call('favoritos-calendario/'+day,'PUT',null,login.cookie)).status,200);
        assert.equal((await call('perfil','DELETE',null,login.cookie)).status,200);
        // Confirma a exclusão em cascata na tabela, mesmo após excluir o perfil.
        const mysql=require('mysql2/promise');
        const {options}=require('../backend/config/database');
        const connection=await mysql.createConnection({...options,database:testDb.name});
        try {
            const [rows]=await connection.query('SELECT COUNT(*) AS total FROM favoritos_calendario');
            assert.equal(Number(rows[0].total),0);
        } finally { await connection.end(); }
    } finally {
        await server?.stop();
        await testDb.drop();
    }
});
