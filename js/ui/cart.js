/**
 * Módulo de Carrito y Checkout con Supabase
 */
window.TecMarket = window.TecMarket || {};

window.TecMarket.Cart = (function () {
    let items = [];

    function updateBadge() {
        document.querySelectorAll('[data-cart-count]').forEach((el) => {
            el.textContent = items.length;
            el.classList.toggle('hidden', items.length === 0);
        });
    }

    function addItem(product) {
        const user = window.TecMarket.Auth?.getUser();
        if (!user) {
            window.TecMarket.Modals.open('loginModal');
            return;
        }

        if (product.isDb && product.sellerId === user.id) {
            window.TecMarket.Modals.showSuccess(
                'Producto propio',
                'No puedes comprar un artículo publicado por ti mismo.'
            );
            return;
        }

        if (!items.some((i) => String(i.id) === String(product.id))) {
            items.push(product);
        }

        updateBadge();
        window.TecMarket.Modals.open('cartModal');
    }

    function removeItem(productId) {
        items = items.filter((i) => String(i.id) !== String(productId));
        updateBadge();
        renderModal();
    }

    function renderModal() {
        const listEl = document.getElementById('cartItemsList');
        const totalEl = document.getElementById('cartTotalAmount');
        const checkoutBtn = document.getElementById('confirmCheckoutBtn');
        const errorEl = document.getElementById('cartError');

        if (!listEl || !totalEl || !checkoutBtn) return;
        if (errorEl) {
            errorEl.textContent = '';
            errorEl.classList.add('hidden');
        }

        if (items.length === 0) {
            listEl.innerHTML =
                '<p class="text-center text-slate-500 py-8 text-sm">Tu carrito está vacío. Explora el catálogo para agregar productos.</p>';
            totalEl.textContent = '$0.00';
            checkoutBtn.disabled = true;
            return;
        }

        checkoutBtn.disabled = false;
        const total = items.reduce((acc, item) => acc + Number(item.price), 0);
        totalEl.textContent = `$${total.toFixed(2)}`;

        listEl.innerHTML = items
            .map(
                (item) => `
            <div class="flex items-center gap-3 p-3 rounded-xl border border-gray-100 bg-lightGray/50">
                <img src="${item.img}" alt="${item.name}" class="w-14 h-14 rounded-lg object-cover bg-white">
                <div class="flex-1 min-w-0">
                    <h4 class="font-bold text-darkBlue text-sm truncate">${item.name}</h4>
                    <p class="text-xs text-slate-500">Vendedor: ${item.seller}</p>
                    <p class="text-sm font-bold text-electricBlue">$${item.price}</p>
                </div>
                <button type="button" data-remove-cart="${item.id}" class="text-slate-400 hover:text-red-500 p-1" aria-label="Quitar del carrito">
                    <i class="ph ph-trash text-lg"></i>
                </button>
            </div>
        `
            )
            .join('');
    }

    async function checkout() {
        const supabase = window.TecMarket.supabase;
        const user = window.TecMarket.Auth?.getUser();
        const checkoutBtn = document.getElementById('confirmCheckoutBtn');
        const errorEl = document.getElementById('cartError');

        if (!user) {
            window.TecMarket.Modals.open('loginModal');
            return;
        }

        if (items.length === 0 || !supabase) return;

        checkoutBtn.disabled = true;
        checkoutBtn.textContent = 'Procesando pedido...';

        try {
            const buyerName = window.TecMarket.Auth.getDisplayName(user);

            for (const item of items) {
                if (item.isDb) {
                    const { error: orderErr } = await supabase.from('orders').insert({
                        product_id: item.id,
                        product_title: item.name,
                        price: item.price,
                        buyer_id: user.id,
                        buyer_name: buyerName,
                        seller_id: item.sellerId,
                        seller_name: item.seller,
                        status: 'pending',
                    });
                    if (orderErr) throw orderErr;

                    const { error: prodErr } = await supabase
                        .from('products')
                        .update({ status: 'reserved' })
                        .eq('id', item.id);
                    if (prodErr) throw prodErr;
                }
            }

            items = [];
            updateBadge();
            await window.TecMarket.Catalog.fetchProducts();
            await window.TecMarket.Orders?.refreshBadge();

            window.TecMarket.Modals.showSuccess(
                '¡Pedido confirmado!',
                'Tu solicitud de compra fue enviada al vendedor. Puedes ver el estado en "Mis Pedidos".'
            );
        } catch (err) {
            if (errorEl) {
                errorEl.textContent = err.message || 'No se pudo procesar la compra.';
                errorEl.classList.remove('hidden');
            }
        } finally {
            checkoutBtn.disabled = false;
            checkoutBtn.textContent = 'Confirmar Compra';
        }
    }

    function init() {
        const listEl = document.getElementById('cartItemsList');
        const checkoutBtn = document.getElementById('confirmCheckoutBtn');

        if (listEl) {
            listEl.addEventListener('click', (e) => {
                const removeBtn = e.target.closest('[data-remove-cart]');
                if (removeBtn) {
                    removeItem(removeBtn.dataset.removeCart);
                }
            });
        }

        if (checkoutBtn) {
            checkoutBtn.addEventListener('click', checkout);
        }

        updateBadge();
    }

    return {
        init,
        addItem,
        renderModal,
    };
})();
