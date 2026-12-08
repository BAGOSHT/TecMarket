/**
 * Módulo de Autenticación con Supabase Auth
 */
window.TecMarket = window.TecMarket || {};

window.TecMarket.Auth = (function () {
    let currentUser = null;

    function getClient() {
        return window.TecMarket.supabase;
    }

    function getDisplayName(user) {
        if (!user) return '';
        return user.user_metadata?.full_name || user.email?.split('@')[0] || 'Estudiante';
    }

    function updateNavbarUI() {
        const guestNav = document.getElementById('nav-guest-actions');
        const userNav = document.getElementById('nav-user-actions');
        const mobileGuest = document.getElementById('mobile-guest-actions');
        const mobileUser = document.getElementById('mobile-user-actions');
        const userNameEls = document.querySelectorAll('[data-user-name]');

        const isLoggedIn = Boolean(currentUser);
        const displayName = getDisplayName(currentUser);

        if (guestNav) guestNav.classList.toggle('hidden', isLoggedIn);
        if (userNav) userNav.classList.toggle('hidden', !isLoggedIn);
        if (mobileGuest) mobileGuest.classList.toggle('hidden', isLoggedIn);
        if (mobileUser) mobileUser.classList.toggle('hidden', !isLoggedIn);

        userNameEls.forEach((el) => {
            el.textContent = displayName;
        });
    }

    function showFormError(elementId, message) {
        const el = document.getElementById(elementId);
        if (!el) return;
        if (message) {
            el.textContent = message;
            el.classList.remove('hidden');
        } else {
            el.textContent = '';
            el.classList.add('hidden');
        }
    }

    async function init() {
        const supabase = getClient();
        if (!supabase) return;

        const { data } = await supabase.auth.getSession();
        currentUser = data?.session?.user || null;
        updateNavbarUI();

        supabase.auth.onAuthStateChange((_event, session) => {
            currentUser = session?.user || null;
            updateNavbarUI();
            if (window.TecMarket.Orders) {
                window.TecMarket.Orders.refreshBadge();
            }
        });

        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', handleLogin);
        }

        const registerForm = document.getElementById('registerForm');
        if (registerForm) {
            registerForm.addEventListener('submit', handleRegister);
        }
    }

    async function handleRegister(e) {
        e.preventDefault();
        showFormError('registerError', '');

        const supabase = getClient();
        if (!supabase) return;

        const form = e.target;
        const firstName = form.firstName.value.trim();
        const lastName = form.lastName.value.trim();
        const email = form.email.value.trim().toLowerCase();
        const password = form.password.value;
        const submitBtn = form.querySelector('button[type="submit"]');

        submitBtn.disabled = true;
        submitBtn.textContent = 'Creando cuenta...';

        try {
            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: `${firstName} ${lastName}`.trim(),
                    },
                },
            });

            if (error) throw error;

            // Si no devolvió sesión inmediata, intentar signInWithPassword
            if (!data.session) {
                const signInRes = await supabase.auth.signInWithPassword({ email, password });
                if (signInRes.error) {
                    throw new Error('Cuenta creada. Revisa tu correo para confirmarla.');
                }
                currentUser = signInRes.data.user;
            } else {
                currentUser = data.user;
            }

            updateNavbarUI();
            form.reset();
            window.TecMarket.Modals.showSuccess(
                '¡Cuenta creada!',
                `Bienvenido, ${getDisplayName(currentUser)}. Tu sesión está activa.`
            );
        } catch (err) {
            showFormError('registerError', err.message || 'No se pudo completar el registro.');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Registrarse';
        }
    }

    async function handleLogin(e) {
        e.preventDefault();
        showFormError('loginError', '');

        const supabase = getClient();
        if (!supabase) return;

        const form = e.target;
        const email = form.email.value.trim().toLowerCase();
        const password = form.password.value;
        const submitBtn = form.querySelector('button[type="submit"]');

        submitBtn.disabled = true;
        submitBtn.textContent = 'Ingresando...';

        try {
            const { data, error } = await supabase.auth.signInWithPassword({ email, password });
            if (error) throw error;

            currentUser = data.user;
            updateNavbarUI();
            form.reset();
            window.TecMarket.Modals.showSuccess(
                '¡Inicio de sesión exitoso!',
                `Hola de nuevo, ${getDisplayName(currentUser)}.`
            );
        } catch (err) {
            showFormError('loginError', err.message || 'Credenciales incorrectas.');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Entrar';
        }
    }

    async function logout() {
        const supabase = getClient();
        if (!supabase) return;

        await supabase.auth.signOut();
        currentUser = null;
        updateNavbarUI();
        if (window.TecMarket.Orders) {
            window.TecMarket.Orders.refreshBadge();
        }
    }

    function getUser() {
        return currentUser;
    }

    return {
        init,
        logout,
        getUser,
        getDisplayName,
    };
})();
