'use strict';
const fs = require('node:fs');
const path = require('node:path');

const envFile = path.resolve(__dirname, '../../.env');
if (fs.existsSync(envFile)) {
    if (typeof process.loadEnvFile === 'function') {
        process.loadEnvFile(envFile);
    } else {
        throw new Error('Use Node.js 24 (ou 20.12+) para carregar a configuração .env.');
    }
}

const name = process.env.DB_NAME || 'soberbrain';
if (!/^[a-zA-Z0-9_]{1,64}$/.test(name)) {
    throw new Error('DB_NAME deve conter apenas letras, números e sublinhados (até 64).');
}
const port = Number(process.env.DB_PORT || 3306);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DB_PORT inválida.');
}

const options = {
    host: process.env.DB_HOST || '127.0.0.1',
    port,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
    charset: 'utf8mb4',
    dateStrings: true,
    flags: 'FOUND_ROWS',
    multipleStatements: false,
    connectTimeout: 5000
};

module.exports = { name, options };
