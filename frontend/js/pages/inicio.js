/* ========================================
   1. APRESENTAÇÃO E QUESTIONÁRIO OPCIONAL
======================================== */
import { renderFooter } from '../core/interface.js';

renderFooter();
const question = document.querySelector('#questionnaire');
const open = document.querySelector('#questions');
open.onclick = () => {
    question.hidden = false;
    open.setAttribute('aria-expanded', 'true');
    question.querySelector('input').focus();
};

document.querySelector('#skip').onclick = () => {
    question.hidden = true;
    open.setAttribute('aria-expanded', 'false');
    open.focus();
};

document.querySelector('#welcome-form').onsubmit = event => {
    event.preventDefault();
    const interest = new FormData(event.currentTarget).get('interest');
    location.assign(interest === 'metas' ? '/pages/metas.html' : '/pages/diario.html');
};

/* ========================================
   2. BENEFÍCIOS DO PROJETO
======================================== */
const labels = [
    'Entenda melhor a si mesmo',
    'Acompanhe sua evolução dia após dia',
    'Perceba o que vem antes da vontade de consumir',
    'Seu espaço, suas escolhas',
    'Um dia difícil não apaga seu progresso'
];

document.querySelector('#benefits').innerHTML = labels.map((label, i) => `
    <article class="benefit">
        <img src="/assets/icons/benefit-${i + 1}.png" alt="" loading="lazy" decoding="async">
        <p>${label}</p>
    </article>`).join('');
