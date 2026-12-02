'use strict';

const { fail } = require('./errors');
const { today, add } = require('./progresso');
const { activities, goalActivities, consumption, goalTypes } = require('./catalogos');

/* 1. Tipos e datas civis */
function text(value, max, required = false) {
    if (typeof value !== 'string' || value.trim().length > max ||
        (required && !value.trim())) {
        fail('Revise os campos informados.');
    }
    return value.trim();
}

function integer(value, min, max) {
    if (!Number.isInteger(value) || value < min || value > max) {
        fail('Valor numérico inválido.');
    }
    return value;
}

function identifier(value) {
    return integer(Number(value), 1, 4294967295);
}

function civilDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
        !Number.isFinite(Date.parse(value)) ||
        new Date(value).toISOString().slice(0, 10) !== value ||
        value < '1900-01-01') {
        fail('Informe uma data válida.');
    }
    return value;
}

function date(value) {
    civilDate(value);
    if (value > today()) fail('Informe uma data válida, não futura.');
    return value;
}

function month(value) {
    if (typeof value !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
        fail('Mês inválido. Use AAAA-MM.');
    }
    const start = civilDate(value + '-01');
    if (start.slice(0, 4) === '9999' && start.slice(5, 7) === '12') fail('Mês inválido.');
    const end = new Date(start + 'T00:00:00Z');
    end.setUTCMonth(end.getUTCMonth() + 1);
    return { start, end: end.toISOString().slice(0, 10) };
}

function email(value) {
    const result = text(value, 120, true).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result)) fail('Informe um e-mail válido.');
    return result;
}

function credentials(body) {
    return { email: email(body.email), senha: text(body.senha, 128, true) };
}

function registration(body) {
    const data = credentials(body);
    if (data.senha.length < 8) fail('A senha deve ter ao menos 8 caracteres.');
    return { ...data, nome: text(body.nome, 60, true) };
}

function member(value, options, message) {
    if (!options.includes(value)) fail(message);
    return value;
}

function substance(value, catalog) {
    const id = integer(value, 1, 4294967295);
    if (!catalog.has(id)) fail('Substância inválida.');
    return id;
}

function optionalLevel(value) {
    return value == null ? null : integer(value, 1, 5);
}

/* 2. Regras dos formulários */
function goal(body, catalog) {
    const tipo = member(body.tipo, goalTypes, 'Tipo inválido.');
    const dias = integer(body.dias, 1, 3650);
    return {
        titulo: text(body.titulo, 80, true),
        tipo,
        inicio: date(body.inicio),
        dias,
        substancia_id: tipo === 'bemestar' ? null : substance(body.substancia_id, catalog),
        limite: tipo === 'abstinencia' ? 0 : integer(body.limite, tipo === 'reducao' ? 0 : 1, dias),
        atividade: tipo === 'bemestar' ? member(body.atividade, goalActivities, 'Atividade inválida.') : null
    };
}

function extended(body) {
    return ['substancias', 'atividades', 'sono', 'energia', 'estresse'].some(key => Object.hasOwn(body, key));
}

function entry(body, catalog) {
    const data = date(body.data);
    const humor = optionalLevel(body.humor);
    const nota = text(body.nota ?? '', 2000);
    if (!extended(body)) {
        const atividade = body.atividade ? member(body.atividade, goalActivities, 'Atividade inválida.') : null;
        const substancia_id = body.substancia_id == null ? null : substance(body.substancia_id, catalog);
        const consumo = substancia_id ? member(body.consumo, consumption, 'Selecione o registro de consumo.') : null;
        const quantidade = consumo === 'uso' ? text(body.quantidade ?? '', 60) : '';
        if (!humor && !atividade && !nota && !substancia_id) fail('Preencha ao menos uma informação.');
        return { data, humor, nota, atividade, substancia_id, consumo, quantidade };
    }

    const acts = body.atividades ?? [];
    const subs = body.substancias ?? [];
    if (!Array.isArray(acts) || acts.length > activities.length ||
        !Array.isArray(subs) || subs.length > catalog.size) fail('Revise as seleções.');

    const atividades = [...new Set(acts.map(a => member(a, activities, 'Atividade inválida.')))];
    const sono = body.sono ?? null;
    if (sono !== null && (typeof sono !== 'number' || !Number.isFinite(sono) || sono < 0 || sono > 24)) {
        fail('Sono: informe de 0 a 24 horas.');
    }
    const energia = optionalLevel(body.energia);
    const estresse = optionalLevel(body.estresse);
    const seen = new Set();
    const substancias = subs.map(s => {
        if (!s || typeof s !== 'object' || Array.isArray(s)) fail('Substância inválida.');
        const substancia_id = substance(s.substancia_id, catalog);
        if (seen.has(substancia_id)) fail('Não repita a mesma substância no registro.');
        seen.add(substancia_id);
        const consumo = member(s.consumo, consumption, 'Informe o que aconteceu para cada substância.');
        const quantidade = consumo === 'uso' ? text(s.quantidade ?? '', 60) : '';
        const horario = consumo === 'uso' ? text(s.horario ?? '', 5) : '';
        if (horario && !/^([01]\d|2[0-3]):[0-5]\d$/.test(horario)) fail('Horário inválido.');
        return { substancia_id, consumo, quantidade, horario, contexto: text(s.contexto ?? '', 160), vontade: optionalLevel(s.vontade) };
    });
    if (!humor && !nota && !atividades.length && !substancias.length &&
        sono === null && energia === null && estresse === null) fail('Preencha ao menos uma informação.');
    return { data, humor, nota, atividades, substancias, sono, energia, estresse };
}

module.exports = { text, integer, identifier, date, civilDate, month, credentials, registration, goal, extended, entry };
