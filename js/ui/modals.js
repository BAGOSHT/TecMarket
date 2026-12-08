/**
 * Módulo de control de modales (Login, Registro, Publicar, Carrito, Pedidos y Avisos)
 */
window.TecMarket = window.TecMarket || {};

window.TecMarket.Modals = (function () {
    let modalBackdrop;
    let modals;

    function init() {
        modalBackdrop = document.getElementById('modalBackdrop');
        modals = document.querySelectorAll('.modal-content');

        if (!modalBackdrop) return;

        modalBackdrop.addEventListener('click', (e) => {
            if (e.target === modalBackdrop) {
                closeAll();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !modalBackdrop.classList.contains('hidden')) {
                closeAll();
            }
        });
    }

    function hideAllModals() {
        modals.forEach((m) => {
            m.classList.add('hidden');
            m.classList.replace('scale-100', 'scale-95');
        });
    }

    function open(modalId) {
        const targetModal = document.getElementById(modalId);
        if (!targetModal || !modalBackdrop) return;

        if (modalId === 'publishModal' && !window.TecMarket.Auth?.getUser()) {
            open('loginModal');
            return;
        }

        if (modalId === 'ordersModal') {
            if (!window.TecMarket.Auth?.getUser()) {
                open('loginModal');
                return;
            }
            window.TecMarket.Orders?.loadAndRender();
        }

        if (modalId === 'cartModal') {
            window.TecMarket.Cart?.renderModal();
        }

        hideAllModals();

        modalBackdrop.classList.remove('hidden');
        modalBackdrop.classList.add('flex');
        document.body.classList.add('modal-active');

        setTimeout(() => {
            modalBackdrop.classList.remove('opacity-0');
            targetModal.classList.remove('hidden');
            setTimeout(() => {
                targetModal.classList.replace('scale-95', 'scale-100');
            }, 10);
        }, 10);
    }

    function closeAll() {
        if (!modalBackdrop) return;

        modalBackdrop.classList.add('opacity-0');
        modals.forEach((m) => m.classList.replace('scale-100', 'scale-95'));

        setTimeout(() => {
            modalBackdrop.classList.add('hidden');
            modalBackdrop.classList.remove('flex');
            modals.forEach((m) => m.classList.add('hidden'));
            document.body.classList.remove('modal-active');
        }, 300);
    }

    function switchTo(newModalId) {
        const target = document.getElementById(newModalId);
        if (!target) return;

        hideAllModals();
        target.classList.remove('hidden');
        setTimeout(() => {
            target.classList.replace('scale-95', 'scale-100');
        }, 10);
    }

    function showSuccess(title, message) {
        const titleEl = document.getElementById('successMessageTitle');
        const textEl = document.getElementById('successMessageText');
        if (titleEl) titleEl.innerText = title;
        if (textEl) textEl.innerText = message;

        if (!modalBackdrop.classList.contains('hidden')) {
            switchTo('successModal');
        } else {
            open('successModal');
        }
    }

    return {
        init,
        open,
        closeAll,
        switchTo,
        showSuccess,
    };
})();
