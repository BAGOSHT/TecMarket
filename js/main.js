/**
 * Punto de entrada principal de TecMarket SJR
 * Inicializa navegación, menú móvil, autenticación, catálogo, carrito, pedidos y modales.
 */
document.addEventListener('DOMContentLoaded', async () => {
    const { Auth, Modals, Catalog, Cart, Orders } = window.TecMarket;

    // 1. Efecto de sombra en Navbar al hacer scroll
    const navbar = document.getElementById('navbar');
    if (navbar) {
        window.addEventListener('scroll', () => {
            navbar.classList.toggle('shadow-md', window.scrollY > 20);
        });
    }

    // 2. Logo: volver al inicio
    const brandLogo = document.getElementById('brand-logo');
    if (brandLogo) {
        brandLogo.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    // 3. Menú móvil
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileLinks = document.querySelectorAll('.mobile-link');

    if (mobileBtn && mobileMenu) {
        mobileBtn.addEventListener('click', () => {
            mobileMenu.classList.toggle('hidden');
        });

        mobileLinks.forEach((link) => {
            link.addEventListener('click', () => {
                mobileMenu.classList.add('hidden');
            });
        });
    }

    // 4. Inicializar módulos
    Modals.init();
    await Auth.init();
    Catalog.init();
    Cart.init();
    Orders.init();

    // 5. Delegación de eventos globales declarados con atributos data-*
    document.addEventListener('click', (e) => {
        const openModalBtn = e.target.closest('[data-open-modal]');
        if (openModalBtn) {
            if (mobileMenu && !mobileMenu.classList.contains('hidden')) {
                mobileMenu.classList.add('hidden');
            }
            Modals.open(openModalBtn.dataset.openModal);
            return;
        }

        const switchModalBtn = e.target.closest('[data-switch-modal]');
        if (switchModalBtn) {
            Modals.switchTo(switchModalBtn.dataset.switchModal);
            return;
        }

        if (e.target.closest('[data-close-modals]')) {
            Modals.closeAll();
            return;
        }

        if (e.target.closest('[data-logout]')) {
            if (mobileMenu && !mobileMenu.classList.contains('hidden')) {
                mobileMenu.classList.add('hidden');
            }
            Auth.logout();
            return;
        }

        const categoryBtn = e.target.closest('[data-category]');
        if (categoryBtn) {
            Catalog.filterCategory(categoryBtn.dataset.category);
            return;
        }

        if (e.target.closest('[data-clear-filters]')) {
            Catalog.clearFilters();
        }
    });
});
