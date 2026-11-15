(function () {
  const setText = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const cap = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Guest';
  function greeting() {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  }
  function shortDate(iso) {
    const d = new Date(iso); if (isNaN(d)) return '—';
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(d);
  }

  const META = {
    Food: { color: '#f43f5e', bg: 'bg-rose-50', border: 'border-rose-200/60', text: 'text-rose-500', icon: '<path d="M12 2v20M17 5v6a3 3 0 01-3 3v8M7 2v6a2 2 0 002 2h0a2 2 0 002-2V2" stroke-linecap="round" stroke-linejoin="round"></path>' },
    Transportation: { color: '#38bdf8', bg: 'bg-sky-50', border: 'border-sky-200/60', text: 'text-sky-500', icon: '<rect height="15" rx="2" stroke-linecap="round" stroke-linejoin="round" width="16" x="4" y="3"></rect><path d="M4 11h16M8 15h.01M16 15h.01M6 18v2M18 18v2" stroke-linecap="round" stroke-linejoin="round"></path>' },
    School: { color: '#f59e0b', bg: 'bg-amber-50', border: 'border-amber-200/60', text: 'text-amber-600', icon: '<path d="M12 14l9-5-9-5-9 5 9 5z" stroke-linecap="round" stroke-linejoin="round"></path><path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" stroke-linecap="round" stroke-linejoin="round"></path>' },
    Utilities: { color: '#14b8a6', bg: 'bg-teal-50', border: 'border-teal-200/60', text: 'text-teal-600', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />' },
    Shopping: { color: '#8b5cf6', bg: 'bg-purple-50', border: 'border-purple-200/60', text: 'text-purple-600', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />' },
    Others: { color: '#64748b', bg: 'bg-slate-50', border: 'border-slate-200/60', text: 'text-slate-600', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />' }
  };
  
  const FB = ['#8b5cf6', '#10b981', '#ec4899', '#0ea5e9', '#f97316'];
  const FB_ICON = '<circle cx="12" cy="12" r="9" stroke-linecap="round" stroke-linejoin="round"></circle>';
  const meta = (name, i) => META[name] || { color: FB[i % FB.length], bg: 'bg-slate-50', border: 'border-slate-200/60', text: 'text-slate-500', icon: FB_ICON };

  function renderCategories(data) {
    const cats = PPStore.spendingByCategory(data);
    const total = cats.reduce((s, c) => s + c.amount, 0);
    const C = 2 * Math.PI * 70;

    const svg = document.getElementById('category-donut-svg');
    if (svg) {
      svg.querySelectorAll('.donut-segment').forEach(el => el.remove());
      let cum = 0;
      cats.filter(c => c.amount > 0).forEach((c, i) => {
        const m = meta(c.name, i);
        const len = (c.pct / 100) * C;
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', '90'); circle.setAttribute('cy', '90'); circle.setAttribute('r', '70');
        circle.setAttribute('fill', 'transparent');
        circle.setAttribute('stroke', m.color);
        circle.setAttribute('stroke-width', '18');
        circle.setAttribute('stroke-linecap', 'round');
        circle.setAttribute('stroke-dasharray', `${len} ${C - len}`);
        circle.setAttribute('stroke-dashoffset', String(-cum));
        circle.setAttribute('class', 'donut-segment');
        svg.appendChild(circle);
        cum += len;
      });
    }
    
    const activeBudget = data.budgets[0];
    const activeExpenses = activeBudget ? data.expenses.filter(e => e.budgetId === activeBudget.id) : [];
    
    setText('category-total', PPFormat.money(total));
    setText('category-count', `${activeExpenses.length} item${activeExpenses.length === 1 ? '' : 's'}`);

    const legend = document.getElementById('category-legend');
    if (legend) {
      legend.innerHTML = cats.map((c, i) => {
        const m = meta(c.name, i); const zero = c.amount === 0;
        return `
          <div class="group flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 transition border border-transparent hover:border-slate-100 ${zero ? 'opacity-60' : ''}">
            <div class="flex items-center gap-2.5">
              <div class="w-7 h-7 rounded-lg ${m.bg} flex items-center justify-center text-sm">
                <svg class="w-4 h-4 ${m.text}" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">${m.icon}</svg>
              </div>
              <div>
                <div class="text-xs ${zero ? 'font-semibold text-slate-700' : 'font-bold text-slate-800'} flex items-center gap-1.5">
                  ${esc(c.name)}<span class="w-1.5 h-1.5 rounded-full" style="background:${m.color}"></span>
                </div>
                <span class="text-[11px] text-slate-400">${c.pct.toFixed(1)}%</span>
              </div>
            </div>
            <div class="text-right"><span class="text-xs ${zero ? 'font-medium text-slate-600' : 'font-bold text-slate-900'}">${PPFormat.money(c.amount)}</span></div>
          </div>`;
      }).join('');
    }
  }

  function renderRecent(data) {
    const host = document.getElementById('recent-expenses'); if (!host) return;
    const recent = PPStore.recentExpenses(data, 5);
    if (!recent.length) {
      host.innerHTML = `<div class="flex flex-col items-center justify-center py-6 text-center h-full"><p class="text-xs font-medium text-slate-500">No expenses yet. Add your first expense to see it here.</p></div>`;
      return;
    }
    const cats = PPStore.spendingByCategory(data);
    host.innerHTML = recent.map(e => {
      const idx = cats.findIndex(c => c.name === e.category);
      const m = meta(e.category || 'Uncategorized', idx < 0 ? 0 : idx);
      return `
        <div class="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 transition border border-transparent hover:border-slate-100">
          <div class="flex items-center gap-3.5">
            <div class="w-10 h-10 rounded-xl ${m.bg} ${m.border} ${m.text} flex items-center justify-center text-base shrink-0">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">${m.icon}</svg>
            </div>
            <div class="text-left">
              <p class="text-xs font-bold text-slate-800">${esc(e.name || e.category || 'Expense')}</p>
              <p class="text-[11px] font-medium text-slate-400">${PPFormat.date(e.date)}</p>
            </div>
          </div>
          <span class="text-sm font-extrabold text-slate-900">${PPFormat.money(e.amount)}</span>
        </div>`;
    }).join('');
  }

  function renderGoals(data) {
    const host = document.getElementById('goals-container'); if (!host) return;
    if (!data.goals.length) {
      host.innerHTML = `
        <div class="flex flex-col items-center justify-center py-6 text-center h-full">
          <p class="text-xs font-medium text-slate-500 mb-4">No goals yet. Set one to start saving toward something you want!</p>
          <button id="btn-first-goal" class="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition" type="button">Add a Goal →</button>
        </div>`;
      const b = document.getElementById('btn-first-goal');
      if (b) b.addEventListener('click', () => window.location.href = 'add.html#goal');
      return;
    }
    
    host.innerHTML = data.goals.map(g => {
      const pct = g.target ? Math.min((g.saved / g.target) * 100, 100) : 0;
      return `
        <div class="flex items-center justify-between gap-4 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 transition">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200/60 text-teal-600 flex items-center justify-center shrink-0">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" stroke-linecap="round" stroke-linejoin="round"></circle><circle cx="12" cy="12" r="5" stroke-linecap="round" stroke-linejoin="round"></circle><circle cx="12" cy="12" fill="currentColor" r="1.5"></circle></svg>
            </div>
            <div class="min-w-0">
              <p class="text-xs font-bold text-slate-800 truncate">${esc(g.name)}</p>
              <p class="text-[11px] text-slate-400">${PPFormat.money(g.saved)} of ${PPFormat.money(g.target)}</p>
            </div>
          </div>
          <div class="flex items-center gap-4 shrink-0">
            <div class="w-24">
              <div class="w-full bg-slate-100 rounded-full h-2 overflow-hidden"><div class="bg-teal-500 h-full rounded-full" style="width:${pct}%"></div></div>
              <p class="text-[10px] text-right text-slate-400 mt-1">${pct.toFixed(0)}%</p>
            </div>
            <div class="flex items-center gap-1">
              <button class="btn-edit-goal text-slate-400 hover:text-emerald-600 p-1 transition" data-id="${g.id}" data-name="${esc(g.name)}" data-target="${g.target}" title="Edit Goal">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke-linecap="round" stroke-linejoin="round"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke-linecap="round" stroke-linejoin="round"></path></svg>
              </button>
              <button class="btn-delete-goal text-slate-400 hover:text-rose-600 p-1 transition" data-id="${g.id}" data-name="${esc(g.name)}" data-saved="${g.saved}" title="Delete Goal">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" stroke-linecap="round" stroke-linejoin="round"></path></svg>
              </button>
            </div>
          </div>
        </div>`;
    }).join('');

    host.querySelectorAll('.btn-edit-goal').forEach(btn => {
      btn.addEventListener('click', () => {
        if (window.openEditGoalModal) {
          window.openEditGoalModal(btn.dataset.id, btn.dataset.name, btn.dataset.target);
        }
      });
    });

    host.querySelectorAll('.btn-delete-goal').forEach(btn => {
      btn.addEventListener('click', () => {
        const saved = Number(btn.dataset.saved);
        const msg = saved > 0 
          ? `Delete "${btn.dataset.name}"? The saved amount (${PPFormat.money(saved)}) will be refunded to your budget.` 
          : `Delete "${btn.dataset.name}"?`;
          
        if (confirm(msg)) {
          const d = PPStore.getData();
          PPStore.deleteGoal(d, btn.dataset.id);
          PPStore.saveData(d);
          window.location.reload();
        }
      });
    });
  }

  function renderTrend(data, totals) {
    const activeBudget = data.budgets[0];
    const lineEl = document.getElementById('trend-line');
    const areaEl = document.getElementById('trend-area');
    const dotsEl = document.getElementById('trend-dots');
    const yEl = document.getElementById('trend-y-axis');
    const xEl = document.getElementById('trend-x-axis');
    const tip = document.getElementById('trend-tooltip');

    if (!activeBudget) {
      if (lineEl) lineEl.setAttribute('d', '');
      if (areaEl) areaEl.setAttribute('d', '');
      if (dotsEl) dotsEl.innerHTML = '';
      if (yEl) yEl.innerHTML = '';
      if (xEl) xEl.innerHTML = '';
      if (tip) tip.style.display = 'none';
      return;
    }

    const activeExpenses = data.expenses.filter(e => e.budgetId === activeBudget.id);
    
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    const budgetStart = new Date(activeBudget.startDate || activeBudget.createdAt || today);
    budgetStart.setHours(0, 0, 0, 0);

    const diffTime = Math.abs(today - budgetStart);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;
    
    // Always show at least 7 days to allow for backdated expenses
    const daysToShow = Math.max(7, diffDays);

    const pts = [];
    for (let i = daysToShow - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      
      const spentUpToDate = activeExpenses
        .filter(e => (e.date || '') <= iso)
        .reduce((s, e) => s + Number(e.amount || 0), 0);
        
      // Calculate spent ON this specific day for the tooltip
      const spentOnDay = activeExpenses
        .filter(e => e.date === iso)
        .reduce((s, e) => s + Number(e.amount || 0), 0);

      pts.push({ 
        iso, 
        spentOnDay,
        remaining: Number(activeBudget.limit) - spentUpToDate 
      });
    }

    if (pts.length === 1) {
        pts.push({ ...pts[0] }); 
    }

    const values = pts.map(p => p.remaining);
    const maxR = Math.max(...values, Number(activeBudget.limit), 1);
    const minR = Math.min(...values, 0);
    const range = Math.max(maxR - minR, 1);
    const W = 500, H = 160, PAD_T = 12, PAD_B = 16, usable = H - PAD_T - PAD_B;

    const coords = pts.map((p, i) => ({
      ...p,
      x: 30 + (i / (pts.length - 1)) * (W - 60),
      y: PAD_T + (1 - (p.remaining - minR) / range) * usable,
    }));

    const line = coords.map((c, i) => (i ? `L ${c.x},${c.y}` : `M ${c.x},${c.y}`)).join(' ');
    const area = `${line} L ${coords[coords.length - 1].x},${H} L ${coords[0].x},${H} Z`;
    if (lineEl) lineEl.setAttribute('d', line);
    if (areaEl) areaEl.setAttribute('d', area);

    if (dotsEl) {
      // Render circles with cursor-pointer and data-index
      dotsEl.innerHTML = coords.map((c, i) => {
        return `<circle class="trend-dot cursor-pointer transition-all duration-200" data-index="${i}" cx="${c.x}" cy="${c.y}" r="4.5" fill="#15803d" stroke="#ffffff" stroke-width="2"></circle>`;
      }).join('');

      // Attach hover events
      const dots = dotsEl.querySelectorAll('.trend-dot');
      dots.forEach(dot => {
        dot.addEventListener('mouseenter', (e) => {
          const idx = parseInt(e.target.dataset.index);
          const c = coords[idx];
          
          e.target.setAttribute('r', '6');
          e.target.setAttribute('stroke-width', '3');

          if (tip) {
            tip.style.display = 'block';
            tip.style.left = ((c.x / W) * 100) + '%';
            tip.style.top = ((c.y / H) * 100) + '%';
            setText('trend-tooltip-date', shortDate(c.iso));
            setText('trend-tooltip-value', `${PPFormat.money(c.spentOnDay)} spent`);
          }
        });
        
        dot.addEventListener('mouseleave', (e) => {
          e.target.setAttribute('r', '4.5');
          e.target.setAttribute('stroke-width', '2');

          // Reset tooltip to the latest day
          if (tip) {
            const last = coords[coords.length - 1];
            tip.style.left = ((last.x / W) * 100) + '%';
            tip.style.top = ((last.y / H) * 100) + '%';
            setText('trend-tooltip-date', shortDate(last.iso));
            setText('trend-tooltip-value', `${PPFormat.money(last.spentOnDay)} spent`);
          }
        });
      });
    }

    if (yEl) yEl.innerHTML = [0,1,2,3,4].map(i => `<span>${Math.round(maxR - (range * i / 4))}</span>`).join('');

    if (xEl) {
      const labelIndices = [];
      if (coords.length <= 4) {
        for(let i=0; i<coords.length; i++) labelIndices.push(i);
      } else {
        labelIndices.push(0, Math.floor(coords.length/3), Math.floor(coords.length*2/3), coords.length-1);
      }
      const uniqueIndices = [...new Set(labelIndices)];

      xEl.innerHTML = uniqueIndices.map(i => {
        const p = coords[i]; 
        const last = i === coords.length - 1;
        return `<span class="absolute -translate-x-1/2 ${last ? 'font-bold text-brand-800' : ''}" style="left:${(p.x / W) * 100}%">${shortDate(p.iso)}</span>`;
      }).join('');
    }

    // Default tooltip
    if (tip) {
      tip.style.display = 'block';
      const last = coords[coords.length - 1];
      tip.style.left = ((last.x / W) * 100) + '%';
      tip.style.top = ((last.y / H) * 100) + '%';
      setText('trend-tooltip-date', shortDate(last.iso));
      setText('trend-tooltip-value', `${PPFormat.money(last.spentOnDay)} spent`);
    }
    
    setText('trend-forecast', `On track: ${PPFormat.money(Math.max(totals.remaining, 0))} left`);
  }

  function render(data, user) {
    const totals = PPStore.totals(data);
    const first = ((data.user && data.user.fullName) || user.username).split(' ')[0];
    setText('greeting', `${greeting()}, ${cap(first)}!`);
    if (data.budgets[0]) setText('budget-chip-label', `Budget from ${shortDate(data.budgets[0].startDate || data.budgets[0].createdAt)}`);

    setText('remaining', PPFormat.money(totals.remaining));
    const pctUsed = totals.totalBudget > 0 ? (totals.totalSpent / totals.totalBudget) * 100 : 0;
    setText('progress-text', `You've used ${Math.round(pctUsed)}% of your total allocation`);
    setText('progress-chip', `${pctUsed.toFixed(1)}% used`);
    const fill = document.getElementById('progress-fill');
    if (fill) fill.style.width = Math.max(0, Math.min(pctUsed, 100)) + '%';
    setText('cycle-budget', PPFormat.money(totals.totalBudget));
    setText('total-budget', PPFormat.money(totals.totalBudget));
    setText('total-spent', PPFormat.money(totals.totalSpent));
    
    const activeBudget = data.budgets[0];
    const activeExpenses = activeBudget ? data.expenses.filter(e => e.budgetId === activeBudget.id) : [];
    setText('total-spent-count', `${activeExpenses.length} expense${activeExpenses.length === 1 ? '' : 's'} logged`);
    
    setText('saved-to-goals', PPFormat.money(totals.totalSavedToGoals));
    setText('saved-to-goals-note', data.goals.length ? `${data.goals.length} goal${data.goals.length === 1 ? '' : 's'} in progress` : 'No contributions yet this cycle');

    renderCategories(data);
    renderRecent(data);
    renderGoals(data);
    renderTrend(data, totals);

    const cg = document.getElementById('btn-create-goal');
    if (cg) cg.addEventListener('click', () => window.location.href = 'add.html#goal');
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!PPStore.requireAuth('index.html')) return;
    const data = PPStore.getData();
    if (!data) return;
    render(data, PPStore.getUser());
  });
})();