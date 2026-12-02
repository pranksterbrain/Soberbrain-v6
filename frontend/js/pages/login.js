/* ========================================
   1. ESTADO E MODO DE AUTENTICAÇÃO
======================================== */
import { renderFooter } from '../core/interface.js';
import { api, error, busy } from '../core/api.js';
import { socialLogin } from '../core/oauth.js';

renderFooter();
const $ = selector => document.querySelector(selector);
const form = $('#auth-form');
const controls = [$('#submit'), $('#toggle'), $('#demo')];
let create = new URLSearchParams(location.search).get('modo') === 'cadastro';
let pending = false;

function renderMode() {
    $('#name-field').hidden = !create;
    form.elements.nome.required = create;
    form.elements.nome.disabled = !create;
    $('#auth-title').textContent = create ? 'Crie seu espaço' : 'Entre no seu espaço';
    $('#submit').textContent = create ? 'Criar conta' : 'Entrar';
    $('#toggle').textContent = create ? 'Já tenho uma conta' : 'Criar conta';
    form.elements.senha.autocomplete = create ? 'new-password' : 'current-password';
    $('#error').textContent = '';
}

$('#toggle').onclick = () => {
    if (pending) return;
    create = !create;
    renderMode();
    (create ? form.elements.nome : form.elements.email).focus();
};

/* ========================================
   2. ENTRAR, CADASTRAR E DEMONSTRAR
======================================== */
async function submit(action) {
    if (pending) return;
    pending = true;
    $('#error').textContent = '';
    try {
        await busy(controls, action);
    } catch (err) {
        error($('#error'), err);
    } finally {
        pending = false;
    }
}

form.onsubmit = event => {
    event.preventDefault();
    return submit(async () => {
        const data = Object.fromEntries(new FormData(form));
        await api(create ? 'cadastro' : 'login', 'POST', data);
        location.assign(create ? '/pages/inicio.html' : '/');
    });
};

$('#demo').onclick = () => submit(async () => {
    await api('demo', 'POST');
    location.assign('/');
});

renderMode();
socialLogin();
