(function () {
  let currentData = null;
  let searchTerm = '';
  let filterCategory = '';

  const esc = PPFormat.escape;
  const shortDate = (iso) => {
    const d = PPFormat.parseLocal(iso); if (!d) return '—';
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(d);
  };

  const meta = (name) => PPUI.categoryMeta(name);

  function filteredExpenses() {
    if (!currentData || !Array.isArray(currentData.expenses)) return [];
    const term = searchTerm.toLowerCase();
    return currentData.expenses.filter(e => {
      const matchSearch = (e.name || '').toLowerCase().includes(term);
      const matchCat = filterCategory ? e.category === filterCategory : true;
      return matchSearch && matchCat;
    });
  }

  function renderList() {
    if (!currentData) return;
    const container = document.getElementById('expenses-container');
    
    const filtered = filteredExpenses();

    if (!filtered.length) {
      container.innerHTML = `<div class="p-12 text-center h-full flex items-center justify-center"><p class="text-slate-500 font-medium">No expenses found matching your filters.</p></div>`;
      return;
    }

    const groups = {};
    filtered.forEach(e => {
      if (!groups[e.date]) groups[e.date] = [];
      groups[e.date].push(e);
    });

    const sortedDates = Object.keys(groups).sort((a, b) => b.localeCompare(a));

    let html = '';
    sortedDates.forEach(date => {
      const items = groups[date];
      const dayTotal = items.reduce((s, e) => s + Number(e.amount), 0);
      
      html += `
        <div class="relative">
          <div class="sticky top-0 z-10 bg-[#fbfdfb] border-b border-slate-100 px-6 py-4 flex items-center justify-between shadow-sm">
            <div class="flex items-center gap-2">
              <svg class="w-4 h-4 text-emerald-800" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path></svg>
              <span class="text-sm font-bold text-slate-800">${shortDate(date)}</span>
            </div>
            <div class="text-sm font-bold text-emerald-800">Day total: ${PPFormat.money(dayTotal)}</div>
          </div>
          <div class="divide-y divide-slate-100 bg-white">
            ${items.map(e => {
              const m = meta(e.category);
              return `
                <div class="px-6 py-4 flex items-center justify-between hover:bg-slate-50/70 transition group">
                  <div class="flex items-center gap-4">
                    <div class="w-10 h-10 rounded-2xl ${m.bg} border ${m.border} ${m.text} flex items-center justify-center shadow-sm shrink-0">
                      <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">${m.icon}</svg>
                    </div>
                    <div>
                      <h2 class="text-xs font-bold text-slate-800 tracking-wider uppercase">${esc(e.category)}</h2>
                      <p class="text-xs text-slate-400 mt-0.5">${esc(e.name || '—')}</p>
                    </div>
                  </div>
                  <div class="flex items-center gap-4">
                    <span class="text-base font-bold text-slate-900 tracking-tight">${PPFormat.money(e.amount)}</span>
                    <button data-id="${e.id}" class="btn-delete text-slate-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition" type="button" title="Delete record" aria-label="Delete expense">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path></svg>
                    </button>
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>`;
    });

    container.innerHTML = html;

    container.querySelectorAll('.btn-delete').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!(await PPUI.confirm('Move this expense to Recently Deleted?'))) return;
        await PPUI.withBusy(btn, null, async () => {
          try {
            await PPStore.deleteExpense(btn.dataset.id);
            PPUI.toast('Moved to Recently Deleted');
            currentData = await PPStore.getData();
            renderList();
          } catch (err) {
            PPUI.toast(err.message || 'Could not delete expense.', 'error');
          }
        });
      });
    });
  }

  function renderTrash() {
    const list = document.getElementById('trash-list');
    const empty = document.getElementById('trash-empty');
    
    if (!currentData.trash || !currentData.trash.length) {
      list.innerHTML = '';
      list.classList.add('hidden');
      empty.classList.remove('hidden');
      return;
    }
    
    list.classList.remove('hidden');
    empty.classList.add('hidden');

    list.innerHTML = currentData.trash.map(t => {
      const m = meta(t.category);
      const deleted = new Date(t.deletedAt).getTime();
      const elapsedDays = Number.isFinite(deleted)
        ? Math.floor((Date.now() - deleted) / (1000 * 60 * 60 * 24))
        : 0;
      const daysLeft = Math.max(0, 30 - elapsedDays);
      const daysLabel = daysLeft === 0
        ? 'Deleting soon'
        : `${daysLeft} day${daysLeft === 1 ? '' : 's'} left`;
      
      return `
        <div class="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-white flex items-center justify-between transition-colors shadow-sm">
          <div class="flex items-center gap-3.5">
            <div class="w-11 h-11 rounded-2xl ${m.bg} border ${m.border} flex items-center justify-center text-xl">${m.icon}</div>
            <div>
              <div class="text-xs font-bold text-slate-800 uppercase tracking-wider">${esc(t.category)} · ${PPFormat.date(t.date)}</div>
              <div class="text-sm font-extrabold text-slate-900 mt-0.5">${PPFormat.money(t.amount)}</div>
              <div class="text-[10px] font-bold text-amber-600 mt-1">${daysLabel}</div>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <button data-id="${t.id}" class="btn-restore px-3 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 text-xs font-bold transition-colors disabled:opacity-60" type="button">Restore</button>
            <button data-id="${t.id}" class="btn-perm-delete p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-60" type="button" title="Delete permanently" aria-label="Delete permanently">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path></svg>
            </button>
          </div>
        </div>`;
    }).join('');

    list.querySelectorAll('.btn-restore').forEach(btn => {
      btn.addEventListener('click', async () => {
        await PPUI.withBusy(btn, 'Restoring…', async () => {
          try {
            await PPStore.restoreExpense(btn.dataset.id);
            PPUI.toast('Item restored', 'success');
            currentData = await PPStore.getData();
            renderList();
            renderTrash();
          } catch (err) {
            PPUI.toast(err.message || 'Could not restore item.', 'error');
          }
        });
      });
    });

    list.querySelectorAll('.btn-perm-delete').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!(await PPUI.confirm('Permanently delete this item? This cannot be undone.'))) return;
        await PPUI.withBusy(btn, null, async () => {
          try {
            await PPStore.permanentlyDeleteExpense(btn.dataset.id);
            currentData = await PPStore.getData();
            renderTrash();
          } catch (err) {
            PPUI.toast(err.message || 'Could not delete item.', 'error');
          }
        });
      });
    });
  }

  // RFC 4180: wrap fields containing separators, quotes, or newlines and
  // double any embedded quote so descriptions can't corrupt the file.
  const CSV_COLUMNS = ['Date', 'Category', 'Description', 'Amount'];
  const csvCell = (value) => {
    const s = String(value == null ? '' : value);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };

  function exportData(format) {
    const expenses = filteredExpenses();
    if (!expenses.length) {
      PPUI.toast('There are no expenses to export for the current filters.', 'error');
      return;
    }

    const rows = expenses.map(e => ({
      Date: e.date, Category: e.category, Description: e.name || '', Amount: e.amount
    }));
    
    let content, mime, ext;
    if (format === 'csv') {
      const lines = [
        CSV_COLUMNS.join(','),
        ...rows.map(r => CSV_COLUMNS.map(c => csvCell(r[c])).join(',')),
      ];
      // BOM keeps Excel from mangling non-ASCII characters.
      content = '\uFEFF' + lines.join('\r\n');
      mime = 'text/csv;charset=utf-8'; ext = 'csv';
    } else {
      content = JSON.stringify(rows, null, 2);
      mime = 'application/json'; ext = 'json';
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `pocketpals-expenses.${ext}`;
    // Safari only follows a download when the link is attached to the document.
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (!PPStore.requireAuth('index.html')) return;
    currentData = await PPStore.getData();
    if (!currentData) { PPUI.toast('Could not load your expense log. Please try again.', 'error'); return; }

    const catSelect = document.getElementById('filter-category');
    if (catSelect) {
      PPUI.CATEGORIES.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c; opt.textContent = c;
        catSelect.appendChild(opt);
      });
    }

    document.getElementById('search-input').addEventListener('input', (e) => { searchTerm = e.target.value; renderList(); });
    if(catSelect) catSelect.addEventListener('change', (e) => { filterCategory = e.target.value; renderList(); });

    const modal = document.getElementById('trash-modal');
    let trashTrap = null;
    const closeModal = () => {
      if (modal.classList.contains('pointer-events-none')) return;
      modal.classList.add('opacity-0', 'pointer-events-none');
      modal.querySelector('div').classList.add('scale-95');
      modal.setAttribute('aria-hidden', 'true');
      modal.setAttribute('inert', '');
      document.body.style.overflow = '';
      if (trashTrap) { trashTrap.release(); trashTrap = null; }
    };
    const openModal = () => {
      modal.classList.remove('opacity-0', 'pointer-events-none');
      modal.querySelector('div').classList.remove('scale-95');
      modal.setAttribute('aria-hidden', 'false');
      modal.removeAttribute('inert');
      document.body.style.overflow = 'hidden';
      renderTrash();
      trashTrap = PPUI.trapFocus(modal, closeModal);
      trashTrap.focusFirst('#btn-close-trash');
    };
    
    document.getElementById('btn-open-trash').addEventListener('click', openModal);
    document.getElementById('btn-close-trash').addEventListener('click', closeModal);
    document.getElementById('btn-close-trash-bottom').addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

    document.getElementById('btn-export-csv').addEventListener('click', () => exportData('csv'));
    document.getElementById('btn-export-json').addEventListener('click', () => exportData('json'));

    renderList();
  });
})();