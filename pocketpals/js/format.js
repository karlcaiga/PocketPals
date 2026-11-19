(function () {
  const moneyFmt = new Intl.NumberFormat('en-PH', {
    style: 'currency', currency: 'PHP', minimumFractionDigits: 2, maximumFractionDigits: 2,
  });

  const pad = (n) => String(n).padStart(2, '0');
  const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  const escape = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESCAPES[c]);
  const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Guest');

  // Parse a date without letting date-only strings (YYYY-MM-DD) shift by a day
  // because of UTC parsing. Returns null when the value is not a valid date.
  function parseLocal(value) {
    if (value == null || value === '') return null;
    if (value instanceof Date) return isNaN(value) ? null : value;
    if (typeof value === 'string') {
      const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    }
    const d = new Date(value);
    return isNaN(d) ? null : d;
  }

  window.PPFormat = {
    money(n) { return moneyFmt.format(Number(n) || 0); },
    escape,
    capitalize,
    parseLocal,
    iso(value) {
      const d = parseLocal(value);
      if (!d) return '—';
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    },
    date(iso) {
      const d = parseLocal(iso);
      if (!d) return '—';
      return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
    },
  };
})();
