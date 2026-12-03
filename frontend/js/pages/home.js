/* ========================================
   1. HUMOR E REGISTRO RÁPIDO
======================================== */
import { api, error } from '../core/api.js';
import { layout, profile, moodButtons, react, icon } from '../core/interface.js';

layout('home');
let mood = null;
const el = document.querySelector('#moods');

function select(value) {
    mood = mood === value ? null : value;
    moodButtons(el, mood, select);
    document.querySelector('#start-diary').href = '/pages/diario.html' + (mood ? '?humor=' + mood : '');
    const button = el.querySelector('[data-mood="' + value + '"]');
    button?.focus({ preventScroll: true });
    animateMood(button);
    react();
}

moodButtons(el, mood, select);

/* Feedback no toque/clique, inclusive ao desmarcar. O hover já é tratado por CSS.
   O nó é recriado a cada escolha e o gesto termina sem animação permanente. */
function animateMood(button) {
    if (!button || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
    const image = button.querySelector('img');
    if (!image) return;
    const finish = () => button.classList.remove('mood-react');
    image.addEventListener('animationend', finish, { once: true });
    image.addEventListener('animationcancel', finish, { once: true });
    button.classList.add('mood-react');
}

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
                <div class="summary-head"><span class="summary-icon">${icon('metas')}</span><small>Metas pessoais</small><span class="summary-arrow" aria-hidden="true">↗</span></div><strong class="stat">${data.metas}</strong>
                <h2>Seu caminho, suas metas.</h2><p>Veja seus objetivos e conquistas.</p>
            </a>
            <a class="card stack" href="/pages/calendario.html">
                <div class="summary-head"><span class="summary-icon">${icon('calendario')}</span><small>Dias com registros</small><span class="summary-arrow" aria-hidden="true">↗</span></div><strong class="stat">${data.dias}</strong>
                <p>Veja sua evolução.</p>
            </a>
            <a class="card stack" href="/pages/diario.html">
                <div class="summary-head"><span class="summary-icon">${icon('diario')}</span><small>Diário pessoal</small><span class="summary-arrow" aria-hidden="true">↗</span></div><strong class="stat">${data.registros}</strong>
                <p>Seus registros.</p>
            </a>`;
    } catch (err) {
        error(document.querySelector('#error'), err);
        document.querySelector('#home-stats').innerHTML = '<p class="notice">Resumo temporariamente indisponível. Você ainda pode acessar o Diário e as Metas.</p>';
    }
})();
