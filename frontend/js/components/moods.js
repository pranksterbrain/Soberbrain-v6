/* ========================================
   HUMORES: ESTADO, RENDERIZAÇÃO E ACESSIBILIDADE
======================================== */
export const moodNames = ['Muito bem', 'Bem', 'Neutro', 'Mal', 'Muito mal'];

export function moodButtons(element, selected, change) {
    element.innerHTML = [...moodNames.keys()].reverse().map(i => {
        const name = moodNames[i];
        return `<button type="button" class="mood" aria-pressed="${selected === i + 1}" data-mood="${i + 1}">
            <img src="/assets/icons/mood-${i + 1}.png" alt="" width="96" height="96">
            <small>${name}</small>
        </button>`;
    }).join('');
    element.querySelectorAll('button').forEach(button => {
        button.onclick = () => change(Number(button.dataset.mood));
    });
}
