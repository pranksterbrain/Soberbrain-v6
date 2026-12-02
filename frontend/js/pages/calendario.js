import { api, esc, dateLabel, today, error, toast } from '../core/api.js';
import { layout, profile, moodNames, react, icon } from '../core/interface.js';

/* 1. Estado, datas e utilitários */

layout('calendario');
const $ = selector => document.querySelector(selector);
const query = new URLSearchParams(location.search);
const key = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const validDate = value => typeof value === 'string'
    && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0, 10) === value
    && value >= '1900-01-01';

let records = [], favorites = new Set(), ready = false;
let favoriteStatus = 'loading', recordsFailed = false;
let selected = validDate(query.get('data')) && query.get('data') <= today() ? query.get('data') : today();
let current = new Date(selected + 'T12:00:00');
let favoriteBusy = false, deleteBusy = false, pendingDelete = null;
let generation = 0;
const monthKey = () => key(current.getFullYear(), current.getMonth(), 1).slice(0, 7);
current.setDate(1);

const consumption = { uso: 'Uso', sem_uso: 'Sem uso', vontade: 'Vontade' };
const validMood = r => Number.isInteger(r.humor) && r.humor >= 1 && r.humor <= 5;
const substances = r => r.substancias ?? (r.substancia_id ? [r] : []);
const activities = r => r.atividades ?? (r.atividade ? [r.atividade] : []);
const star = '<svg class="icon calendar-star" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.78 5.64 6.22.9-4.5 4.39 1.06 6.2L12 17.2l-5.56 2.93 1.06-6.2L3 9.54l6.22-.9L12 3Z"/></svg>';

/* 2. Registros do dia e ações individuais */

function drawDay() {
    const day = records.filter(r => r.data === selected);
    $('#day-title').textContent = 'Registros · ' + dateLabel(selected);
    $('#day-summary').textContent = day.length
        ? `${day.length} ${day.length === 1 ? 'registro neste dia' : 'registros neste dia'}.`
        : '';
    const fav = favorites.has(selected);
    $('#favorite-day').setAttribute('aria-pressed', String(fav));
    $('#favorite-day').setAttribute('aria-label', favoriteStatus === 'unavailable'
        ? 'Favoritos indisponíveis'
        : fav ? 'Remover dia dos favoritos' : 'Favoritar dia');
    $('#favorite-day').disabled = !ready || favoriteStatus !== 'ready' || favoriteBusy || selected > today();
    $('#favorite-label').textContent = favoriteStatus === 'unavailable'
        ? 'Indisponível'
        : fav ? 'Favoritado' : 'Favoritar';

    $('#day-records').innerHTML = day.length ? day.map((r, i) => `
        <article class="record">
            <div class="calendar-record-header">
                <div class="record-heading">
                    ${validMood(r) ? `<img class="record-mood" src="/assets/icons/mood-${r.humor}.png" alt=""><strong>${esc(moodNames[r.humor - 1])}</strong>` : '<strong>Registro do dia</strong>'}
                </div>
                <div class="calendar-record-actions">
                    <button type="button" class="icon-btn" data-edit="${r.id}"
                        aria-label="Editar registro ${i + 1}" title="Editar registro">${icon('edit')}</button>
                    <button type="button" class="icon-btn calendar-delete" data-delete="${r.id}"
                        aria-label="Excluir registro ${i + 1}" title="Excluir registro">${icon('trash')}</button>
                </div>
            </div>
            ${substances(r).map(s => `<p><strong>${esc(s.substancia)}</strong> · ${esc(consumption[s.consumo])}${s.quantidade ? ' · ' + esc(s.quantidade) : ''}${s.horario ? ' · ' + esc(s.horario) : ''}${s.contexto ? ' · ' + esc(s.contexto) : ''}${s.vontade ? ' · Vontade: ' + esc(s.vontade) + '/5' : ''}</p>`).join('')}
            ${activities(r).length ? `<p>${esc(activities(r).join(' · '))}</p>` : ''}
            <p>${esc([r.sono != null ? `Sono: ${r.sono} h` : null, r.energia != null ? `Energia: ${r.energia}/5` : null, r.estresse != null ? `Estresse: ${r.estresse}/5` : null].filter(Boolean).join(' · '))}</p>
            ${r.nota ? `<p>${esc(r.nota)}</p>` : ''}
        </article>`).join('') : '<p class="notice">Não há registros neste dia.</p>';
}

