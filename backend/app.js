'use strict';

const http = require('node:http');
const api = require('./routes/api.routes');
const web = require('./routes/web.routes');
const security = require('./middleware/security');
const { parseUrl } = require('./http/request');
const { error } = require('./http/response');

/* Composição da aplicação: HTTP, middlewares, routers e respostas. */
function createApp() {
    return http.createServer({
        requestTimeout: 25000,
        headersTimeout: 10000,
        maxHeaderSize: 16384
    }, async (req, res) => {
        security.headers(res);
        let path = req.url || '';
        try {
            const parsed = parseUrl(req);
            path = parsed.path;
            if (path.startsWith('/api/')) {
                await api.dispatch(req, res, path, parsed.url);
            } else {
                await web.dispatch(req, res, path);
            }
        } catch (e) {
            error(res, e, path);
        }
    });
}

module.exports = { createApp };
