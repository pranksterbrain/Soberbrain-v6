'use strict';
const { spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const mysql = require('mysql2/promise');
const { options } = require('../../backend/config/database');

function isolated() {
    const name = 'soberbrain_test_' + randomBytes(12).toString('hex');
    return {
        name,
        env: { ...process.env, DB_NAME:name, HOST:'127.0.0.1', PORT:'0' },
        async drop() {
            if (!/^soberbrain_test_[0-9a-f]{24}$/.test(name)) throw new Error('Nome de teste inválido.');
            const connection = await mysql.createConnection(options);
            try { await connection.query('DROP DATABASE IF EXISTS `' + name + '`'); }
            finally { await connection.end(); }
        }
    };
}

async function startServer(testDb) {
    const child = spawn(process.execPath,['backend/server.js'],{env:testDb.env,stdio:['ignore','pipe','pipe']});
    let output = '';
    const stop = async () => {
        if (child.exitCode !== null || child.signalCode !== null) return;
        const exit = new Promise(resolve => child.once('exit',resolve));
        child.kill();
        await exit;
    };
    try {
        const port = await new Promise((resolve,reject) => {
            const timeout = setTimeout(() => reject(new Error('Servidor não iniciou: ' + output)), 15000);
            child.once('error',error => { clearTimeout(timeout); reject(error); });
            child.once('exit',code => { clearTimeout(timeout); reject(new Error('Servidor encerrou (' + code + '): ' + output)); });
            child.stderr.on('data',d => { output += d; });
            child.stdout.on('data',d => {
                output += d;
                const match = output.match(/Soberbrain: http:\/\/localhost:(\d+)/);
                if (match) { clearTimeout(timeout); resolve(+match[1]); }
            });
        });
        async function call(path,method='GET',body,cookie) {
            const r = await fetch(`http://127.0.0.1:${port}/api/${path}`, {
                method,
                headers: {'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},
                ...(body != null?{body:JSON.stringify(body)}:{})
            });
            return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};
        }
        return {call,stop,base: `http://127.0.0.1:${port}`};
    } catch (error) {
        await stop();
        throw error;
    }
}

module.exports = { isolated, startServer };
