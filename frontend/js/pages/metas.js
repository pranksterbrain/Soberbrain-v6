/* ========================================
   1. ESTADO E RÓTULOS
======================================== */
import { api, esc, dateLabel, today, substances, error, toast, busy } from '../core/api.js';
import { layout, profile, icon, react } from '../core/interface.js';

layout('metas');
const $ = selector => document.querySelector(selector);
const dialog = $('#goal-dialog');
const form = $('#goal-form');
const fields = form.elements;
const submit = form.querySelector('button[type="submit"]');
let goals = [];
let filter = 'all';
let editing = null;
let saving = false;
let generation = 0;

const labels = {
    abstinencia: 'Tempo sem consumo relatado',
    reducao: 'Redução de frequência',
    bemestar: 'Bem-estar'
};

function ongoing(goal) {
    const p = goal.progresso;
    return !p.complete && !p.failed && (goal.tipo === 'abstinencia' || p.elapsed < goal.dias);
}

/* ========================================
   2. PROGRESSÃO E CONTADORES
======================================== */
function calendarCounter(start, end) {
    const a = new Date(start + 'T00:00:00Z');
    const b = new Date(end + 'T00:00:00Z');
    let months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
    const anniversary = n => {
        const lastDay = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + n + 1, 0));
        return new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + n, Math.min(a.getUTCDate(), lastDay.getUTCDate())));
    };
    if (anniversary(months) > b) months--;
    months = Math.max(0, months);
    const days = Math.max(0, Math.floor((b - a) / 86400000));
    return [days, Math.floor(days / 7), months, Math.floor(months / 12)];
}

function milestones(goal) {
    const p = goal.progresso;
    const filled = p.milestones.filter(day => p.value >= day).length;
    return `<div class="milestones" aria-label="${filled} de 5 marcos alcançados">
        ${p.milestones.map((day, i) => `
            <div class="milestone ${p.value >= day ? 'done' : i === filled ? 'next' : ''}">
                <span class="dot">${p.value >= day ? '✓' : i + 1}</span><span>${day}d</span>
            </div>`).join('')}
    </div>`;
}

function abstinence(goal) {
    const p = goal.progresso;
    if (p.complete) {
        const counts = calendarCounter(p.anchor, today());
        return `<div class="stack">
            <div class="spread">
                <strong>Tempo sem consumo relatado</strong>
                <span class="goal-state done">${icon('check')} Marco alcançado</span>
            </div>
            <div class="counter">
                ${counts.map((value, i) => `<div><strong>${value}</strong><span>${['Dias','Semanas','Meses','Anos'][i]}</span></div>`).join('')}
            </div>
            <p class="notice">Desde ${dateLabel(p.anchor)} · unidades totais equivalentes.</p>
        </div>`;
    }
    return `<div class="spread">
        <div class="progress-number">${p.value} <small>/ ${goal.dias} dias</small></div>
        <span class="muted">${Math.floor(p.ratio * 100)}%</span>
    </div>
    ${milestones(goal)}
    <p class="notice">Desde ${dateLabel(p.anchor)} · ${Math.max(0, goal.dias - p.value)} dia(s) até o objetivo.</p>`;
}

function otherProgress(goal) {
    const p = goal.progresso;
    const reduction = goal.tipo === 'reducao';
    const detail = reduction
        ? `${p.observed} de ${goal.dias} dias com consumo ou ausência registrada. A conclusão exige o registro de todos os dias.`
        : `Atividade: ${esc(goal.atividade === 'humor' ? 'Registro de humor' : goal.atividade)}.`;
    return `<div class="spread">
        <div class="progress-number">${p.value} <small>/ ${p.target} ${reduction ? 'dias com uso (limite)' : 'dias registrados'}</small></div>
        <span class="muted">${reduction ? Math.min(p.elapsed, goal.dias) + '/' + goal.dias + ' dias' : Math.floor(p.ratio * 100) + '%'}</span>
    </div>
    <div class="bar"><progress max="100" value="${Math.round(p.ratio * 100)}" aria-label="${reduction ? 'Tempo transcorrido' : 'Progresso da meta'}"></progress></div>
    <p class="notice">${detail} Período: ${dateLabel(goal.inicio)} a ${dateLabel(p.end)}.</p>`;
}

