'use strict';
// Configurador local: não faz parte do servidor do Soberbrain.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { parseEnv } = require('node:util');
const { spawn } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const filename = path.join(root, '.env');
const initial = fs.existsSync(filename) ? fs.readFileSync(filename, 'utf8') : fs.readFileSync(path.join(root, '.env.example'), 'utf8');
const stored = parseEnv(initial);
const port = Number(process.env.PORT || stored.PORT || 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT inválida no .env.');
const callback = p => 'http://localhost:' + port + '/api/auth/' + p.toLowerCase() + '/callback';
const providers = ['GOOGLE', 'DISCORD'];
const ticket = '/' + randomBytes(32).toString('hex');
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
let origin, busy = false;
const styles = 'body{margin:0;background:#f3f3f3;color:#181315;font:16px/1.5 Segoe UI,Arial,sans-serif}main{max-width:760px;margin:35px auto;padding:25px;background:white;border:1px solid #d6d2d2;border-radius:26px}h1,h2{line-height:1.2}h1{font-size:2rem}fieldset{margin:18px 0;border:1px solid #d6d2d2;border-radius:16px;padding:18px}legend{font-weight:700}label{display:block;margin-top:12px;font-weight:600}input{box-sizing:border-box;display:block;width:100%;padding:12px;border:1px solid #d6d2d2;border-radius:10px;font:inherit}button{font:inherit;background:#e0ac9a;color:#181315;border:1px solid #714632;padding:12px 22px;border-radius:999px;cursor:pointer}a{color:#714632}code{overflow-wrap:anywhere;background:#f4e7e1;padding:5px;border-radius:5px}small{color:#635c5e}.error{color:#873128}.notice{background:#f4e7e1;padding:12px;border-radius:12px}@media(max-width:800px){main{margin:15px;padding:20px}}';
function page(body) {
    return '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Configurar login · Soberbrain</title><style>' + styles + '</style><main>' + body + '</main></html>';
}
function form(message = '') {
    const field = (p, name, link, instructions) => {
        const configured = !!stored[p + '_CLIENT_ID'] && !!stored[p + '_CLIENT_SECRET'];
        return '<fieldset><legend>' + name + '</legend><p><a href="' + link + '" target="_blank" rel="noopener noreferrer">Abrir portal do ' + name + '</a></p><ol>' + instructions + '</ol><p>URI de redirecionamento (copie exatamente):<br><code>' + esc(callback(p)) + '</code></p>' +
        '<label>Client ID<input name="' + p + '_CLIENT_ID" maxlength="512" autocomplete="off" spellcheck="false" placeholder="' + (configured ? 'Configurado — deixe vazio para manter' : 'Cole o Client ID') + '"></label>' +
        '<label>Client Secret<input type="password" name="' + p + '_CLIENT_SECRET" maxlength="512" autocomplete="new-password" placeholder="' + (configured ? 'Configurado — deixe vazio para manter' : 'Cole o Client Secret') + '"></label>' +
        '<small>' + (configured ? 'Credenciais já salvas. Para mudar, informe o par completo.' : 'Deixe os dois campos vazios para configurar depois.') + '</small></fieldset>';
    };
    return page('<h1>Configure seu login social</h1><p>Não é necessário editar código. Crie os aplicativos nos portais, copie as credenciais e cole abaixo.</p><p class="notice">Esta página é exclusivamente local. Suas credenciais não são enviadas pelo configurador à internet. Deixe o MySQL ligado no XAMPP.</p>' +
        (message ? '<p class="error" role="alert">' + esc(message) + '</p>' : '') +
        '<form method="post" action="' + ticket + '" autocomplete="off">' +
        field('GOOGLE','Google','https://console.cloud.google.com/','<li>Crie o projeto Soberbrain.</li><li>Em Google Auth Platform, configure marca e público. Adicione seu e-mail aos usuários de teste se necessário.</li><li>Em Clients, crie um cliente Web e adicione a URI abaixo.</li>') +
        field('DISCORD','Discord','https://discord.com/developers/applications','<li>Crie uma aplicação Soberbrain.</li><li>Em OAuth2, adicione a URI abaixo em Redirects e salve.</li><li>Copie Client ID e Client Secret. Não é necessário criar bot.</li>') +
        '<button type="submit">Salvar configuração e preparar MySQL</button></form><p><small>O arquivo .env será criado ou atualizado sem alterar suas configurações de banco. O servidor local de configuração fechará após salvar.</small></p>');
}
function saveEnv(values) {
    // Só as seis chaves OAuth são alteradas. As configurações MySQL permanecem.
    let content = fs.existsSync(filename) ? fs.readFileSync(filename, 'utf8') : initial;
    for (const [key, val] of Object.entries(values)) {
        const re = new RegExp('^\\s*(?:export\\s+)?' + key + '[ \\t]*=[^\\r\\n]*', 'gm');
        if (re.test(content)) content = content.replace(re, () => key + '=' + val);
        else content = content.replace(/\s*$/, '\n') + key + '=' + val + '\n';
    }
    const tmp = filename + '.oauth-tmp-' + randomBytes(8).toString('hex');
    try {
        fs.writeFileSync(tmp, content, { mode: 0o600, flag: 'wx' });
        fs.renameSync(tmp, filename);
    } finally {
        if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
    }
}
// same-origin preserva o cabeçalho Origin do POST do formulário local
// sem revelar o endereço secreto do configurador aos portais externos.
function send(res, code, body) {
    res.writeHead(code, {
        'Content-Type':'text/html; charset=utf-8',
        'Cache-Control':'no-store', 'Referrer-Policy':'same-origin', 'X-Content-Type-Options':'nosniff',
        'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"
    });
    res.end(body);
}

const server = http.createServer(async (req, res) => {
    if (req.url !== ticket || req.headers.host !== new URL(origin).host) return send(res,404,page('<h1>Página indisponível.</h1>'));
    if (req.method === 'GET') return send(res,200,form());
    if (req.method !== 'POST' || req.headers.origin !== origin ||
        !String(req.headers['content-type']).startsWith('application/x-www-form-urlencoded')) return send(res,403,page('<h1>Solicitação inválida.</h1><p>Feche esta página e reabra o configurador pelo arquivo Configurar-login.cmd. Use o endereço local exibido no terminal.</p>'));
    if (busy) return send(res,409,page('<h1>Já estamos salvando.</h1>'));
    busy = true;
    try {
        let raw = '';
        for await (const chunk of req) {
            raw += chunk;
            if (raw.length > 12000) throw new Error('Dados muito extensos.');
        }
        const values = {};
        const fields = new URLSearchParams(raw);
        for (const p of providers) {
            const id = (fields.get(p+'_CLIENT_ID') || '').trim();
            const secret = (fields.get(p+'_CLIENT_SECRET') || '').trim();
            if (!!id !== !!secret) throw new Error('Informe Client ID e Client Secret juntos para ' + p + '.');
            if (id && ![id,secret].every(v => /^[A-Za-z0-9._~+/=-]{1,512}$/.test(v))) throw new Error('Revise as credenciais de ' + p + '.');
            if (id) {
                values[p+'_CLIENT_ID'] = id;
                values[p+'_CLIENT_SECRET'] = secret;
            }
            values[p+'_REDIRECT_URI'] = callback(p);
        }
        saveEnv(values);
    } catch (e) {
        busy = false;
        return send(res,400,form(e.message === 'Dados muito extensos.' || e.message.startsWith('Informe') || e.message.startsWith('Revise') ? e.message : 'Não foi possível gravar o .env. Verifique a permissão da pasta.'));
    }
    let status;
    try {
        const db = require('../backend/config/connection');
        try { await db.init(); }
        finally { await db.close(); }
        status = '<h2>MySQL preparado.</h2><p>A tabela usuarios_oauth está pronta. Nenhum registro existente foi apagado.</p>';
    } catch {
        status = '<p class="error">As credenciais foram salvas, mas não foi possível preparar o MySQL agora. Ligue o MySQL no XAMPP e confira a configuração do banco; o Soberbrain prepara a tabela automaticamente ao iniciar.</p>';
    }
    send(res,200,page('<h1>Configuração salva!</h1>' + status + '<p>Feche esta janela e execute <strong>Iniciar-Soberbrain.cmd</strong>. Abra <a href="http://localhost:' + port + '">http://localhost:' + port + '</a> quando o servidor indicar que iniciou.</p><p>Você pode testar o novo login. Se já tem uma conta, entre pelo método antigo e vincule Google ou Discord no Perfil.</p>'));
    server.close();
});
server.listen(0, '127.0.0.1', () => {
    origin = 'http://127.0.0.1:' + server.address().port;
    const url = origin + ticket;
    console.log('Configuração local: ' + url);
    if (process.platform === 'win32' && !process.env.SOBER_NO_BROWSER) {
        const child = spawn('cmd.exe', ['/d','/s','/c','start "" "' + url + '"'], { stdio:'ignore', windowsHide:true });
        child.on('error', () => console.log('Abra o endereço acima no navegador.'));
    }
});
