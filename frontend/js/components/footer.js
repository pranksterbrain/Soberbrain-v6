/* ========================================
   RODAPÉ COMPARTILHADO
======================================== */
export const logo = '<img src="/assets/icons/brand.png" alt="" width="48" height="48">';

export function renderFooter() {
    const el = document.querySelector('#footer');
    if (!el) return;
    el.innerHTML = `
        <div class="footer-content">
            <div class="footer-brand">
                <a class="brand" href="/">${logo}<span>SoberBrain</span></a>
                <p>Uma mente tranquila para<br>uma alma saudável.</p>
            </div>
            <div class="footer-links">
                <strong>Ajuda</strong>
                <a href="/pages/privacidade.html#privacidade">Política de privacidade</a>
                <a href="/pages/privacidade.html#termos">Termos de serviço</a>
                <a href="/pages/privacidade.html#faq">FAQ</a>
            </div>
            <div class="footer-credits">
                <strong>The Creks</strong>
                <p>Liberdade, consciência<br>e evolução.</p>
            </div>
        </div>
        <p class="copyright">© 2026 The Creks. Todos os direitos reservados.</p>`;
}
