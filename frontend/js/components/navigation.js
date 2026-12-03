/* ========================================
   1. NAVEGAÇÃO E CABEÇALHO
======================================== */
import { api, esc, toast, today, busy } from '../core/api.js';
import { logo, renderFooter } from './footer.js';
import { icon } from './icons.js';
import { applyPreferences } from './preferences.js';

const links = [
    ['home', 'Início', '/'],
    ['diario', 'Diário', '/pages/diario.html'],
    ['calendario', 'Calendário', '/pages/calendario.html'],
    ['metas', 'Metas', '/pages/metas.html']
];

const crumbs = {
    home: 'Meu espaço',
    diario: 'Meu ritmo', calendario: 'Evolução', metas: 'Metas pessoais',
    perfil: 'Meu perfil', checkin: 'Check-in rápido', privacidade: 'Transparência'
};

export function layout(page) {
    const sidebar = document.querySelector('#sidebar');
    const top = document.querySelector('#top');
    sidebar.innerHTML = `
        <div class="header-inner">
            <a class="brand" href="/">${logo}<span>SoberBrain</span></a>
            <nav class="nav" aria-label="Navegação principal">
                ${links.map(([key, name, href]) => `<a href="${href}" ${key === page ? 'aria-current="page"' : ''}>${icon(key)}<span>${name}</span></a>`).join('')}
            </nav>
            <div class="account">
                <a href="/pages/perfil.html" class="profile-link" aria-label="Meu perfil" ${page === 'perfil' ? 'aria-current="page"' : ''}>
                    <span id="user-name" class="sr"></span>
                    <span class="avatar" id="initial">${icon('perfil')}</span>
                </a>
                <button class="btn ghost sm" id="logout" type="button">Sair</button>
            </div>
        </div>`;

    const date = new Intl.DateTimeFormat('pt-BR', {
        timeZone: 'America/Sao_Paulo', weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric'
    }).format(new Date());
    top.innerHTML = `<span class="crumb"><span class="crumb-dot" aria-hidden="true"></span>${esc(crumbs[page] || '')}</span>
        <time class="date-label" datetime="${today()}">${esc(date.charAt(0).toUpperCase() + date.slice(1))}</time>`;
    renderFooter();

    const logout = document.querySelector('#logout');
    logout.onclick = async () => {
        if (logout.disabled) return;
        try {
            await busy([logout], () => api('sair', 'POST'));
            location.assign('/login.html');
        } catch (e) { toast(e.message); }
    };
}

/* ========================================
   2. PERFIL AUTENTICADO
======================================== */
export async function profile(existing) {
    const user = existing || await api('perfil');
    const name = document.querySelector('#user-name');
    const initial = document.querySelector('#initial');
    if (name) name.textContent = user.nome;
    if (initial) initial.title = user.nome;
    applyPreferences(user);
    return user;
}
