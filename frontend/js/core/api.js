/* ========================================
   1. CLIENTE HTTP
======================================== */
export async function api(path, method = 'GET', data) {
    const options = {
        method,
        headers: { Accept: 'application/json', 'X-Soberbrain-Request': '1' },
        cache: 'no-store',
        credentials: 'same-origin',
        signal: AbortSignal.timeout(20000)
    };
    if (data !== undefined) {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(data);
    }

    let response;
    try {
        response = await fetch('/api/' + path, options);
    } catch {
        throw new Error('Não foi possível conectar. Confira o servidor e tente novamente.');
    }

    let result;
    try {
        result = await response.json();
    } catch {
        throw new Error('Resposta inesperada do servidor. Recarregue a página.');
    }

    if (!response.ok) {
        if (response.status === 401 && !['login', 'cadastro', 'auth/providers'].includes(path)) {
            location.replace('/login.html');
        }
        const err = new Error(result?.erro || 'Não foi possível concluir a operação.');
        err.status = response.status;
        throw err;
    }
    return result;
}

/* ========================================
   2. FORMATAÇÃO E DATAS
======================================== */
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = value => String(value ?? '').replace(/[&<>"']/g, char => entities[char]);
export const dateLabel = value => value ? value.split('-').reverse().join('/') : '—';
const dateFormatter = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit'
});
export const today = () => dateFormatter.format(new Date());

/* ========================================
   3. FEEDBACK E COMPONENTES DE FORMULÁRIO
======================================== */
export function toast(message) {
    const element = document.querySelector('#toast');
    if (!element) return;
    element.textContent = message;
    element.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { element.hidden = true; }, 3800);
}

export function error(element, err) {
    if (element) element.textContent = err?.message || String(err);
}

export function substances(select, items, optional = false) {
    const groups = new Map();
    for (const item of items) {
        if (!groups.has(item.categoria)) groups.set(item.categoria, []);
        groups.get(item.categoria).push(item);
    }
    select.innerHTML = (optional ? '<option value="">Não informar</option>' : '<option value="">Selecione uma substância</option>')
        + [...groups].map(([category, substances]) =>
            `<optgroup label="${esc(category)}">${substances.map(item =>
                `<option value="${item.id}">${esc(item.nome)}</option>`).join('')}</optgroup>`
        ).join('');
}

/* Impede ações concorrentes e restaura o estado dos controles. */
export async function busy(controls, action) {
    const elements = Array.from(controls);
    const previous = elements.map(control => control.disabled);
    elements.forEach(control => { control.disabled = true; });
    try {
        return await action();
    } finally {
        elements.forEach((control, index) => { control.disabled = previous[index]; });
    }
}
