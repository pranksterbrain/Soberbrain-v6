'use strict';
const db = require('../../backend/config/connection');
const { name } = require('../../backend/config/database');

(async () => {
    try {
        await db.init();
        console.log('Banco pronto:', name);
    } finally {
        await db.close();
    }
})().catch(error => {
    console.error('Falha ao preparar o banco:', error.message);
    process.exitCode = 1;
});
