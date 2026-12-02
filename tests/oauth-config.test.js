'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { parseEnv } = require('node:util');
const mysql = require('mysql2/promise');
const { isolated } = require('./helpers/mysql');
const { options } = require('../backend/config/database');

test('Configurador local: .env preservado, proteção de origem e criação da tabela no MySQL', async () => {
    const db = isolated();
    const root = fs.mkdtempSync(path.join(os.tmpdir(),'soberbrain-oauth-'));
    let child;
    try {
        fs.cpSync('backend',path.join(root,'backend'),{recursive:true});
        fs.cpSync('scripts',path.join(root,'scripts'),{recursive:true});
        fs.mkdirSync(path.join(root,'database'));
        for (const f of ['schema.sql','seed.sql']) fs.copyFileSync('database/'+f,path.join(root,'database',f));
        fs.symlinkSync(path.resolve('node_modules'),path.join(root,'node_modules'),'junction');
        const initial = '# Banco particular\nDB_NAME='+db.name+'\nDB_PORT='+options.port+'\n# Comentário\nDB_USER='+options.user+'\nDB_PASSWORD=\nPORT=3000\n';
        fs.writeFileSync(path.join(root,'.env'),initial);
        child = spawn(process.execPath,['scripts/configurar-login.js'],{cwd:root,env:{...db.env,PORT:'3000',SOBER_NO_BROWSER:'1'},stdio:['ignore','pipe','pipe']});
        const url = await new Promise((resolve,reject) => {
            let output='';
            const timer=setTimeout(()=>reject(new Error(output)),15000);
            child.stdout.on('data',d=>{output+=d;const found=output.match(/http:\/\/127\.0\.0\.1:\d+\/[a-f0-9]{64}/);if(found){clearTimeout(timer);resolve(found[0]);}});
            child.stderr.on('data',d=>{output+=d;});
            child.once('exit',()=>{clearTimeout(timer);reject(new Error(output));});
        });
        const origin = new URL(url).origin;
        assert.equal((await fetch(origin)).status,404);
        const page=await fetch(url);
        assert.equal(page.headers.get('referrer-policy'),'same-origin');
        assert.match(await page.text(),/api\/auth\/google\/callback/);
        const send = (fields,source=origin) => fetch(url,{method:'POST',headers:{Origin:source,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(fields)});
        assert.equal((await send({},'https://evil.example')).status,403);
        assert.equal((await send({},'null')).status,403);
        assert.equal((await send({GOOGLE_CLIENT_ID:'fake-id'})).status,400);
        assert.equal(fs.readFileSync(path.join(root,'.env'),'utf8'),initial);
        const response = await send({GOOGLE_CLIENT_ID:'fake-id',GOOGLE_CLIENT_SECRET:'fake-google-secret',DISCORD_CLIENT_ID:'fake-discord',DISCORD_CLIENT_SECRET:'fake-discord-secret'});
        assert.equal(response.status,200);
        const html=await response.text();
        assert.match(html,/MySQL preparado/);
        assert.doesNotMatch(html,/fake-google-secret/);
        const env = parseEnv(fs.readFileSync(path.join(root,'.env'),'utf8'));
        assert.equal(env.DB_NAME,db.name);
        assert.equal(env.DB_USER,options.user);
        assert.equal(env.GOOGLE_CLIENT_SECRET,'fake-google-secret');
        assert.equal(env.DISCORD_REDIRECT_URI,'http://localhost:3000/api/auth/discord/callback');
        assert.ok(fs.readFileSync(path.join(root,'.env'),'utf8').includes('# Comentário'));
        const connection=await mysql.createConnection({...options,database:db.name});
        try {
            const [rows]=await connection.query("SHOW TABLES LIKE 'usuarios_oauth'");
            assert.equal(rows.length,1);
        } finally { await connection.end(); }
    } finally {
        if(child && child.exitCode===null && child.signalCode===null) {
            const done=new Promise(resolve=>child.once('exit',resolve));child.kill();await done;
        }
        fs.rmSync(root,{recursive:true,force:true});
        await db.drop();
    }
});
