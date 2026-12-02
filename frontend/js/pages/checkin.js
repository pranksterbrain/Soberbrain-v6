/* ========================================
   1. HUMOR E FORMULÁRIO COMPLEMENTAR
======================================== */
import { api, today, error, busy } from '../core/api.js';
import { moodButtons, react, layout, profile } from '../core/interface.js';

layout('checkin');
let mood = null;
let saving = false;
const el = document.querySelector('#moods');
const form = document.querySelector('#checkin');
const submit = form.querySelector('button[type="submit"]');
const err = document.querySelector('#error');

function set(value) {
    mood = mood === value ? null : value;
    moodButtons(el, mood, set);
    el.querySelector('[data-mood="' + value + '"]')?.focus({ preventScroll: true });
    react();
}

moodButtons(el, mood, set);

/* ========================================
   2. SALVAMENTO
======================================== */
form.onsubmit = async event => {
    event.preventDefault();
    if (saving) return;
    if (!mood) {
        err.textContent = 'Escolha um humor para continuar.';
        el.querySelector('button')?.focus();
        return;
    }
    saving = true;
    err.textContent = '';
    try {
        await busy([submit], () => api('registros', 'POST', {
            data: today(), humor: mood, nota: form.elements.nota.value
        }));
        form.reset();
        mood = null;
        moodButtons(el, mood, set);
        react('Check-in salvo no Diário.');
    } catch (e) {
        error(err, e);
    } finally {
        saving = false;
    }
};
profile().catch(e => error(err, e));
