'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const mysql = require('mysql2/promise');
const { name, options } = require('./database');

let pool;
let initialized;

async function init() {
    if (!initialized) {
        initialized = open().catch(async error => {
            await close();
            if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
                throw new Error('Não foi possível conectar ao MySQL/MariaDB. Inicie MySQL no XAMPP e confira DB_HOST e DB_PORT.');
            }
            if (error.code === 'ER_ACCESS_DENIED_ERROR' || error.code === 'ER_DBACCESS_DENIED_ERROR') {
                throw new Error('Acesso ao banco negado. Confira DB_USER, DB_PASSWORD e permissões no .env.');
            }
            throw error;
        });
    }
    return initialized;
}

async function readSql(file) {
    const sql = await fs.readFile(path.join(__dirname, '../../database', file), 'utf8');
    // Os arquivos SQL deste projeto contêm instruções fixas, sem ";" dentro de strings.
    return sql.split(';').map(s => s.trim()).filter(Boolean);
}

async function open() {
    // Se o banco já existir, não exige privilégio global CREATE DATABASE.
    pool = mysql.createPool({ ...options, database: name, connectionLimit: 10, waitForConnections: true, queueLimit: 100 });
    try {
        await pool.query('SELECT 1');
    } catch (error) {
        if (error.code !== 'ER_BAD_DB_ERROR') throw error;
        await pool.end();
        pool = undefined;
        const admin = await mysql.createConnection(options);
        try {
            await admin.query(`CREATE DATABASE IF NOT EXISTS \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_bin`);
        } finally {
            await admin.end();
        }
        pool = mysql.createPool({ ...options, database: name, connectionLimit: 10, waitForConnections: true, queueLimit: 100 });
    }
    for (const sql of await readSql('schema.sql')) {
        await pool.query(sql);
    }
    const [rows] = await pool.query('SELECT COUNT(*) AS total FROM substancias');
    if (Number(rows[0].total) === 0) {
        for (const sql of await readSql('seed.sql')) await pool.query(sql);
    }
}

function executor(connection) {
    return {
        async all(sql, ...params) {
            const [rows] = await connection.execute(sql, params);
            return rows;
        },
        async get(sql, ...params) {
            const [rows] = await connection.execute(sql, params);
            return rows[0];
        },
        async run(sql, ...params) {
            const [result] = await connection.execute(sql, params);
            return { changes: result.affectedRows, lastInsertRowid: result.insertId };
        }
    };
}

function active() {
    if (!pool) throw new Error('Banco indisponível. Reinicie o servidor.');
    return executor(pool);
}

async function transaction(work) {
    if (!pool) throw new Error('Banco indisponível. Reinicie o servidor.');
    const connection = await pool.getConnection();
    try {
        // Evita coerções silenciosas no XAMPP e garante uma visão consistente
        // das tabelas relacionadas durante leitura ou gravação.
        await connection.query("SET SESSION sql_mode='STRICT_ALL_TABLES,NO_ENGINE_SUBSTITUTION,NO_ZERO_DATE,NO_ZERO_IN_DATE'");
        await connection.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');
        await connection.beginTransaction();
        const result = await work(executor(connection));
        await connection.commit();
        return result;
    } catch (error) {
        try {
            await connection.rollback();
        } catch {
            connection.destroy();
        }
        throw error;
    } finally {
        connection.release();
    }
}

async function close() {
    const previous = pool;
    pool = undefined;
    initialized = undefined;
    if (previous) await previous.end();
}

module.exports = {
    init, close, transaction,
    all: (...args) => active().all(...args),
    get: (...args) => active().get(...args),
    run: (...args) => active().run(...args)
};
