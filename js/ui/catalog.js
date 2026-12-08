/**
 * Módulo de catálogo y publicación de productos con Supabase
 */
window.TecMarket = window.TecMarket || {};

window.TecMarket.Catalog = (function () {
    let currentFilter = '';
    let currentSearch = '';
    let allProducts = [];

    let grid;
    let emptyState;
    let searchInput;
    let activeFiltersContainer;

    function getClient() {
        return window.TecMarket.supabase;
    }

    function normalizeDbProduct(row) {
        return {
            id: row.id,
            isDb: true,
            sellerId: row.seller_id,
            name: row.title,
            description: row.description,
            price: Number(row.price),
            cat: row.category,
            rating: 5.0,
            img: row.image_url,
            seller: row.seller_name,
            verified: row.seller_verified,
            status: row.status || 'available',
        };
    }

    function normalizeDemoProduct(item) {
        return {
            ...item,
            isDb: false,
            description: item.description || 'Disponible para entrega dentro del campus ITSJR.',
            status: 'available',
        };
    }

    async function fetchProducts() {
        const supabase = getClient();
        const demo = (window.TecMarket.DEMO_PRODUCTS || []).map(normalizeDemoProduct);

        if (!supabase) {
            allProducts = demo;
            render();
            return;
        }

        const { data, error } = await supabase
            .from('products')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error al cargar productos:', error.message);
            allProducts = demo;
        } else {
            const dbProducts = (data || []).map(normalizeDbProduct);
            allProducts = [...dbProducts, ...demo];
        }

        render();
    }

    function setupPublishForm() {
        const publishForm = document.getElementById('publishForm');
        const fileInput = document.getElementById('productImageInput');
        const previewImg = document.getElementById('publishImagePreview');
        const placeholder = document.getElementById('publishImagePlaceholder');
        const errorEl = document.getElementById('publishError');

        if (!publishForm) return;

        if (fileInput && previewImg && placeholder) {
            fileInput.addEventListener('change', () => {
                const file = fileInput.files?.[0];
                if (file) {
                    previewImg.src = URL.createObjectURL(file);
                    previewImg.classList.remove('hidden');
                    placeholder.classList.add('hidden');
                } else {
                    previewImg.classList.add('hidden');
                    placeholder.classList.remove('hidden');
                }
            });
        }

        publishForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (errorEl) {
                errorEl.textContent = '';
                errorEl.classList.add('hidden');
            }

            const supabase = getClient();
            const user = window.TecMarket.Auth?.getUser();
            if (!supabase || !user) {
                window.TecMarket.Modals.open('loginModal');
                return;
            }

            const title = publishForm.title.value.trim();
            const price = parseFloat(publishForm.price.value);
            const category = publishForm.category.value;
            const description = publishForm.description.value.trim();
            const file = fileInput?.files?.[0];
            const submitBtn = publishForm.querySelector('button[type="submit"]');

            if (!file) {
                if (errorEl) {
                    errorEl.textContent = 'Por favor selecciona una imagen para tu producto.';
                    errorEl.classList.remove('hidden');
                }
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = 'Publicando...';

            try {
                const ext = file.name.split('.').pop() || 'png';
                const filePath = `${user.id}/${Date.now()}.${ext}`;

                const { error: uploadError } = await supabase.storage
                    .from('product-images')
                    .upload(filePath, file, { upsert: false });

                if (uploadError) throw uploadError;

                const { data: urlData } = supabase.storage
                    .from('product-images')
                    .getPublicUrl(filePath);

                const sellerName = window.TecMarket.Auth.getDisplayName(user);

                const { error: insertError } = await supabase.from('products').insert({
                    seller_id: user.id,
                    seller_name: sellerName,
                    seller_verified: true,
                    title,
                    description,
                    price,
                    category,
                    image_url: urlData.publicUrl,
                    status: 'available',
                });

                if (insertError) throw insertError;

                publishForm.reset();
                if (previewImg && placeholder) {
                    previewImg.classList.add('hidden');
                    placeholder.classList.remove('hidden');
                }

                await fetchProducts();
                window.TecMarket.Modals.showSuccess(
                    '¡Producto publicado!',
                    `"${title}" ya está disponible en el catálogo de TecMarket.`
                );
            } catch (err) {
                if (errorEl) {
                    errorEl.textContent = err.message || 'No se pudo publicar el producto.';
                    errorEl.classList.remove('hidden');
                }
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Publicar Producto';
            }
        });
    }

    function init() {
        grid = document.getElementById('products-grid');
        emptyState = document.getElementById('empty-state');
        searchInput = document.getElementById('searchInput');
        activeFiltersContainer = document.getElementById('active-filters');

        if (!grid || !emptyState || !searchInput || !activeFiltersContainer) return;

        searchInput.addEventListener('input', (e) => {
            currentSearch = e.target.value;
            render();
        });

        grid.addEventListener('click', (e) => {
            const addBtn = e.target.closest('[data-add-to-cart]');
            if (addBtn) {
                const id = addBtn.dataset.addToCart;
                const product = allProducts.find((p) => String(p.id) === String(id));
                if (product && window.TecMarket.Cart) {
                    window.TecMarket.Cart.addItem(product);
                }
            }
        });

        activeFiltersContainer.addEventListener('click', (e) => {
            if (e.target.closest('[data-clear-category]')) {
                filterCategory('', false);
            } else if (e.target.closest('[data-clear-search]')) {
                currentSearch = '';
                searchInput.value = '';
                render();
            }
        });

        setupPublishForm();
        fetchProducts();
    }

    function getStatusBadge(status) {
        if (status === 'sold') {
            return '<span class="absolute top-3 left-3 bg-slate-800/90 text-white text-xs font-bold px-2.5 py-1 rounded-full">Vendido</span>';
        }
        if (status === 'reserved') {
            return '<span class="absolute top-3 left-3 bg-amber-500/95 text-white text-xs font-bold px-2.5 py-1 rounded-full">Reservado</span>';
        }
        return '<span class="absolute top-3 left-3 bg-accentGreen/90 text-white text-xs font-bold px-2.5 py-1 rounded-full">Disponible</span>';
    }

    function buildProductCard(product) {
        const names = window.TecMarket.CATEGORY_NAMES || {};
        const categoryLabel = names[product.cat] || product.cat;
        const verifiedHtml = product.verified
            ? '<div class="flex items-center gap-1 text-xs text-accentGreen font-medium"><i class="ph-fill ph-check-circle"></i> Vendedor verificado</div>'
            : '<div class="flex items-center gap-1 text-xs text-slate-400"><i class="ph ph-user"></i> Estudiante ITSJR</div>';

        const isAvailable = product.status === 'available';
        const actionBtn = isAvailable
            ? `<button type="button" data-add-to-cart="${product.id}" aria-label="Añadir al carrito" class="w-9 h-9 rounded-full bg-blue-50 text-electricBlue flex items-center justify-center hover:bg-electricBlue hover:text-white transition-colors"><i class="ph ph-shopping-cart-simple font-bold"></i></button>`
            : `<span class="text-xs font-semibold text-slate-400">${product.status === 'sold' ? 'Vendido' : 'Reservado'}</span>`;

        return `
            <article class="product-card bg-white rounded-2xl border border-gray-100 overflow-hidden group hover:shadow-xl transition-all duration-300 flex flex-col" data-product-id="${product.id}" data-product-status="${product.status}">
                <div class="relative h-48 overflow-hidden bg-gray-100">
                    <img src="${product.img}" alt="${product.name}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
                    ${getStatusBadge(product.status)}
                    <button type="button" aria-label="Guardar en favoritos" class="absolute top-3 right-3 w-8 h-8 bg-white/80 backdrop-blur rounded-full flex items-center justify-center text-slate-400 hover:text-red-500 transition-colors">
                        <i class="ph-fill ph-heart"></i>
                    </button>
                </div>
                <div class="p-4 flex-1 flex flex-col">
                    <div class="mb-1">
                        <span class="inline-block text-[11px] font-semibold uppercase tracking-wide text-electricBlue bg-blue-50 px-2 py-0.5 rounded-md">${categoryLabel}</span>
                    </div>
                    <div class="flex justify-between items-start mb-1.5 gap-2">
                        <h3 class="font-bold text-darkBlue leading-tight">${product.name}</h3>
                        <span class="font-bold text-electricBlue whitespace-nowrap">$${product.price}</span>
                    </div>
                    <p class="text-xs text-slate-500 line-clamp-2 mb-3">${product.description}</p>
                    <div class="flex items-center gap-1 text-sm text-slate-500 mb-3 min-w-0">
                        <i class="ph-fill ph-star text-yellow-400 flex-shrink-0"></i>
                        <span class="font-medium text-darkBlue">${product.rating}</span>
                        <span class="mx-1">•</span>
                        <span class="truncate">${product.seller}</span>
                    </div>
                    <div class="mt-auto pt-3 border-t border-gray-50 flex items-center justify-between">
                        ${verifiedHtml}
                        ${actionBtn}
                    </div>
                </div>
            </article>
        `;
    }

    function renderActiveFilters() {
        const names = window.TecMarket.CATEGORY_NAMES || {};
        activeFiltersContainer.innerHTML = '';

        if (currentFilter === '' && currentSearch === '') {
            activeFiltersContainer.classList.add('hidden');
            return;
        }

        activeFiltersContainer.classList.remove('hidden');

        if (currentFilter) {
            const label = names[currentFilter] || currentFilter;
            activeFiltersContainer.innerHTML += `
                <div class="bg-blue-50 text-electricBlue border border-blue-100 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2 whitespace-nowrap">
                    Categoría: ${label}
                    <button type="button" data-clear-category class="hover:text-darkBlue" aria-label="Quitar filtro de categoría"><i class="ph ph-x"></i></button>
                </div>
            `;
        }

        if (currentSearch) {
            activeFiltersContainer.innerHTML += `
                <div class="bg-blue-50 text-electricBlue border border-blue-100 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2 whitespace-nowrap">
                    Búsqueda: "${currentSearch}"
                    <button type="button" data-clear-search class="hover:text-darkBlue" aria-label="Limpiar búsqueda"><i class="ph ph-x"></i></button>
                </div>
            `;
        }
    }

    function render() {
        const query = currentSearch.toLowerCase();

        const filtered = allProducts.filter((p) => {
            const matchCat = currentFilter === '' || p.cat === currentFilter;
            const matchSearch =
                p.name.toLowerCase().includes(query) ||
                (p.description && p.description.toLowerCase().includes(query));
            return matchCat && matchSearch;
        });

        if (filtered.length === 0) {
            grid.innerHTML = '';
            grid.classList.add('hidden');
            emptyState.classList.remove('hidden');
        } else {
            grid.classList.remove('hidden');
            emptyState.classList.add('hidden');
            grid.innerHTML = filtered.map(buildProductCard).join('');
        }

        renderActiveFilters();
    }

    function filterCategory(cat, shouldScroll = true) {
        currentFilter = cat;
        render();

        if (shouldScroll) {
            const exploreSection = document.getElementById('explorar');
            if (exploreSection) {
                exploreSection.scrollIntoView({ behavior: 'smooth' });
            }
        }
    }

    function clearFilters() {
        currentFilter = '';
        currentSearch = '';
        if (searchInput) searchInput.value = '';
        render();
    }

    return {
        init,
        fetchProducts,
        filterCategory,
        clearFilters,
    };
})();
