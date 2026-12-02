/* ========================================
   1. HUMOR E REGISTRO RÁPIDO
======================================== */
import { api, error } from '../core/api.js';
import { layout, profile, moodButtons, react } from '../core/interface.js';

layout('home');
let mood = null;
const el = document.querySelector('#moods');

function select(value) {
    mood = mood === value ? null : value;
    moodButtons(el, mood, select);
    document.querySelector('#start-diary').href = '/pages/diario.html' + (mood ? '?humor=' + mood : '');
    el.querySelector('[data-mood="' + value + '"]')?.focus({ preventScroll: true });
    react();
}

moodButtons(el, mood, select);

/* ========================================
   2. RESUMO PESSOAL
======================================== */
(async () => {
    try {
        const data = await api('resumo');
        const user = data.usuario;
        // Reutiliza o perfil já recebido, sem uma segunda requisição.
        await profile(user);
        document.querySelector('#hello').textContent = user.nome.split(' ')[0];
        document.querySelector('#home-stats').innerHTML = `
            <a class="card stack summary-primary" href="/pages/metas.html">
                <small>Metas pessoais</small><strong class="stat">${data.metas}</strong>
                <h2>Seu caminho, suas metas.</h2><p>Veja seus objetivos e conquistas →</p>
            </a>
            <a class="card stack" href="/pages/calendario.html">
                <small>Dias com registros</small><strong class="stat">${data.dias}</strong>
                <p>Veja sua evolução →</p>
            </a>
            <a class="card stack" href="/pages/diario.html">
                <small>Diário pessoal</small><strong class="stat">${data.registros}</strong>
                <p>Seus registros →</p>
            </a>`;
    } catch (err) {
        error(document.querySelector('#error'), err);
        document.querySelector('#home-stats').innerHTML = '<p class="notice">Resumo temporariamente indisponível. Você ainda pode acessar o Diário e as Metas.</p>';
    }
})();
