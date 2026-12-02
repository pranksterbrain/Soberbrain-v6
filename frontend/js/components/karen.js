import { toast } from '../core/api.js';

/* Reação visual não bloqueia a ação e respeita prefers-reduced-motion no CSS. */
let timer;
export function react(message) {
    const image = document.querySelector('.karen');
    if (image) {
        clearTimeout(timer);
        image.classList.remove('react');
        void image.offsetWidth;
        image.classList.add('react');
        timer = setTimeout(() => image.classList.remove('react'), 700);
    }
    if (message) toast(message);
}