$('#day-records').addEventListener('click', event => {
    const button = event.target.closest('button[data-edit], button[data-delete]');
    if (!button || deleteBusy) return;
    const record = records.find(r => r.id === Number(button.dataset.edit || button.dataset.delete));
    if (!record || record.data !== selected) return;

    if (button.dataset.edit) {
        const params = new URLSearchParams({ editar: String(record.id), origem: 'calendario', data: selected });
        location.href = '/pages/diario.html?' + params;
    } else {
        openDelete(record);
    }
});

/* 3. Confirmação de exclusão */

const dialog = $('#delete-dialog');

function openDelete(record) {
    if (dialog.open) return;
    pendingDelete = record.id;
    $('#delete-description').textContent = `Excluir este registro de ${dateLabel(record.data)}? Esta ação não pode ser desfeita.`;
    $('#delete-error').textContent = '';
    dialog.showModal();
}

$('#cancel-delete').onclick = () => {
    if (!deleteBusy) dialog.close();
};
dialog.addEventListener('cancel', event => {
    if (deleteBusy) event.preventDefault();
});
dialog.addEventListener('close', () => {
    pendingDelete = null;
});

$('#confirm-delete').onclick = async () => {
    if (deleteBusy || pendingDelete === null) return;
    const id = pendingDelete;
    deleteBusy = true;
    $('#confirm-delete').disabled = true;
    $('#cancel-delete').disabled = true;
    $('#delete-error').textContent = '';
    try {
        await api('registros/' + id, 'DELETE');
        // O servidor confirmou a exclusão. Atualiza o calendário imediatamente.
        records = records.filter(r => r.id !== id);
        dialog.close();
        draw();
        $('#favorite-day').focus({ preventScroll: true });
        react('Registro excluído.');
        try {
            await loadMonth();
        } catch {
            toast('Registro excluído. Recarregue a página para atualizar todos os dados.');
        }
    } catch (e) {
        error($('#delete-error'), e);
    } finally {
        deleteBusy = false;
        $('#confirm-delete').disabled = false;
        $('#cancel-delete').disabled = false;
    }
};

/* 4. Favoritos: uma estrela por data, independente dos registros */

$('#favorite-day').onclick = async () => {
    if (!ready || favoriteStatus !== 'ready' || favoriteBusy || selected > today()) return;
    const day = selected;
    const adding = !favorites.has(day);
    favoriteBusy = true;
    $('#favorite-day').disabled = true;
    try {
        await api('favoritos-calendario/' + day, adding ? 'PUT' : 'DELETE');
        if (day.startsWith(monthKey())) {
            if (adding) favorites.add(day);
            else favorites.delete(day);
        }
        react(adding ? 'Dia favoritado.' : 'Dia removido dos favoritos.');
    } catch (e) {
        toast(e.message);
    } finally {
        favoriteBusy = false;
        draw();
        if (selected === day) $('#favorite-day').focus({ preventScroll: true });
    }
};

/* 5. Calendário e legenda */

