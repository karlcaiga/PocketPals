(function () {
  document.addEventListener('DOMContentLoaded', () => {
    const tabs = document.querySelectorAll('[data-tab]');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const switchText = document.getElementById('auth-switch-text');
    const switchLink = document.getElementById('auth-switch-link');
    let current = 'login';

    function setTab(tab) {
      current = tab;
      tabs.forEach(t => {
        const active = t.dataset.tab === tab;
        t.setAttribute('aria-selected', active ? 'true' : 'false');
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
    switchLink.addEventListener('click', (e) => { e.preventDefault(); setTab(current === 'login' ? 'register' : 'login'); });

    // Password visibility toggle
    document.querySelectorAll('[data-toggle-password]').forEach(btn => {
      btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.togglePassword);
        if (!input) return;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.setAttribute('aria-pressed', String(show));
        btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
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

      await PPUI.withBusy(document.getElementById('btn-login-submit'), 'Logging in…', async () => {
        try {
          const response = await fetch('http://127.0.0.1:3000/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
          });

          const data = await response.json().catch(() => ({}));

          if (!response.ok) {
            PPUI.toast(data.error || 'Login failed', 'error');
            return;
          }

          // Save token and EXACT user data from backend (including email)
          localStorage.setItem('pocketpals_token', data.token);
          localStorage.setItem('pocketpals_user', JSON.stringify(data.user));
          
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

      await PPUI.withBusy(document.getElementById('btn-register-submit'), 'Creating account…', async () => {
        try {
          const response = await fetch('http://127.0.0.1:3000/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fullName, email, username, password })
          });

          const data = await response.json().catch(() => ({}));

          if (!response.ok) {
            PPUI.toast(data.error || 'Registration failed', 'error');
            return;
          }

          PPUI.toast('Account created! Please log in.', 'success');
          setTab('login'); // Switch to login tab
          document.getElementById('login-username').focus();
        } catch (err) {
          PPUI.toast('Cannot connect to server', 'error');
        }
      });
    });
  });
})();