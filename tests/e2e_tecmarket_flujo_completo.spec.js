// @ts-check
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const EVIDENCE_DIR = path.join(__dirname, 'evidencias');

/**
 * Genera un archivo PNG válido de 2x2 píxeles para pruebas de carga de imagen.
 */
function ensureTestPng(filePath) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    // PNG válido de 1x1 pixel azul
    const pngBase64 =
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    fs.writeFileSync(filePath, Buffer.from(pngBase64, 'base64'));
}

function attachTelemetry(page, label, logs) {
    page.on('console', (msg) => {
        if (msg.type() === 'error') {
            logs.consoleErrors.push(`[${label}] ${msg.text()}`);
        }
    });
    page.on('pageerror', (err) => {
        logs.pageErrors.push(`[${label}] ${err.message}`);
    });
    page.on('response', (res) => {
        if (res.status() >= 400) {
            logs.httpErrors.push(`[${label}] ${res.status()} ${res.url()}`);
        }
    });
}

test('Flujo E2E completo: Registro, Publicación y Compra-Venta entre Vendedor y Comprador', async ({
    browser,
}) => {
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
    const testImagePath = path.join(EVIDENCE_DIR, 'producto-prueba.png');
    ensureTestPng(testImagePath);

    const uniqueId = Date.now();
    const seller = {
        firstName: 'Carlos',
        lastName: `Vendedor${uniqueId}`,
        email: `l2559${String(uniqueId).slice(-4)}v@sjuanrio.tecnm.mx`,
        password: `TecSJR#${uniqueId}`,
    };
    const buyer = {
        firstName: 'Ana',
        lastName: `Compradora${uniqueId}`,
        email: `l2559${String(uniqueId).slice(-4)}c@sjuanrio.tecnm.mx`,
        password: `TecSJR#${uniqueId}`,
    };
    const product = {
        title: `Calculadora Graficadora E2E ${uniqueId}`,
        price: '420',
        category: 'estudio',
        categoryLabel: 'Material Estudio',
        description: 'Calculadora en excelente estado, entrega en edificio de Sistemas.',
    };

    const telemetry = {
        consoleErrors: [],
        pageErrors: [],
        httpErrors: [],
    };

    // Contexto 1: Vendedor
    const sellerContext = await browser.newContext();
    const sellerPage = await sellerContext.newPage();
    attachTelemetry(sellerPage, 'Vendedor', telemetry);

    // Contexto 2 (aislado): Comprador
    const buyerContext = await browser.newContext();
    const buyerPage = await buyerContext.newPage();
    attachTelemetry(buyerPage, 'Comprador', telemetry);

    try {
        // =========================================================================
        // FASE 1: Registro y Validación del Perfil 1 (Vendedor)
        // =========================================================================
        await sellerPage.goto('/');
        await sellerPage.locator('#nav-guest-actions [data-open-modal="registerModal"]').click();
        await expect(sellerPage.locator('#registerModal')).toBeVisible();

        await sellerPage.locator('#registerForm input[name="firstName"]').fill(seller.firstName);
        await sellerPage.locator('#registerForm input[name="lastName"]').fill(seller.lastName);
        await sellerPage.locator('#registerForm input[name="email"]').fill(seller.email);
        await sellerPage.locator('#registerForm input[name="password"]').fill(seller.password);
        await sellerPage.locator('#registerForm button[type="submit"]').click();

        await expect(sellerPage.locator('#successModal')).toBeVisible();
        await expect(sellerPage.locator('#successMessageTitle')).toHaveText('¡Cuenta creada!');
        await expect(sellerPage.locator('#nav-user-actions')).toBeVisible();
        await expect(sellerPage.locator('#nav-user-actions [data-user-name]')).toContainText(
            seller.firstName
        );
        await sellerPage.screenshot({
            path: path.join(EVIDENCE_DIR, '01_vendedor_registrado.png'),
            fullPage: false,
        });
        await sellerPage.locator('#successModal [data-close-modals]').click();

        // =========================================================================
        // FASE 2: Publicación de Artículo (Vendedor)
        // =========================================================================
        await sellerPage.locator('#nav-user-actions [data-open-modal="publishModal"]').click();
        await expect(sellerPage.locator('#publishModal')).toBeVisible();

        await sellerPage.locator('#productImageInput').setInputFiles(testImagePath);
        await sellerPage.locator('#publishForm input[name="title"]').fill(product.title);
        await sellerPage.locator('#publishForm input[name="price"]').fill(product.price);
        await sellerPage.locator('#publishForm select[name="category"]').selectOption(product.category);
        await sellerPage.locator('#publishForm textarea[name="description"]').fill(product.description);
        await sellerPage.locator('#publishForm button[type="submit"]').click();

        await expect(sellerPage.locator('#successModal')).toBeVisible();
        await expect(sellerPage.locator('#successMessageTitle')).toHaveText('¡Producto publicado!');
        await sellerPage.locator('#successModal [data-close-modals]').click();

        const sellerCard = sellerPage
            .locator('#products-grid .product-card')
            .filter({ hasText: product.title });
        await expect(sellerCard).toBeVisible();
        await expect(sellerCard).toContainText(`$${product.price}`);
        await expect(sellerCard).toContainText(product.description);
        await expect(sellerCard).toContainText(product.categoryLabel);
        await expect
            .poll(
                () =>
                    sellerCard
                        .locator('img')
                        .evaluate((img) => img.complete && img.naturalWidth > 0),
                { timeout: 10000 }
            )
            .toBe(true);

        await sellerCard.scrollIntoViewIfNeeded();
        await sellerPage.screenshot({
            path: path.join(EVIDENCE_DIR, '02_vendedor_publicacion_catalogo.png'),
            fullPage: false,
        });

        // =========================================================================
        // FASE 3: Registro y Validación del Perfil 2 (Comprador en contexto aislado)
        // =========================================================================
        await buyerPage.goto('/');
        await buyerPage.locator('#nav-guest-actions [data-open-modal="registerModal"]').click();
        await expect(buyerPage.locator('#registerModal')).toBeVisible();

        await buyerPage.locator('#registerForm input[name="firstName"]').fill(buyer.firstName);
        await buyerPage.locator('#registerForm input[name="lastName"]').fill(buyer.lastName);
        await buyerPage.locator('#registerForm input[name="email"]').fill(buyer.email);
        await buyerPage.locator('#registerForm input[name="password"]').fill(buyer.password);
        await buyerPage.locator('#registerForm button[type="submit"]').click();

        await expect(buyerPage.locator('#successModal')).toBeVisible();
        await expect(buyerPage.locator('#successMessageTitle')).toHaveText('¡Cuenta creada!');
        await expect(buyerPage.locator('#nav-user-actions')).toBeVisible();
        await buyerPage.screenshot({
            path: path.join(EVIDENCE_DIR, '03_comprador_registrado.png'),
            fullPage: false,
        });
        await buyerPage.locator('#successModal [data-close-modals]').click();

        // =========================================================================
        // FASE 4: Flujo Completo de Compra y Venta (Comprador <-> Vendedor)
        // =========================================================================
        // 4.1 Comprador busca el producto publicado por el Vendedor
        await buyerPage.locator('#searchInput').fill(product.title);
        const buyerCard = buyerPage
            .locator('#products-grid .product-card')
            .filter({ hasText: product.title });
        await expect(buyerCard).toBeVisible();

        // 4.2 Comprador agrega al carrito y confirma la compra
        await buyerCard.locator('[data-add-to-cart]').click();
        await expect(buyerPage.locator('#cartModal')).toBeVisible();
        await expect(buyerPage.locator('#cartItemsList')).toContainText(product.title);
        await expect(buyerPage.locator('#cartTotalAmount')).toHaveText(`$${product.price}.00`);
        await buyerPage.screenshot({
            path: path.join(EVIDENCE_DIR, '04_comprador_carrito_checkout.png'),
            fullPage: false,
        });

        await buyerPage.locator('#confirmCheckoutBtn').click();
        await expect(buyerPage.locator('#successModal')).toBeVisible();
        await expect(buyerPage.locator('#successMessageTitle')).toHaveText('¡Pedido confirmado!');
        await buyerPage.locator('#successModal [data-close-modals]').click();
        await expect(buyerCard).toContainText('Reservado');

        // 4.3 Vendedor abre Mis Pedidos y confirma la venta
        await sellerPage.locator('#nav-user-actions [data-open-modal="ordersModal"]').click();
        await expect(sellerPage.locator('#ordersModal')).toBeVisible();
        const sellerSaleItem = sellerPage
            .locator('#sellerOrdersList > div')
            .filter({ hasText: product.title });
        await expect(sellerSaleItem).toBeVisible();
        await expect(sellerSaleItem).toContainText('Pendiente de confirmación');

        await sellerSaleItem.locator('[data-confirm-sale]').click();
        await expect(sellerSaleItem).toContainText('Completada');
        await sellerPage.screenshot({
            path: path.join(EVIDENCE_DIR, '05_vendedor_confirmacion_venta.png'),
            fullPage: false,
        });
        await sellerPage.locator('#ordersModal [data-close-modals]').click();

        // 4.4 Verificación final en vista del Comprador y catálogo público
        await buyerPage.reload();
        await buyerPage.locator('#searchInput').fill(product.title);
        const finalBuyerCard = buyerPage
            .locator('#products-grid .product-card')
            .filter({ hasText: product.title });
        await expect(finalBuyerCard).toContainText('Vendido');

        await buyerPage.locator('#nav-user-actions [data-open-modal="ordersModal"]').click();
        const buyerOrderItem = buyerPage
            .locator('#buyerOrdersList > div')
            .filter({ hasText: product.title });
        await expect(buyerOrderItem).toBeVisible();
        await expect(buyerOrderItem).toContainText('Completada');
        await buyerPage.screenshot({
            path: path.join(EVIDENCE_DIR, '06_estado_final_comprador.png'),
            fullPage: false,
        });

        // Validar que no hubo errores de consola, página ni HTTP 4xx/5xx
        expect(telemetry.consoleErrors, 'Errores de consola').toEqual([]);
        expect(telemetry.pageErrors, 'Errores no capturados en página').toEqual([]);
        expect(telemetry.httpErrors, 'Errores HTTP 4xx/5xx').toEqual([]);
    } finally {
        await sellerContext.close();
        await buyerContext.close();
    }
});
