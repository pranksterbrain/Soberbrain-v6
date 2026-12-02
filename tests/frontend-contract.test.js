'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pages } = require('../backend/routes/web.routes');
const root = path.resolve(__dirname, '../frontend');

function walk(folder) {
    return fs.readdirSync(folder, { withFileTypes: true }).flatMap(item => {
        const file = path.join(folder, item.name);
        return item.isDirectory() ? walk(file) : [file];
    });
}

test('Views possuem recursos válidos, IDs únicos e módulos externos', () => {
    const views = [...new Set(Object.values(pages))];
    for (const view of views) {
        const source = fs.readFileSync(path.join(root, 'views', view), 'utf8');
        const ids = [...source.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
        assert.equal(ids.length, new Set(ids).size, view + ': IDs duplicados');
        assert.match(source, /<html lang="pt-BR"/i, view);
        assert.match(source, /<meta name="viewport"/i, view);
        assert.doesNotMatch(source, /\s(?:style|onclick|onload)="|<script(?![^>]*src=)/i, view);
        for (const [, url] of source.matchAll(/(?:href|src)="(\/(?:css|assets|js)\/[^"]+)"/g)) {
            assert.ok(fs.existsSync(path.join(root, url.slice(1))), view + ': ' + url);
        }
    }
});

test('Variáveis CSS centralizadas e importações de módulos existentes', () => {
    const files = walk(root).filter(file => /\.(css|js)$/.test(file));
    const css = files.filter(file => file.endsWith('.css')).map(file => fs.readFileSync(file, 'utf8')).join('\n');
    const vars = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1]));
    for (const [, name] of css.matchAll(/var\(\s*(--[\w-]+)/g)) {
        assert.ok(vars.has(name), 'CSS: variável não definida ' + name);
    }
    for (const file of files.filter(file => file.endsWith('.js'))) {
        const code = fs.readFileSync(file, 'utf8');
        for (const [, relative] of code.matchAll(/(?:from\s+|import\s*)['"](\.[^'"]+)['"]/g)) {
            assert.ok(fs.existsSync(path.resolve(path.dirname(file), relative)), file + ': ' + relative);
        }
    }
});