/* ========================================
   3. CARTÕES, FILTROS E CONQUISTAS
======================================== */
function card(goal) {
    const p = goal.progresso;
    const ab = goal.tipo === 'abstinencia';
    const ended = !ab && p.elapsed >= goal.dias;
    const state = p.complete ? 'Concluída' : p.failed ? 'Objetivo não alcançado' : ended ? 'Período encerrado' : 'Em andamento';
    return `<article class="card item-meta">
        <div class="spread goal-header">
            <div class="goal-title">
                <div class="goal-icon">${icon(ab ? 'metas' : goal.tipo === 'reducao' ? 'leaf' : 'award')}</div>
                <div><h3>${esc(goal.titulo)}</h3><p class="goal-type">${esc(goal.substancia || 'Hábitos')} · ${labels[goal.tipo]}</p></div>
            </div>
            <span class="goal-state ${p.complete ? 'done' : p.failed ? 'warn' : ''}">${state}</span>
        </div>
        ${ab ? abstinence(goal) : otherProgress(goal)}
        ${ab ? `<p class="notice">${p.observed} dia(s) com ausência de consumo registrada nesta sequência. Dias sem registro não são confirmação.</p>` : ''}
        <div class="spread goal-bottom">
            <a href="/pages/diario.html${goal.substancia_id ? '?substancia=' + goal.substancia_id : ''}" class="btn ghost sm">Registrar no Diário ${icon('arrow')}</a>
            <div class="row">
                <button class="icon-btn" data-edit="${goal.id}" aria-label="Editar título de ${esc(goal.titulo)}">${icon('edit')}</button>
                <button class="icon-btn" data-delete="${goal.id}" aria-label="Excluir ${esc(goal.titulo)}">${icon('trash')}</button>
            </div>
        </div>
    </article>`;
}

function render() {
    const achievements = goals.flatMap(goal => goal.conquistas.map(c => ({ ...c, titulo: goal.titulo })))
        .sort((a, b) => b.data.localeCompare(a.data));
    $('#active').textContent = goals.filter(ongoing).length;
    $('#achieved').textContent = achievements.length;
    $('#tracked').textContent = new Set(goals.map(goal => goal.substancia_id).filter(Boolean)).size;
    const visible = goals.filter(goal => filter === 'all' || (filter === 'done' ? goal.progresso.complete : ongoing(goal)));
    $('#goals').innerHTML = visible.length
        ? visible.map(card).join('')
        : '<div class="empty"><h3>Nenhuma meta por aqui.</h3><p>Crie um objetivo para acompanhar sua evolução.</p></div>';
    $('#history').innerHTML = achievements.length
        ? achievements.map(c => `<div class="history-entry">${icon('award')}<div><strong>${esc(c.titulo)}</strong><br><small>Registrada em ${dateLabel(c.data)}</small></div></div>`).join('')
        : '<p class="notice">As conquistas aparecerão aqui quando você alcançar seus objetivos.</p>';
}

function setFilter(value) {
    filter = value;
    document.querySelectorAll('[data-filter]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
    });
    render();
}

document.querySelectorAll('[data-filter]').forEach(button => {
    button.onclick = () => setFilter(button.dataset.filter);
});

async function load() {
    const request = ++generation;
    try {
        const result = await api('metas');
        if (request !== generation) return;
        goals = result;
        render();
        $('#load-error').textContent = '';
    } catch (err) {
        if (request === generation) error($('#load-error'), err);
    }
}

$('#goals').addEventListener('click', async event => {
    const button = event.target.closest('[data-edit], [data-delete]');
    if (!button || saving) return;
    const goal = goals.find(item => item.id === Number(button.dataset.edit || button.dataset.delete));
    if (!goal) return;
    if (button.dataset.edit) return open(goal);
    if (!confirm('Excluir esta meta e seu histórico de conquistas? Os registros do Diário serão mantidos.')) return;
    saving = true;
    try {
        await busy([button], () => api('metas/' + goal.id, 'DELETE'));
        await load();
        react('Meta excluída.');
    } catch (err) {
        toast(err.message);
    } finally { saving = false; }
});

