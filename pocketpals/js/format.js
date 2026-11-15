(function () {
  const moneyFmt = new Intl.NumberFormat('en-PH', {
    style: 'currency', currency: 'PHP', minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
  window.PPFormat = {
    money(n) { return moneyFmt.format(Number(n) || 0); },
    date(iso) {
      if (!iso) return '—';
      const d = new Date(iso);
      if (isNaN(d)) return '—';
      return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
    },
  };
})();