function drawCalendar(monthRecords) {
    const y = current.getFullYear(), m = current.getMonth();
    const first = new Date(y, m, 1).getDay();
    const now = today();
    const grouped = new Map();
    for (const record of monthRecords) {
        if (!grouped.has(record.data)) grouped.set(record.data, []);
        grouped.get(record.data).push(record);
    }
    const last = new Date(y, m + 1, 0).getDate();
    $('#month').textContent = current.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    $('#prev').disabled = y === 1900 && m === 0;
    $('#next').disabled = monthKey() >= now.slice(0, 7);
    const blank = () => '<button class="day" disabled aria-hidden="true"></button>';
    const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    $('#calendar').innerHTML = weekdays.map(d => `<small>${d}</small>`).join('')
        + Array.from({ length: first }, blank).join('')
        + Array.from({ length: last }, (_, i) => {
            const d = key(y, m, i + 1);
            const day = grouped.get(d) || [], n = day.length;
            const mood = day.filter(validMood).sort((a, b) => b.id - a.id)[0]?.humor;
            const fav = favorites.has(d);
            const description = ready
                ? `${dateLabel(d)}, ${n} registro(s), ${mood ? moodNames[mood - 1] : 'Sem humor registrado'}${fav ? ', dia favorito' : ''}`
                : `${dateLabel(d)}, registros ainda não disponíveis`;
            return `<button class="day ${n ? 'active' : ''} ${d === selected ? 'mark' : ''} ${d === now ? 'is-today' : ''} ${fav ? 'is-favorite' : ''}"
                data-day="${d}" ${mood ? `data-mood="${mood}"` : ''}
                aria-pressed="${d === selected}" ${d === now ? 'aria-current="date"' : ''}
                aria-label="${esc(description)}" title="${esc(description)}">
                <span class="calendar-day-top">
                    <span class="day-number">${i + 1}</span>
                    ${fav ? `<span class="calendar-favorite-marker">${star}</span>` : ''}
                </span>
                ${mood ? `<img class="calendar-mood" src="/assets/icons/mood-${mood}.png" alt="" width="30" height="30">` : ''}
                ${n ? `<small>${n} reg.</small>` : ''}
            </button>`;
        }).join('')
        + Array.from({ length: (7 - (first + last) % 7) % 7 }, blank).join('');

    $('#calendar').querySelectorAll('[data-day]').forEach(button => {
        button.onclick = () => {
            selected = button.dataset.day;
            draw();
            $('#calendar').querySelector(`[data-day="${selected}"]`)?.focus({ preventScroll: true });
            react();
        };
    });
}

function drawLegend() {
    const legend = $('#calendar + .notice');
    if (!legend) return;
    legend.classList.add('calendar-legend');
    legend.innerHTML = moodNames.map((name, i) => `<span class="legend-item" data-mood="${i + 1}"><span class="legend-color"></span>${esc(name)}</span>`).join('')
        + '<span class="legend-item"><span class="legend-color"></span>Sem humor registrado</span>'
        + `<span class="legend-item"><span class="calendar-favorite-marker">${star}</span>Favorito</span>`;
}

/* 6. Estatísticas: uma emoção por registro, dias distintos por substância */

function drawCharts(rows) {
    const valid = rows.filter(validMood);
    $('#mood-chart').innerHTML = moodNames.map((name, i) => {
        const count = valid.filter(r => r.humor === i + 1).length;
        return `<div class="chart-row"><span>${esc(name)}</span><progress max="${Math.max(1, valid.length)}" value="${count}" aria-label="${esc(name)}"></progress><span>${count}</span></div>`;
    }).join('');
    const counts = new Map();
    for (const r of rows) {
        for (const s of substances(r)) {
            if (s.consumo === 'uso' && s.substancia) {
                if (!counts.has(s.substancia)) counts.set(s.substancia, new Set());
                counts.get(s.substancia).add(r.data);
            }
        }
    }
    $('#use-chart').innerHTML = counts.size
        ? [...counts].map(([name, days]) => `<div class="spread"><span>${esc(name)}</span><strong>${days.size} ${days.size === 1 ? 'dia' : 'dias'}</strong></div>`).join('')
        : '<p class="notice">Nenhum consumo relatado neste mês.</p>';
    const activityDays = new Map();
    for (const record of rows) {
        for (const name of activities(record)) {
            if (!activityDays.has(name)) activityDays.set(name, new Set());
            activityDays.get(name).add(record.data);
        }
    }
    const totalDays = new Set(rows.map(r => r.data)).size;
    $('#month-days').textContent = totalDays;
    $('#activity-chart').innerHTML = activityDays.size
        ? [...activityDays].sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]))
            .map(([name, dates]) => `<div class="chart-row activity-chart-row"><span>${esc(name)}</span><progress max="${Math.max(1, totalDays)}" value="${dates.size}" aria-label="${esc(name)}"></progress><span>${dates.size}</span></div>`).join('')
        : '<p class="notice">Nenhuma atividade registrada neste mês.</p>';

}

