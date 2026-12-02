'use strict';

const fs = require('node:fs');
const path = require('node:path');
const db = require('./config/connection');
const { createApp } = require('./app');
const { publicStatus } = require('./domain/oauth-provider');

async function start() {
    await db.init();

    const legacy = process.env.SOBER_DB || path.join(__dirname, '../database/soberbrain.sqlite');
    if (fs.existsSync(legacy) && !(await db.get('SELECT id FROM usuarios LIMIT 1'))) {
        console.log('SQLite antigo detectado. Pare o servidor e execute npm run db:migrate para preservar os registros.');
    }

    const port = Number(process.env.PORT || 3000);
    if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('PORT inválida.');
    const server = createApp();
    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, process.env.HOST || '127.0.0.1', resolve);
    });

    console.log('Soberbrain: http://localhost:' + server.address().port);
    const status = publicStatus();
    console.log('Login social: Google ' + (status.google ? 'configurado' : 'não configurado') +
        ' · Discord ' + (status.discord ? 'configurado' : 'não configurado'));

    let stopping = false;
    async function stop() {
        if (stopping) return;
        stopping = true;
        server.close(async () => {
            await db.close();
        });
        server.closeIdleConnections();
    }

    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
    return server;
}

if (require.main === module) {
    start().catch(async error => {
        console.error('Falha ao iniciar o Soberbrain:', error.message);
        await db.close().catch(() => {});
        process.exitCode = 1;
    });
}

module.exports = { start };
