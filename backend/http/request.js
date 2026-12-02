'use strict';

const { fail } = require('../domain/errors');

const MAX_BODY = 48 * 1024;

function parseUrl(req) {
    try {
        if (!req.url.startsWith('/') || req.url.startsWith('//')) fail('Endereço inválido.');
        const url = new URL(req.url, 'http://localhost');
        const path = decodeURIComponent(url.pathname);
        if (path.includes('\0') || path.includes('\\')) fail('Endereço inválido.');
        return { url, path };
    } catch (error) {
        if (error.status) throw error;
        fail('Endereço inválido.');
    }
}

async function jsonBody(req) {
    const size = Number(req.headers['content-length'] || 0);
    if (size > MAX_BODY) {
        req.resume();
        fail('Dados muito extensos.', 413);
    }
    const chunks = [];
    let total = 0, oversized = false;
    // Drena o corpo sem alocar memória ilimitada; preserva a resposta 413.
    for await (const chunk of req) {
        total += chunk.length;
        if (total > MAX_BODY) { oversized = true; continue; }
        chunks.push(chunk);
    }
    if (oversized) fail('Dados muito extensos.', 413);
    if (!total) return {};
    if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
        fail('Envie dados no formato JSON.', 415);
    }
    try {
        const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (!value || typeof value !== 'object' || Array.isArray(value)) fail('JSON inválido.');
        return value;
    } catch {
        fail('JSON inválido.');
    }
}

module.exports = { parseUrl, jsonBody };
