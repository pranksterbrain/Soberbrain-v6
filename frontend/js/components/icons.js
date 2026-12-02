/* Ícones vetoriais já existentes no Soberbrain. */
const paths = {
    home:'M3 10 12 3l9 7v10h-6v-6H9v6H3z',
    diario:'M5 3h13a2 2 0 0 1 2 2v16H6a2 2 0 0 1-2-2V5a2 2 0 0 1 1-2zm3 5h8m-8 4h8',
    calendario:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-11 5h2m3 0h2',
    metas:'M4 21V3m0 2 15 2-4 4 4 4-15-2',
    perfil:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9v-2a8 8 0 0 1 16 0v2',
    plus:'M12 5v14M5 12h14',
    check:'m5 12 4 4L19 6',
    edit:'m4 16 12-12 4 4L8 20H4z',
    trash:'M4 7h16M9 7V4h6v3m-9 0 1 14h10l1-14',
    award:'M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm-4 11-2 7 6-3 6 3-2-7',
    leaf:'M20 4C8 3 3 8 5 16c7 5 14 0 15-12zM4 21l10-10',
    shield:'M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6zM9 12l2 2 4-4',
    arrow:'M5 12h14m-6-6 6 6-6 6',
    close:'m6 6 12 12M18 6 6 18'
};

export const icon=n=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n]||paths.leaf}"/></svg>`;
