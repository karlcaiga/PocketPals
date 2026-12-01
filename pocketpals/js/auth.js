(function () {
  document.addEventListener('DOMContentLoaded', () => {
    const tabs = document.querySelectorAll('[data-tab]');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const switchText = document.getElementById('auth-switch-text');
    const switchLink = document.getElementById('auth-switch-link');
    let current = 'login';

    // Forgot Password Modal Elements
    const forgotModal = document.getElementById('forgot-modal');
    const forgotForm = document.getElementById('forgot-form');
    const btnForgot = document.getElementById('btn-forgot-password');
    const btnCloseForgot = document.getElementById('btn-close-forgot');
    const btnCancelForgot = document.getElementById('btn-cancel-forgot');
    const btnForgotSubmit = document.getElementById('btn-forgot-submit');
    const btnLoginSubmit = document.getElementById('btn-login-submit');
    const btnRegisterSubmit = document.getElementById('btn-register-submit');
    const rememberMe = document.getElementById('remember-me');
    const forgotNewPassword = document.getElementById('forgot-new-password');
    const forgotConfirmPassword = document.getElementById('forgot-confirm-password');
    const btnToggleForgotPassword = document.getElementById('btn-toggle-forgot-password');
    const pageRegions = [document.querySelector('header'), document.querySelector('main'), document.querySelector('footer')]
      .filter(Boolean)
      .map((el) => ({ el, ariaHidden: el.getAttribute('aria-hidden') }));
    let forgotTrap = null;
    let previousBodyOverflow = '';

    // Error responses from Express may be HTML (e.g. a malformed-JSON 400), so
    // avoid letting a JSON parse failure mask the real status code.
    const readJson = async (response) => {
      try { return await response.json(); } catch (e) { return null; }
    };

    function setTab(tab) {
      current = tab;
      tabs.forEach(t => {
        const active = t.dataset.tab === tab;
        t.setAttribute('aria-selected', active ? 'true' : 'false');
        t.tabIndex = active ? 0 : -1;
        t.classList.toggle('bg-white', active);
        t.classList.toggle('text-slate-900', active);
        t.classList.toggle('font-semibold', active);
        t.classList.toggle('shadow-sm', active);
        t.classList.toggle('text-slate-500', !active);
        t.classList.toggle('font-medium', !active);
      });
      loginForm.classList.toggle('hidden', tab !== 'login');
      registerForm.classList.toggle('hidden', tab !== 'register');
      switchText.textContent = tab === 'login' ? "Don't have an account?" : 'Already have an account?';
      switchLink.textContent = tab === 'login' ? 'Register now' : 'Log in';
    }

    tabs.forEach(t => t.addEventListener('click', () => setTab(t.dataset.tab)));
    tabs.forEach((tab, index) => {
      tab.addEventListener('keydown', (e) => {
        const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
        if (!keys.includes(e.key)) return;
        e.preventDefault();
        const list = Array.from(tabs);
        let next = index;
        if (e.key === 'ArrowRight') next = (index + 1) % list.length;
        if (e.key === 'ArrowLeft') next = (index - 1 + list.length) % list.length;
        if (e.key === 'Home') next = 0;
        if (e.key === 'End') next = list.length - 1;
        setTab(list[next].dataset.tab);
        list[next].focus();
      });
    });
    switchLink.addEventListener('click', (e) => { e.preventDefault(); setTab(current === 'login' ? 'register' : 'login'); });

    const copyrightYear = document.getElementById('copyright-year');
    if (copyrightYear) copyrightYear.textContent = String(new Date().getFullYear());

    // Password visibility toggle
    document.querySelectorAll('[data-toggle-password]').forEach(btn => {
      btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.togglePassword);
        if (!input) return;
        input.type = input.type === 'password' ? 'text' : 'password';
        const visible = input.type === 'text';
        btn.setAttribute('aria-label', visible ? 'Hide password' : 'Show password');
        if (btn.hasAttribute('aria-pressed')) btn.setAttribute('aria-pressed', String(visible));
      });
    });

    // Password strength meter
    const pwd = document.getElementById('reg-password');
    const fill = document.getElementById('pw-strength-fill');
    const label = document.getElementById('pw-strength-label');
    if (pwd && fill && label) {
      pwd.addEventListener('input', () => {
        const v = pwd.value;
        let score = 0;
        if (v.length >= 8) score++;
        if (/[a-z]/.test(v) && /[A-Z]/.test(v)) score++;
        if (/\d/.test(v)) score++;
        if (/[^A-Za-z0-9]/.test(v)) score++;
        const pct = (score / 4) * 100;
        fill.style.width = pct + '%';
        fill.className = 'password-strength-fill h-full rounded-full ' +
          (pct < 40 ? 'bg-rose-500' : pct < 75 ? 'bg-amber-500' : 'bg-emerald-500');
        label.className = 'font-semibold ' + (pct < 40 ? 'text-rose-600' : pct < 75 ? 'text-amber-600' : 'text-emerald-700');
        label.textContent = !v ? 'Enter a password' : pct < 40 ? 'Weak password' : pct < 75 ? 'Fair password' : 'Strong password';
      });
    }

    // --- REAL LOGIN ---
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('login-username').value.trim();
      const password = document.getElementById('login-password').value;
      
      if (!username || !password) { PPUI.toast('Enter username and password', 'error'); return; }

      await PPUI.withBusy(btnLoginSubmit, 'Logging in…', async () => {
        try {
          const response = await fetch('http://127.0.0.1:3000/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
          });

          const data = await readJson(response);

          if (!response.ok) {
            PPUI.toast((data && data.error) || 'Login failed', 'error');
            return;
          }
          if (!data || !data.token || !data.user) {
            PPUI.toast('Login failed', 'error');
            return;
          }

          PPStore.saveSession(data.token, data.user, rememberMe ? rememberMe.checked : true);

          window.location.href = 'dashboard.html';
        } catch (err) {
          PPUI.toast('Cannot connect to server', 'error');
        }
      });
    });

    // --- REAL REGISTER ---
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fullName = document.getElementById('reg-fullname').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const username = document.getElementById('reg-username').value.trim();
      const password = document.getElementById('reg-password').value;
      const confirm = document.getElementById('reg-confirm').value;

      if (!fullName || !email || !username || !password) { PPUI.toast('Fill in all fields', 'error'); return; }
      if (password !== confirm) { PPUI.toast('Passwords do not match', 'error'); return; }
      if (password.length < 8) { PPUI.toast('Password must be at least 8 characters', 'error'); return; }

      await PPUI.withBusy(btnRegisterSubmit, 'Creating account…', async () => {
        try {
          const response = await fetch('http://127.0.0.1:3000/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fullName, email, username, password })
          });

          const data = await readJson(response);

          if (!response.ok) {
            PPUI.toast((data && data.error) || 'Registration failed', 'error');
            return;
          }
          if (!data) {
            PPUI.toast('Registration failed', 'error');
            return;
          }

          PPUI.toast('Account created! Please log in.', 'success');
          setTab('login');
        } catch (err) {
          PPUI.toast('Cannot connect to server', 'error');
        }
      });
    });

    // --- FORGOT PASSWORD MODAL LOGIC ---
    const setBackgroundHidden = (hidden) => {
      pageRegions.forEach(({ el, ariaHidden }) => {
        if (hidden) {
          el.setAttribute('aria-hidden', 'true');
        } else if (ariaHidden === null) {
          el.removeAttribute('aria-hidden');
        } else {
          el.setAttribute('aria-hidden', ariaHidden);
        }
      });
    };

    const resetForgotPasswordToggle = () => {
      if (!forgotNewPassword || !btnToggleForgotPassword) return;
      forgotNewPassword.type = 'password';
      btnToggleForgotPassword.setAttribute('aria-pressed', 'false');
      btnToggleForgotPassword.setAttribute('aria-label', 'Show password');
    };

    const closeForgotModal = () => {
      if (forgotModal.classList.contains('hidden')) return;
      setBackgroundHidden(false);
      if (forgotTrap) { forgotTrap.release(); forgotTrap = null; }
      forgotModal.classList.add('hidden');
      forgotModal.classList.remove('flex');
      forgotModal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = previousBodyOverflow;
      forgotForm.reset();
      resetForgotPasswordToggle();
    };

    const openForgotModal = () => {
      if (!forgotModal.classList.contains('hidden')) return;
      resetForgotPasswordToggle();
      forgotModal.classList.remove('hidden');
      forgotModal.classList.add('flex');
      forgotModal.setAttribute('aria-hidden', 'false');
      setBackgroundHidden(true);
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      forgotTrap = PPUI.trapFocus(forgotModal, closeForgotModal);
      forgotTrap.focusFirst('#forgot-username');
    };

    btnForgot.addEventListener('click', openForgotModal);
    btnCloseForgot.addEventListener('click', closeForgotModal);
    btnCancelForgot.addEventListener('click', closeForgotModal);
    
    forgotModal.addEventListener('click', (e) => {
      if (e.target === forgotModal) closeForgotModal();
    });

    forgotForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('forgot-username').value.trim();
      const newPassword = forgotNewPassword.value;
      const confirmPassword = forgotConfirmPassword.value;

      if (!username || !newPassword || !confirmPassword) {
        PPUI.toast('Fill in all fields', 'error');
        return;
      }
      if (newPassword !== confirmPassword) {
        PPUI.toast('Passwords do not match', 'error');
        forgotConfirmPassword.focus();
        return;
      }
      if (newPassword.length < 8) {
        PPUI.toast('Password must be at least 8 characters', 'error');
        forgotNewPassword.focus();
        return;
      }

      await PPUI.withBusy(btnForgotSubmit, 'Resetting…', async () => {
        try {
          const response = await fetch('http://127.0.0.1:3000/api/auth/reset-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, newPassword })
          });

          const data = await readJson(response);

          if (!response.ok) {
            PPUI.toast((data && data.error) || 'Reset failed', 'error');
            return;
          }
          if (!data) {
            PPUI.toast('Reset failed', 'error');
            return;
          }

          PPUI.toast('Password reset successfully!', 'success');
          closeForgotModal();
        } catch (err) {
          PPUI.toast('Cannot connect to server', 'error');
        }
      });

      // Disabling the submit button can drop keyboard focus; keep it in the
      // dialog when the request failed and the modal is still open.
      if (btnForgotSubmit && !forgotModal.classList.contains('hidden')) btnForgotSubmit.focus();
    });
  });
})();