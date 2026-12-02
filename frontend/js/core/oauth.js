import { api } from './api.js';

const messages = {
    disabled: 'Este método de login ainda não está configurado.',
    host: 'Abra o Soberbrain pelo endereço localhost configurado.',
    state: 'A tentativa expirou ou não foi iniciada neste navegador. Tente novamente.',
    cancelled: 'A autorização foi cancelada.',
    session: 'Entre novamente na sua conta antes de vincular.',
    provider: 'Não foi possível autenticar com o provedor. Tente novamente.',
    email: 'O provedor precisa informar um e-mail verificado.',
    existing: 'Já existe uma conta com este e-mail. Entre pelo método original e vincule o novo login no Perfil.',
    collision: 'A identidade já está vinculada a outra conta ou houve um conflito. Tente novamente.',
    busy: 'Há muitas tentativas em andamento. Aguarde alguns minutos.',
    linked: 'Conta vinculada com sucesso.',
    already: 'Uma conta deste provedor já está vinculada ao perfil.'
};
function showMessage(target) {
    const url = new URL(location.href);
    const message = url.searchParams.get('oauth');
    if (!message) return;
    target.textContent = Object.hasOwn(messages, message) ? messages[message] : 'Não foi possível concluir o login.';
    url.searchParams.delete('oauth');
    history.replaceState(null, '', url.pathname + url.search + url.hash);
}
// Login: mantém os métodos visíveis mesmo quando falta configuração.
export async function socialLogin() {
    const statusMessage = document.querySelector('#oauth-login-status');
    const providers = [
        ['google', 'Google'],
        ['discord', 'Discord']
    ];

    showMessage(document.querySelector('#error'));

    try {
        // Consulta pública: não exige sessão e não expõe credenciais.
        const response = await fetch('/api/auth/providers', {
            headers: { Accept: 'application/json' },
            cache: 'no-store'
        });

        if (!response.ok) throw new Error('Status indisponível');

        const status = await response.json();

        if (providers.some(([provider]) => typeof status[provider] !== 'boolean')) {
            throw new Error('Resposta inválida');
        }

        const unavailable = [];

        for (const [provider, name] of providers) {
            const button = document.querySelector('#login-' + provider);
            button.disabled = !status[provider];

            if (status[provider]) {
                button.onclick = () => {
                    location.assign('/api/auth/' + provider);
                };
            } else {
                button.onclick = null;
                button.title = 'Método ainda não configurado no servidor.';
                unavailable.push(name);
            }
        }

        statusMessage.hidden = unavailable.length === 0;

        if (unavailable.length) {
            statusMessage.textContent =
                'Login com ' + unavailable.join(' e ') +
                ' ainda não configurado. Verifique o arquivo .env e reinicie o servidor.';
        }
    } catch {
        // Login por e-mail e senha continua funcionando.
        statusMessage.hidden = false;
        statusMessage.textContent =
            'Não foi possível consultar os métodos de login. Verifique o servidor e recarregue a página.';
    }
}

export async function socialConnections() {
    const section = document.querySelector('#social-connections');
    const message = document.querySelector('#oauth-message');
    showMessage(message);
    try {
        const [status, linked] = await Promise.all([api('auth/providers'), api('auth/connections')]);
        section.hidden = !status.google && !status.discord && !linked.google && !linked.discord && !message.textContent;
        const connected = [];
        for (const [provider, name] of [['google', 'Google'], ['discord', 'Discord']]) {
            const form = document.querySelector('#connect-' + provider);
            form.hidden = !status[provider] || linked[provider];
            form.addEventListener('submit', async event => {
                event.preventDefault();
                const button = form.querySelector('button');
                button.disabled = true;
                try {
                    const result = await api('auth/' + provider + '/link', 'POST', {});
                    location.href = result.url;
                } catch (e) {
                    message.textContent = e.message;
                    button.disabled = false;
                }
            });
            if (linked[provider]) connected.push(name);
        }
        const list = document.querySelector('#connected-list');
        list.textContent = connected.length ? 'Vinculado: ' + connected.join(' e ') : 'Nenhuma conta externa vinculada.';
        list.hidden = false;
    } catch {
        if (message.textContent) section.hidden = false;
    }
}