/* 7. Navegação e inicialização */

function draw() {
    const prefix = monthKey();
    const rows = records.filter(r => r.data.startsWith(prefix));
    drawCalendar(rows);

    // A grade de datas é independente da API: não desaparece se houver falha.
    if (!ready) {
        const message = recordsFailed
            ? 'Não foi possível carregar os registros. Recarregue a página.'
            : 'Carregando registros…';
        $('#day-title').textContent = 'Registros · ' + dateLabel(selected);
        $('#day-records').innerHTML = `<p class="notice">${message}</p>`;
        $('#mood-chart').textContent = message;
        $('#use-chart').textContent = message;
        $('#activity-chart').textContent = message;
        $('#month-days').textContent = '—';
        return;
    }

    drawCharts(rows);
    drawDay();
}

async function loadMonth() {
    const request = ++generation;
    const month = monthKey();
    records = [];
    favorites = new Set();
    ready = false;
    favoriteStatus = 'loading';
    recordsFailed = false;
    $('#error').textContent = '';
    $('#favorite-day').disabled = true;
    draw();

    const [entryResult, favoriteResult] = await Promise.allSettled([
        api('registros?mes=' + month),
        api('favoritos-calendario?mes=' + month)
    ]);
    // Respostas atrasadas não substituem o mês que o usuário acabou de abrir.
    if (request !== generation) return;
    if (entryResult.status === 'fulfilled' && Array.isArray(entryResult.value)) {
        records = entryResult.value;
        ready = true;
    } else {
        recordsFailed = true;
        error($('#error'), entryResult.reason || new Error('Não foi possível carregar os registros.'));
    }
    if (favoriteResult.status === 'fulfilled' && Array.isArray(favoriteResult.value)) {
        favorites = new Set(favoriteResult.value);
        favoriteStatus = 'ready';
    } else {
        favoriteStatus = 'unavailable';
        if (ready) error($('#error'), new Error('Calendário disponível. Não foi possível carregar os favoritos.'));
    }
    draw();
}

function changeMonth(direction) {
    const next = new Date(current);
    next.setMonth(next.getMonth() + direction);
    const prefix = key(next.getFullYear(), next.getMonth(), 1).slice(0, 7);
    if (prefix < '1900-01' || prefix > today().slice(0, 7)) return;
    current = next;
    selected = prefix === today().slice(0, 7) ? today() : prefix + '-01';
    loadMonth();
}

$('#prev').onclick = () => changeMonth(-1);
$('#next').onclick = () => changeMonth(1);
$('#go-today').onclick = () => {
    selected = today();
    const month = selected.slice(0, 7);
    if (month === monthKey()) { draw(); return; }
    current = new Date(selected + 'T12:00:00');
    current.setDate(1);
    loadMonth();
};

(async () => {
    drawLegend();
    draw();
    try {
        await Promise.all([profile(), loadMonth()]);
        if (query.get('acao') === 'editado') {
            react('Registro atualizado.');
            query.delete('acao');
            history.replaceState(null, '', location.pathname + (query.size ? '?' + query : ''));
        }
    } catch (e) {
        recordsFailed = true;
        draw();
        error($('#error'), e);
    }
})();
