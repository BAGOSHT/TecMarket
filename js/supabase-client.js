/**
 * Cliente Supabase para TecMarket SJR
 * Usa únicamente la URL pública y la clave publishable/anon (segura para frontend estático).
 */
window.TecMarket = window.TecMarket || {};

(function () {
    const SUPABASE_URL = 'https://mpgomskdblyeiluuzehd.supabase.co';
    const SUPABASE_ANON_KEY = 'sb_publishable_wuS2DtPNusRHJI4rSblaVA_2cs_p-XG';

    if (window.supabase && typeof window.supabase.createClient === 'function') {
        window.TecMarket.supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    } else {
        console.error('Supabase JS SDK no se cargó correctamente.');
        window.TecMarket.supabase = null;
    }
})();
