import { layout, profile } from '../core/interface.js';

/* A política permanece acessível antes do login. */
layout('privacidade');
(async () => {
    const logout = document.querySelector('#logout');
    const account = document.querySelector('.profile-link');
    try {
        const response = await fetch('/api/perfil', { cache: 'no-store' });
        if (!response.ok) throw new Error('Sem sessão');
        await profile(await response.json());
    } catch {
        logout.hidden = true;
        account.href = '/login.html';
        account.setAttribute('aria-label', 'Entrar');
        account.removeAttribute('aria-current');
    }
})();
