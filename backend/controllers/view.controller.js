'use strict';

const fs = require('node:fs/promises');
const { createReadStream } = require('node:fs');
const path = require('node:path');
const { pipeline } = require('node:stream/promises');
const { fail } = require('../domain/errors');
const auth = require('../domain/auth');

const root = path.resolve(__dirname, '../../frontend');
const mime = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
    '.webmanifest': 'application/manifest+json; charset=utf-8'
};

async function serve(req, res, relative, immutable = false) {
    if (!['GET', 'HEAD'].includes(req.method)) {
        res.setHeader('Allow', 'GET, HEAD');
        fail('Método inválido.', 405);
    }
    const file = path.resolve(root, relative);
    const type = mime[path.extname(file)];
    if (!file.startsWith(root + path.sep) || !type) fail('Página não encontrada.', 404);
    let stat;
    try { stat = await fs.stat(file); } catch { fail('Página não encontrada.', 404); }
    if (!stat.isFile()) fail('Página não encontrada.', 404);

    res.setHeader('Content-Type', type);
    if (immutable) {
        const etag = '"' + stat.size.toString(16) + '-' + Math.floor(stat.mtimeMs).toString(16) + '"';
        res.setHeader('Cache-Control', 'public, max-age=3600, must-revalidate');
        res.setHeader('ETag', etag);
        if (req.headers['if-none-match'] === etag) {
            res.writeHead(304);
            return res.end();
        }
    }
    res.setHeader('Content-Length', stat.size);
    if (req.method === 'HEAD') return res.end();
    await pipeline(createReadStream(file), res);
}

function render(req, res, view) {
    // Views são HTML estático, com dados privados obtidos apenas pelo controller/API.
    return serve(req, res, 'views/' + view);
}

function assets(req, res, urlPath) {
    const relative = urlPath.slice(1);
    // A lista permite apenas pastas públicas, sem atravessar para views/config.
    if (!/^(css|js|assets)\/[a-zA-Z0-9_./-]+$/.test(relative) ||
        relative.split('/').some(segment => segment === '..' || segment === '.')) {
        fail('Página não encontrada.', 404);
    }
    return serve(req, res, relative, relative.startsWith('assets/'));
}

/* Manifesto público, sem autenticação, usado pelo Bubblewrap. */
function manifest(req, res) {
    return serve(req, res, 'pwa/manifest.webmanifest');
}

module.exports = { render, assets, manifest };
