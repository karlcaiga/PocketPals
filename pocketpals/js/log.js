(function () {
  let currentData = null;
  let searchTerm = '';
  let filterCategory = '';

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const shortDate = (iso) => {
    const d = new Date(iso); if (isNaN(d)) return '—';
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(d);
  };

  // SVGs and colors matched from the Dashboard
  const META = {
    Food: { bg: 'bg-rose-50', border: 'border-rose-200/60', text: 'text-rose-500', svg: '<path d="M12 2v20M17 5v6a3 3 0 01-3 3v8M7 2v6a2 2 0 002 2h0a2 2 0 002-2V2" stroke-linecap="round" stroke-linejoin="round"></path>' },
    Transportation: { bg: 'bg-sky-50', border: 'border-sky-200/60', text: 'text-sky-500', svg: '<rect height="15" rx="2" stroke-linecap="round" stroke-linejoin="round" width="16" x="4" y="3"></rect><path d="M4 11h16M8 15h.01M16 15h.01M6 18v2M18 18v2" stroke-linecap="round" stroke-linejoin="round"></path>' },
    School: { bg: 'bg-amber-50', border: 'border-amber-200/60', text: 'text-amber-600', svg: '<path d="M12 14l9-5-9-5-9 5 9 5z" stroke-linecap="round" stroke-linejoin="round"></path><path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" stroke-linecap="round" stroke-linejoin="round"></path>' },
    Utilities: { bg: 'bg-teal-50', border: 'border-teal-200/60', text: 'text-teal-600', svg: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />' },
    Shopping: { bg: 'bg-purple-50', border: 'border-purple-200/60', text: 'text-purple-600', svg: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />' },
    Others: { bg: 'bg-slate-50', border: 'border-slate-200/60', text: 'text-slate-600', svg: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />' }
  };
  const meta = (name) => META[name] || META['Others'];

  function renderList() {
    if (!currentData) return;
    const container = document.getElementById('expenses-container');
    
    // Filter
    let filtered = currentData.expenses.filter(e => {
      const matchSearch = (e.name || '').toLowerCase().includes(searchTerm.toLowerCase());
      const matchCat = filterCategory ? e.category === filterCategory : true;
      return matchSearch && matchCat;
    });

    if (!filtered.length) {
      container.innerHTML = `
        <div class="p-12 text-center h-full flex items-center justify-center">
          <p class="text-slate-500 font-medium">No expenses found matching your filters.</p>
        </div>`;
      return;
    }

    // Group by date
    const groups = {};
    filtered.forEach(e => {
      if (!groups[e.date]) groups[e.date] = [];
      groups[e.date].push(e);
    });

    // Sort dates descending
    const sortedDates = Object.keys(groups).sort((a, b) => b.localeCompare(a));

    // Generate ONE unified list of HTML
    let html = '';
    
    sortedDates.forEach(date => {
      const items = groups[date];
      const dayTotal = items.reduce((s, e) => s + Number(e.amount), 0);
      
      html += `
        <div class="relative">
          <!-- Sticky Date Header -->
          <div class="sticky top-0 z-10 bg-[#fbfdfb] border-b border-slate-100 px-6 py-4 flex items-center justify-between shadow-sm">
            <div class="flex items-center gap-2">
              <svg class="w-4 h-4 text-emerald-800" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path></svg>
              <span class="text-sm font-bold text-slate-800">${shortDate(date)}</span>
            </div>
            <div class="text-sm font-bold text-emerald-800">Day total: ${PPFormat.money(dayTotal)}</div>
          </div>
          
          <!-- Expense Items for this date -->
          <div class="divide-y divide-slate-100 bg-white">
            ${items.map(e => {
              const m = meta(e.category);
              return `
                <div class="px-6 py-4 flex items-center justify-between hover:bg-slate-50/70 transition group">
                  <div class="flex items-center gap-4">
                    <div class="w-10 h-10 rounded-2xl ${m.bg} border ${m.border} ${m.text} flex items-center justify-center shadow-sm shrink-0">
                      <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">${m.svg}</svg>
                    </div>
                    <div>
                      <h2 class="text-xs font-bold text-slate-800 tracking-wider uppercase">${esc(e.category)}</h2>
                      <p class="text-xs text-slate-400 mt-0.5">${esc(e.name || '—')}</p>
                    </div>
                  </div>
                  <div class="flex items-center gap-4">
                    <span class="text-base font-bold text-slate-900 tracking-tight">${PPFormat.money(e.amount)}</span>
                    <button data-id="${e.id}" class="btn-delete text-slate-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition" title="Delete record">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path></svg>
                    </button>
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>`;
    });

    container.innerHTML = html;

    // Bind delete buttons
    container.querySelectorAll('.btn-delete').forEach(btn => {
      btn.addEventListener('click', () => {
        PPStore.moveToTrash(currentData, { id: btn.dataset.id, type: 'expense' });
        PPStore.saveData(currentData);
        PPUI.toast('Moved to Recently Deleted');
        renderList();
      });
    });
  }

  function renderTrash() {
    const list = document.getElementById('trash-list');
    const empty = document.getElementById('trash-empty');
    
    if (!currentData.trash.length) {
      list.innerHTML = '';
      list.classList.add('hidden');
      empty.classList.remove('hidden');
      return;
    }
    
    list.classList.remove('hidden');
    empty.classList.add('hidden');

    list.innerHTML = currentData.trash.map(t => {
      const m = meta(t.category);
      const daysLeft = 30 - Math.floor((Date.now() - new Date(t.deletedAt).getTime()) / (1000 * 60 * 60 * 24));
      
      return `
        <div class="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-white flex items-center justify-between transition-colors shadow-sm">
          <div class="flex items-center gap-3.5">
            <div class="w-11 h-11 rounded-2xl ${m.bg} border ${m.border} ${m.text} flex items-center justify-center shrink-0">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">${m.svg}</svg>
            </div>
            <div>
              <div class="text-xs font-bold text-slate-800 uppercase tracking-wider">${esc(t.category)} · ${PPFormat.date(t.date)}</div>
              <div class="text-sm font-extrabold text-slate-900 mt-0.5">${PPFormat.money(t.amount)}</div>
              <div class="text-[10px] font-bold text-amber-600 mt-1">${daysLeft} days left</div>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <button data-id="${t.id}" class="btn-restore px-3 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 text-xs font-bold transition-colors">Restore</button>
            <button data-id="${t.id}" class="btn-perm-delete p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors" title="Delete permanently">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path></svg>
            </button>
          </div>
        </div>`;
    }).join('');

    list.querySelectorAll('.btn-restore').forEach(btn => {
      btn.addEventListener('click', () => {
        PPStore.restoreFromTrash(currentData, btn.dataset.id);
        PPStore.saveData(currentData);
        PPUI.toast('Item restored', 'success');
        renderList();
        renderTrash();
      });
    });

    list.querySelectorAll('.btn-perm-delete').forEach(btn => {
      btn.addEventListener('click', () => {
        if (confirm('Permanently delete this item? This cannot be undone.')) {
          PPStore.deletePermanently(currentData, btn.dataset.id);
          PPStore.saveData(currentData);
          renderTrash();
        }
      });
    });
  }

  function exportData(format) {
    const dataToExport = currentData.expenses.map(e => ({
      Date: e.date, Category: e.category, Description: e.name, Amount: e.amount
    }));
    
    let content, mime, ext;
    if (format === 'csv') {
      const header = Object.keys(dataToExport[0] || {Date:'',Category:'',Description:'',Amount:''}).join(',');
      const rows = dataToExport.map(r => Object.values(r).join(','));
      content = [header, ...rows].join('\n');
      mime = 'text/csv'; ext = 'csv';
    } else {
      content = JSON.stringify(dataToExport, null, 2);
      mime = 'application/json'; ext = 'json';
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `pocketpals-expenses.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!PPStore.requireAuth('index.html')) return;
    currentData = PPStore.getData();

    const catSelect = document.getElementById('filter-category');
    if (currentData.settings.categories) {
      currentData.settings.categories.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c; opt.textContent = c;
        catSelect.appendChild(opt);
      });
    }

    document.getElementById('search-input').addEventListener('input', (e) => { searchTerm = e.target.value; renderList(); });
    catSelect.addEventListener('change', (e) => { filterCategory = e.target.value; renderList(); });

    const modal = document.getElementById('trash-modal');
    const openModal = () => { modal.classList.remove('opacity-0', 'pointer-events-none'); modal.querySelector('div').classList.remove('scale-95'); renderTrash(); };
    const closeModal = () => { modal.classList.add('opacity-0', 'pointer-events-none'); modal.querySelector('div').classList.add('scale-95'); };
    
    document.getElementById('btn-open-trash').addEventListener('click', openModal);
    document.getElementById('btn-close-trash').addEventListener('click', closeModal);
    document.getElementById('btn-close-trash-bottom').addEventListener('click', closeModal);

    document.getElementById('btn-export-csv').addEventListener('click', () => exportData('csv'));
    document.getElementById('btn-export-json').addEventListener('click', () => exportData('json'));

    renderList();
  });
})();