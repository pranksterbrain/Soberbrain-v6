'use strict';

function json(res, data, status = 200) {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(data ?? null));
}

function redirect(res, location) {
    res.writeHead(303, { Location: location });
    res.end();
}

function error(res, e, path) {
    if (res.headersSent) {
        res.destroy();
        return;
    }
    const status = Number.isInteger(e.status) && e.status >= 400 && e.status < 600 ? e.status : 500;
    // Não imprime payloads, credenciais, consultas ou conteúdo do Diário.
    if (status === 500) console.error('[Soberbrain]', e.code || e.name || 'Erro interno');
    const message = status === 500 ? 'Não foi possível concluir a operação.' : e.message;
    if (path.startsWith('/api/')) return json(res, { erro: message }, status);
    res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(message);
}

module.exports = { json, redirect, error };
