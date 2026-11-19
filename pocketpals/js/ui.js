(function () {
  const CATEGORIES = ['Food', 'Transportation', 'School', 'Utilities', 'Shopping', 'Others'];

  const META = {
    Food: { color: '#f43f5e', bg: 'bg-rose-50', border: 'border-rose-200/60', text: 'text-rose-500', icon: '<path d="M12 2v20M17 5v6a3 3 0 01-3 3v8M7 2v6a2 2 0 002 2h0a2 2 0 002-2V2" stroke-linecap="round" stroke-linejoin="round"></path>' },
    Transportation: { color: '#38bdf8', bg: 'bg-sky-50', border: 'border-sky-200/60', text: 'text-sky-500', icon: '<rect height="15" rx="2" stroke-linecap="round" stroke-linejoin="round" width="16" x="4" y="3"></rect><path d="M4 11h16M8 15h.01M16 15h.01M6 18v2M18 18v2" stroke-linecap="round" stroke-linejoin="round"></path>' },
    School: { color: '#f59e0b', bg: 'bg-amber-50', border: 'border-amber-200/60', text: 'text-amber-600', icon: '<path d="M12 14l9-5-9-5-9 5 9 5z" stroke-linecap="round" stroke-linejoin="round"></path><path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" stroke-linecap="round" stroke-linejoin="round"></path>' },
    Utilities: { color: '#14b8a6', bg: 'bg-teal-50', border: 'border-teal-200/60', text: 'text-teal-600', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />' },
    Shopping: { color: '#8b5cf6', bg: 'bg-purple-50', border: 'border-purple-200/60', text: 'text-purple-600', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />' },
    Others: { color: '#64748b', bg: 'bg-slate-50', border: 'border-slate-200/60', text: 'text-slate-600', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />' },
  };

  const FALLBACK_COLORS = ['#8b5cf6', '#10b981', '#ec4899', '#0ea5e9', '#f97316'];
  const FALLBACK_ICON = '<circle cx="12" cy="12" r="9" stroke-linecap="round" stroke-linejoin="round"></circle>';

  function categoryMeta(name, index = 0) {
    return META[name] || {
      color: FALLBACK_COLORS[index % FALLBACK_COLORS.length],
      bg: 'bg-slate-50',
      border: 'border-slate-200/60',
      text: 'text-slate-500',
      icon: FALLBACK_ICON,
    };
  }

  function host() {
    let c = document.getElementById('pp-toasts');
    if (!c) {
      c = document.createElement('div');
      c.id = 'pp-toasts';
      c.setAttribute('role', 'status');
      c.setAttribute('aria-live', 'polite');
      c.setAttribute('aria-atomic', 'false');
      c.className = 'fixed bottom-6 left-1/2 -translate-x-1/2 z-[10000] flex flex-col items-center gap-2 pointer-events-none';
      document.body.appendChild(c);
    }
    return c;
  }

  // --- Focus management for dialogs ---

  const FOCUSABLE = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(',');

  const isVisible = (el) => typeof el.getClientRects === 'function' && el.getClientRects().length > 0;

  function focusableIn(root) {
    return Array.from(root.querySelectorAll(FOCUSABLE)).filter(isVisible);
  }

  // Only the topmost dialog reacts to Tab/Escape, so a confirm dialog opened
  // from inside another modal does not close both at once.
  const trapStack = [];

  function trapFocus(root, onEscape) {
    const previous = document.activeElement;
    const api = {
      focusFirst(selector) {
        const target = selector ? root.querySelector(selector) : focusableIn(root)[0];
        if (target) target.focus();
      },
      release() {
        document.removeEventListener('keydown', handler, true);
        const index = trapStack.indexOf(api);
        if (index !== -1) trapStack.splice(index, 1);
        if (previous && previous.isConnected && isVisible(previous)) previous.focus();
      },
    };

    function handler(e) {
      if (trapStack[trapStack.length - 1] !== api) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        if (onEscape) onEscape();
        return;
      }
      if (e.key !== 'Tab') return;

      const items = focusableIn(root);
      if (!items.length) { e.preventDefault(); return; }

      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;

      if (!root.contains(active)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handler, true);
    trapStack.push(api);
    return api;
  }

  // Temporarily disable a submit button and show progress. The original markup
  // is restored if the request fails, so icons and labels survive.
  async function withBusy(button, busyLabel, fn) {
    if (!button) return fn();
    if (button.dataset.busy === 'true') return;
    const originalHtml = button.innerHTML;
    button.dataset.busy = 'true';
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    if (busyLabel) button.textContent = busyLabel;

    try {
      return await fn();
    } finally {
      if (button.isConnected) {
        button.disabled = false;
        button.removeAttribute('aria-busy');
        button.innerHTML = originalHtml;
        delete button.dataset.busy;
      }
    }
  }

  function createModalHost() {
    let c = document.getElementById('pp-modal-host');
    if (!c) {
      c = document.createElement('div');
      c.id = 'pp-modal-host';
      // Using inline styles for the container to absolutely guarantee it centers properly
      c.style.position = 'fixed';
      c.style.inset = '0';
      c.style.zIndex = '9999';
      c.style.display = 'none';
      c.style.alignItems = 'center';
      c.style.justifyContent = 'center';
      c.style.padding = '1rem';
      c.style.backgroundColor = 'rgba(15, 23, 42, 0.4)';
      c.style.backdropFilter = 'blur(4px)';
      document.body.appendChild(c);
    }
    return c;
  }

  window.PPUI = {
    CATEGORIES,
    categoryMeta,
    trapFocus,
    withBusy,

    toast(message, type = 'info', ms = 2800) {
      const el = document.createElement('div');
      const styles = {
        info: 'bg-slate-900 text-white border-slate-800',
        success: 'bg-emerald-700 text-white border-emerald-600',
        error: 'bg-rose-700 text-white border-rose-600',
      };
      el.className = 'pointer-events-auto px-4 py-2.5 rounded-xl text-xs font-semibold shadow-lg border transition-all duration-200 ' + (styles[type] || styles.info);
      el.setAttribute('role', type === 'error' ? 'alert' : 'status');
      el.textContent = message;
      host().appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0'; el.style.transform = 'translateY(8px)';
        setTimeout(() => el.remove(), 200);
      }, ms);
    },

    confirm(message) {
      return new Promise((resolve) => {
        const modal = createModalHost();
        const previousOverflow = document.body.style.overflow;

        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-labelledby', 'pp-confirm-title');
        modal.setAttribute('aria-describedby', 'pp-confirm-msg');

        // w-[90%] ensures it never touches the screen edges, max-w-xs (320px) keeps it compact
        modal.innerHTML = `
          <div class="bg-white rounded-2xl shadow-xl w-[90%] max-w-xs p-5 text-center pp-pop-in">
            <div class="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3" aria-hidden="true">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
            </div>
            <h3 id="pp-confirm-title" class="text-base font-bold text-slate-900 mb-1">Are you sure?</h3>
            <p id="pp-confirm-msg" class="text-xs text-slate-500 mb-5 leading-relaxed">${PPFormat.escape(message)}</p>
            <div class="flex gap-2 justify-center w-full">
              <button id="pp-confirm-cancel" class="flex-1 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition" type="button">Cancel</button>
              <button id="pp-confirm-ok" class="flex-1 px-4 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold shadow-sm hover:bg-rose-700 transition" type="button">Confirm</button>
            </div>
          </div>
        `;

        // Show modal
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';

        let trap = null;
        const cleanup = (result) => {
          if (trap) { trap.release(); trap = null; }
          modal.onclick = null;
          modal.style.display = 'none';
          modal.innerHTML = '';
          modal.removeAttribute('role');
          modal.removeAttribute('aria-modal');
          modal.removeAttribute('aria-labelledby');
          modal.removeAttribute('aria-describedby');
          document.body.style.overflow = previousOverflow;
          resolve(result);
        };

        // Escape and Tab handling; Cancel is the safe default focus.
        trap = trapFocus(modal, () => cleanup(false));

        modal.querySelector('#pp-confirm-cancel').addEventListener('click', () => cleanup(false));
        modal.querySelector('#pp-confirm-ok').addEventListener('click', () => cleanup(true));
        modal.onclick = (e) => {
          if (e.target === modal) cleanup(false);
        };

        modal.querySelector('#pp-confirm-cancel').focus();
      });
    },
  };
})();
