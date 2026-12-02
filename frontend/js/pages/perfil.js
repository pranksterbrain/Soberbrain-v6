/* ========================================
   1. DADOS E CONEXÕES DE PERFIL
======================================== */
import { api, error, toast, busy } from '../core/api.js';
import { layout, profile, react } from '../core/interface.js';
import { socialConnections } from '../core/oauth.js';

layout('perfil');
const $ = selector => document.querySelector(selector);
const form = $('#profile-form');
const submit = form.querySelector('button');
const controls = [submit, $('#export'), $('#delete'), $('#signout')];
let pending = false;

async function load() {
    const user = await profile();
    form.elements.nome.value = user.nome;
    form.elements.email.value = user.email;
    submit.disabled = false;
}

async function perform(action) {
    if (pending) return;
    pending = true;
    $('#error').textContent = '';
    try { await busy(controls, action); }
    catch (err) { error($('#error'), err); toast(err.message); }
    finally { pending = false; }
}

form.onsubmit = event => {
    event.preventDefault();
    return perform(async () => {
        await api('perfil', 'PUT', { nome: form.elements.nome.value });
        await load();
        react('Perfil atualizado.');
    });
};

/* ========================================
   2. PRIVACIDADE, EXPORTAÇÃO E EXCLUSÃO
======================================== */
$('#export').onclick = () => perform(async () => {
    const data = await api('exportar');
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'soberbrain-dados.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    react('Arquivo de dados preparado.');
});

$('#delete').onclick = () => {
    if (pending || !confirm('Excluir permanentemente esta conta, metas e registros?')) return;
    return perform(async () => {
        await api('perfil', 'DELETE');
        location.assign('/login.html');
    });
};

$('#signout').onclick = () => $('#logout').click();
submit.disabled = true;
load().catch(err => error($('#error'), err));
socialConnections();

/* ========================================
   3. PREFERÊNCIAS E LEMBRETES
======================================== */
const settings = $('#preferences-form');
const settingsButton = settings.querySelector('button[type="submit"]');
const reminder = settings.elements.lembrete;
const hour = settings.elements.lembrete_hora;
function showReminder() {
    $('#reminder-field').hidden = !reminder.checked;
    hour.disabled = !reminder.checked;
    hour.required = reminder.checked;
}
reminder.onchange = showReminder;

async function loadSettings() {
    const preferences = await api('preferencias');
    settings.elements.tema.value = preferences.tema;
    reminder.checked = preferences.lembrete_hora !== null;
    hour.value = preferences.lembrete_hora || '20:00';
    showReminder();
    settingsButton.disabled = false;
}

settings.onsubmit = async event => {
    event.preventDefault();
    if (settingsButton.disabled) return;
    $('#preferences-error').textContent = '';
    try {
        await busy([settingsButton], async () => {
            await api('preferencias', 'PUT', {
                tema: settings.elements.tema.value,
                lembrete_hora: reminder.checked ? hour.value : null
            });
            await profile();
            react('Preferências salvas.');
        });
    } catch (err) {
        error($('#preferences-error'), err);
    }
};
loadSettings().catch(err => error($('#preferences-error'), err));