/* ========================================
   4. FORMULÁRIO DE CRIAÇÃO E EDIÇÃO
======================================== */
function updateFields() {
    const well = fields.tipo.value === 'bemestar';
    const ab = fields.tipo.value === 'abstinencia';
    $('#sub-field').hidden = well;
    fields.substancia_id.required = !well;
    fields.substancia_id.disabled = Boolean(editing) || well;
    $('#activity-field').hidden = !well;
    fields.atividade.disabled = Boolean(editing) || !well;
    $('#limit-field').hidden = ab;
    fields.limite.required = !ab;
    fields.limite.disabled = Boolean(editing) || ab;
    fields.limite.min = well ? '1' : '0';
    fields.limite.max = fields.dias.value || '3650';
    if (!editing && well && Number(fields.limite.value) < 1) fields.limite.value = '1';
    $('#limit-label').textContent = well ? 'Quantidade de dias com a atividade' : 'Limite de dias com consumo';
    $('#goal-help').textContent = ab
        ? 'A data inicial é o dia zero. O tempo é calculado a partir da data escolhida ou do último uso registrado.'
        : well ? 'Cada dia com a atividade conta uma vez.'
        : 'Registre cada dia do período, mesmo quando não houver consumo.';
}

function open(goal = null) {
    if (saving || dialog.open) return;
    editing = goal;
    form.reset();
    $('#goal-error').textContent = '';
    $('#dialog-title').textContent = goal ? 'Editar título da meta' : 'Nova meta';
    fields.inicio.min = '1900-01-01';
    fields.inicio.max = today();
    fields.inicio.value = goal?.inicio || today();
    if (goal) {
        for (const name of ['titulo','tipo','substancia_id','atividade','dias','limite']) {
            if (goal[name] != null) fields[name].value = goal[name];
        }
    }
    for (const name of ['tipo','inicio','dias']) fields[name].disabled = Boolean(goal);
    updateFields();
    dialog.showModal();
    fields.titulo.focus();
}

$('#new').disabled = true;
$('#new').onclick = () => open();
$('#close').onclick = $('#cancel').onclick = () => { if (!saving) dialog.close(); };
dialog.addEventListener('cancel', event => { if (saving) event.preventDefault(); });
fields.tipo.onchange = updateFields;
fields.dias.oninput = updateFields;

form.onsubmit = async event => {
    event.preventDefault();
    if (saving) return;
    saving = true;
    $('#goal-error').textContent = '';
    const data = {
        titulo: fields.titulo.value,
        tipo: editing?.tipo || fields.tipo.value,
        substancia_id: editing ? editing.substancia_id : Number(fields.substancia_id.value) || null,
        inicio: editing?.inicio || fields.inicio.value,
        dias: editing?.dias || Number(fields.dias.value),
        limite: editing ? editing.limite : Number(fields.limite.value),
        atividade: editing ? editing.atividade : fields.atividade.value
    };
    try {
        await busy([submit, $('#close'), $('#cancel')], () =>
            api(editing ? 'metas/' + editing.id : 'metas', editing ? 'PUT' : 'POST', data));
        dialog.close();
        setFilter('all');
        await load();
        react(editing ? 'Título atualizado.' : 'Uma nova etapa começa agora.');
    } catch (err) {
        error($('#goal-error'), err);
    } finally { saving = false; }
};

/* ========================================
   5. INICIALIZAÇÃO E ATUALIZAÇÃO CONTÍNUA
======================================== */
(async () => {
    try {
        const [, catalog] = await Promise.all([profile(), api('substancias')]);
        substances(fields.substancia_id, catalog);
        $('#new').disabled = false;
        await load();
    } catch (err) { error($('#load-error'), err); }
})();

function refresh() {
    if (!document.hidden && !dialog.open && !saving && !$('#goals').contains(document.activeElement)) load();
}
window.addEventListener('focus', refresh);
document.addEventListener('visibilitychange', refresh);
setInterval(refresh, 60000);
