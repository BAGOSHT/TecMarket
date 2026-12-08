/**
 * Módulo de Pedidos y Ventas (Comprador <-> Vendedor) con Supabase
 */
window.TecMarket = window.TecMarket || {};

window.TecMarket.Orders = (function () {
    function getClient() {
        return window.TecMarket.supabase;
    }

    function getStatusInfo(status) {
        switch (status) {
            case 'completed':
                return { label: 'Completada', cls: 'bg-green-100 text-accentGreen' };
            case 'confirmed':
                return { label: 'Confirmada', cls: 'bg-blue-100 text-electricBlue' };
            case 'cancelled':
                return { label: 'Cancelada', cls: 'bg-red-100 text-red-600' };
            default:
                return { label: 'Pendiente de confirmación', cls: 'bg-amber-100 text-amber-700' };
        }
    }

    async function refreshBadge() {
        const supabase = getClient();
        const user = window.TecMarket.Auth?.getUser();
        const badges = document.querySelectorAll('[data-orders-count]');

        if (!supabase || !user) {
            badges.forEach((b) => b.classList.add('hidden'));
            return;
        }

        const { count } = await supabase
            .from('orders')
            .select('*', { count: 'exact', head: true })
            .eq('seller_id', user.id)
            .eq('status', 'pending');

        const pendingCount = count || 0;
        badges.forEach((b) => {
            b.textContent = pendingCount;
            b.classList.toggle('hidden', pendingCount === 0);
        });
    }

    async function loadAndRender() {
        const supabase = getClient();
        const user = window.TecMarket.Auth?.getUser();
        const purchasesEl = document.getElementById('buyerOrdersList');
        const salesEl = document.getElementById('sellerOrdersList');

        if (!supabase || !user || !purchasesEl || !salesEl) return;

        purchasesEl.innerHTML = '<p class="text-sm text-slate-400">Cargando compras...</p>';
        salesEl.innerHTML = '<p class="text-sm text-slate-400">Cargando ventas...</p>';

        const { data, error } = await supabase
            .from('orders')
            .select('*')
            .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
            .order('created_at', { ascending: false });

        if (error) {
            purchasesEl.innerHTML = `<p class="text-sm text-red-500">${error.message}</p>`;
            salesEl.innerHTML = '';
            return;
        }

        const orders = data || [];
        const purchases = orders.filter((o) => o.buyer_id === user.id);
        const sales = orders.filter((o) => o.seller_id === user.id);

        purchasesEl.innerHTML = purchases.length
            ? purchases
                  .map((o) => {
                      const st = getStatusInfo(o.status);
                      return `
                    <div class="p-3 rounded-xl border border-gray-100 bg-lightGray/40 flex items-center justify-between gap-3" data-order-id="${o.id}">
                        <div>
                            <h5 class="font-bold text-darkBlue text-sm">${o.product_title}</h5>
                            <p class="text-xs text-slate-500">Vendedor: ${o.seller_name} • $${o.price}</p>
                        </div>
                        <span class="text-xs font-semibold px-2.5 py-1 rounded-full ${st.cls}">${st.label}</span>
                    </div>
                `;
                  })
                  .join('')
            : '<p class="text-sm text-slate-400">Aún no has realizado compras.</p>';

        salesEl.innerHTML = sales.length
            ? sales
                  .map((o) => {
                      const st = getStatusInfo(o.status);
                      const confirmBtn =
                          o.status === 'pending'
                              ? `<button type="button" data-confirm-sale="${o.id}" data-product-id="${o.product_id}" class="px-3 py-1.5 rounded-lg bg-accentGreen hover:bg-green-700 text-white text-xs font-bold transition-colors">Confirmar Venta</button>`
                              : '';
                      return `
                    <div class="p-3 rounded-xl border border-gray-100 bg-lightGray/40 flex items-center justify-between gap-3" data-order-id="${o.id}">
                        <div>
                            <h5 class="font-bold text-darkBlue text-sm">${o.product_title}</h5>
                            <p class="text-xs text-slate-500">Comprador: ${o.buyer_name} • $${o.price}</p>
                        </div>
                        <div class="flex items-center gap-2">
                            <span class="text-xs font-semibold px-2.5 py-1 rounded-full ${st.cls}">${st.label}</span>
                            ${confirmBtn}
                        </div>
                    </div>
                `;
                  })
                  .join('')
            : '<p class="text-sm text-slate-400">Aún no tienes solicitudes de venta.</p>';
    }

    async function confirmSale(orderId, productId) {
        const supabase = getClient();
        if (!supabase) return;

        const { error: orderErr } = await supabase
            .from('orders')
            .update({ status: 'completed' })
            .eq('id', orderId);

        if (orderErr) {
            console.error(orderErr);
            return;
        }

        const { error: prodErr } = await supabase
            .from('products')
            .update({ status: 'sold' })
            .eq('id', productId);

        if (prodErr) {
            console.error(prodErr);
            return;
        }

        await window.TecMarket.Catalog.fetchProducts();
        await refreshBadge();
        await loadAndRender();
    }

    function init() {
        const salesEl = document.getElementById('sellerOrdersList');
        if (salesEl) {
            salesEl.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-confirm-sale]');
                if (btn) {
                    btn.disabled = true;
                    btn.textContent = 'Confirmando...';
                    confirmSale(btn.dataset.confirmSale, btn.dataset.productId);
                }
            });
        }
        refreshBadge();
    }

    return {
        init,
        loadAndRender,
        refreshBadge,
    };
})();
