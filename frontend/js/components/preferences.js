import { today, toast } from '../core/api.js';

/* Preferências: tema claro alternativo e lembrete discreto dentro do app. */
let timer;
const timeFormat = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});

export function applyPreferences(user) {
    clearInterval(timer);
    const preferences = user?.preferencias;
    document.documentElement.dataset.theme = preferences?.tema === 'contraste' ? 'contraste' : 'claro';
    if (!preferences?.lembrete_hora || !user.id) return;

    let shownToday = null;
    function check() {
        if (document.hidden || timeFormat.format(new Date()) < preferences.lembrete_hora) return;
        const day = today();
        if (shownToday === day) return;
        const key = 'sb-reminder-' + user.id;
        try {
            if (sessionStorage.getItem(key) === day) return;
            sessionStorage.setItem(key, day);
        } catch {
            // O lembrete também funciona quando o armazenamento está bloqueado.
        }
        shownToday = day;
        toast('Que tal reservar um momento para registrar seu dia?');
    }
    check();
    timer = setInterval(check, 60000);
}
