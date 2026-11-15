(function () {
  function host() {
    let c = document.getElementById('pp-toasts');
    if (!c) {
      c = document.createElement('div');
      c.id = 'pp-toasts';
      c.className = 'fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] flex flex-col items-center gap-2 pointer-events-none';
      document.body.appendChild(c);
    }
    return c;
  }
  window.PPUI = {
    toast(message, type = 'info', ms = 2800) {
      const el = document.createElement('div');
      const styles = {
        info: 'bg-slate-900 text-white border-slate-800',
        success: 'bg-emerald-700 text-white border-emerald-600',
        error: 'bg-rose-700 text-white border-rose-600',
      };
      el.className = 'pointer-events-auto px-4 py-2.5 rounded-xl text-xs font-semibold shadow-lg border transition-all duration-200 ' + (styles[type] || styles.info);
      el.textContent = message;
      host().appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0'; el.style.transform = 'translateY(8px)';
        setTimeout(() => el.remove(), 200);
      }, ms);
    },
  };
})();