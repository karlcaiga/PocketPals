(function () {
  const setText = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
  const esc = PPFormat.escape;
  const cap = PPFormat.capitalize;
  function greeting() {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  }
  function shortDate(iso) {
    const d = PPFormat.parseLocal(iso); if (!d) return '—';
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(d);
  }

  const meta = (name, i) => PPUI.categoryMeta(name, i);

  function renderCategories(data, budgetId) {
    const cats = PPStore.spendingByCategory(data, budgetId);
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
    
    const budgets = data.budgets || [];
    const activeBudget = budgets.find(b => b.id === budgetId) || budgets[0];
    const activeExpenses = activeBudget ? PPStore.expensesInCycle(data, activeBudget.id) : [];

    setText('category-total', PPFormat.money(total));
    setText('category-count', `${activeExpenses.length} item${activeExpenses.length === 1 ? '' : 's'}`);

    const legend = document.getElementById('category-legend');
    if (legend && !activeBudget) {
      legend.innerHTML = `<div class="flex flex-col items-center justify-center py-6 text-center h-full">
        <p class="text-xs font-medium text-slate-500">Start a budget to see your category breakdown.</p>
      </div>`;
      return;
    }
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
    if (!data.goals || !data.goals.length) {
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
      const pct = g.target ? Math.max((g.saved / g.target) * 100, 0) : 0;
      const barPct = Math.min(pct, 100);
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
              <div class="w-full bg-slate-100 rounded-full h-2 overflow-hidden"><div class="bg-teal-500 h-full rounded-full" style="width:${barPct}%"></div></div>
              <p class="text-[10px] text-right text-slate-400 mt-1">${pct.toFixed(0)}%</p>
            </div>
            <div class="flex items-center gap-1">
              <button class="btn-edit-goal text-slate-400 hover:text-emerald-600 p-1 transition" data-id="${g.id}" data-name="${esc(g.name)}" data-target="${g.target}" title="Edit Goal" aria-label="Edit goal ${esc(g.name)}" type="button">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke-linecap="round" stroke-linejoin="round"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke-linecap="round" stroke-linejoin="round"></path></svg>
              </button>
              <button class="btn-delete-goal text-slate-400 hover:text-rose-600 p-1 transition" data-id="${g.id}" data-name="${esc(g.name)}" data-saved="${g.saved}" title="Delete Goal" aria-label="Delete goal ${esc(g.name)}" type="button">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" stroke-linecap="round" stroke-linejoin="round"></path></svg>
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
      btn.addEventListener('click', async () => { 
        const saved = Number(btn.dataset.saved);
        const msg = saved > 0 
          ? `Delete "${btn.dataset.name}"? The saved amount (${PPFormat.money(saved)}) will be refunded to your budget.` 
          : `Delete "${btn.dataset.name}"?`;
          
        if (!(await PPUI.confirm(msg))) return;

        await PPUI.withBusy(btn, null, async () => {
          try {
            await PPStore.deleteGoal(btn.dataset.id);
            window.location.reload();
          } catch (err) {
            PPUI.toast(err.message, 'error');
          }
        });
      });
    });
  }

  function renderTrend(data, budgetId) {
    const activeBudget = data.budgets.find(b => b.id === budgetId) || data.budgets[0];
    const lineEl = document.getElementById('trend-line');
    const areaEl = document.getElementById('trend-area');
    const dotsEl = document.getElementById('trend-dots');
    const yEl = document.getElementById('trend-y-axis');
    const xEl = document.getElementById('trend-x-axis');
    const tip = document.getElementById('trend-tooltip');
    const svg = document.getElementById('trend-svg');

    // Tooltip only appears while a point is hovered, never on load.
    if (tip) tip.style.display = 'none';

    if (!activeBudget) {
      if (lineEl) lineEl.setAttribute('d', '');
      if (areaEl) areaEl.setAttribute('d', '');
      if (dotsEl) dotsEl.innerHTML = '';
      if (yEl) yEl.innerHTML = '';
      if (xEl) xEl.innerHTML = '';
      if (tip) tip.style.display = 'none';
      return;
    }

    const activeExpenses = PPStore.expensesInCycle(data, activeBudget.id);
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Start the trend on the day this budget was created. For budgets that have
    // been open longer than the readable window, cap to the most recent days.
    const MAX_DAYS = 31;
    const MS_PER_DAY = 1000 * 60 * 60 * 24;
    const parsedStart = PPFormat.parseLocal(activeBudget.startDate);
    let windowStart;
    if (parsedStart && !isNaN(parsedStart.getTime()) && parsedStart <= today) {
      windowStart = new Date(parsedStart);
      const spanDays = Math.round((today - windowStart) / MS_PER_DAY) + 1;
      if (spanDays > MAX_DAYS) {
        windowStart = new Date(today);
        windowStart.setDate(today.getDate() - (MAX_DAYS - 1));
      }
    } else {
      // Fall back to a 7-day window when the start date is missing or invalid.
      windowStart = new Date(today);
      windowStart.setDate(today.getDate() - 6);
    }
    windowStart.setHours(0, 0, 0, 0);

    const pts = [];
    for (let d = new Date(windowStart); d <= today; d.setDate(d.getDate() + 1)) {
      const iso = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      
      const spentUpToDate = activeExpenses
        .filter(e => (e.date || '') <= iso)
        .reduce((s, e) => s + Number(e.amount || 0), 0);
        
      const spentOnDay = activeExpenses
        .filter(e => e.date === iso)
        .reduce((s, e) => s + Number(e.amount || 0), 0);

      pts.push({ 
        iso, 
        spentOnDay,
        remaining: Number(activeBudget.limit) - spentUpToDate 
      });
    }

    // Plot daily spending: zero sits on the baseline and the biggest day sets
    // the top of the scale, so the line and the axis labels share one scale.
    const spends = pts.map(p => p.spentOnDay);
    const maxSpend = Math.max(...spends, 1);
    const range = Math.max(maxSpend, 1);
    const W = 500, H = 160;

    const coords = pts.map((p, i) => ({
      ...p,
      // A budget created today yields a single point: centre it so it does not
      // collapse against the left edge of the chart.
      x: pts.length === 1 ? W / 2 : 30 + (i / (pts.length - 1)) * (W - 60),
      y: (1 - p.spentOnDay / range) * H,
    }));

    let line, area;
    if (coords.length === 1) {
      // A single day has no line segment, so draw a flat level across the plot
      // to make the current amount visible instead of a lone dot.
      const c = coords[0];
      c.y = Math.min(c.y, H - 1);
      line = `M 30,${c.y} L ${W - 30},${c.y}`;
      area = `M 30,${H} L 30,${c.y} L ${W - 30},${c.y} L ${W - 30},${H} Z`;
    } else {
      line = coords.map((c, i) => (i ? `L ${c.x},${c.y}` : `M ${c.x},${c.y}`)).join(' ');
      area = `${line} L ${coords[coords.length - 1].x},${H} L ${coords[0].x},${H} Z`;
    }
    if (lineEl) lineEl.setAttribute('d', line);
    if (areaEl) areaEl.setAttribute('d', area);

    // Show a hint when the selected period has no spending to plot.
    const emptyEl = document.getElementById('trend-empty');
    if (emptyEl) emptyEl.classList.toggle('hidden', spends.some(s => s > 0));

    if (dotsEl) {
      dotsEl.innerHTML = coords.map((c, i) => {
        return `<circle class="trend-dot cursor-pointer transition-all duration-200" data-index="${i}" cx="${c.x}" cy="${c.y}" r="4.5" fill="#15803d" stroke="#ffffff" stroke-width="2"></circle>`;
      }).join('');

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
            // The plot SVG is shorter than the padded container (the x-axis
            // strip sits below it), so anchor to the SVG's real height. This
            // keeps the callout above the point even when spend is zero.
            const plotH = svg ? svg.getBoundingClientRect().height : H;
            tip.style.top = ((c.y / H) * plotH - 6) + 'px';
            setText('trend-tooltip-date', shortDate(c.iso));
            setText('trend-tooltip-value', `${PPFormat.money(c.spentOnDay)} spent`);
          }
        });
        
        dot.addEventListener('mouseleave', (e) => {
          e.target.setAttribute('r', '4.5');
          e.target.setAttribute('stroke-width', '2');

          if (tip) tip.style.display = 'none';
        });
      });
    }

    if (yEl) yEl.innerHTML = [0,1,2,3,4].map(i => `<span>${Math.round(maxSpend - (range * i / 4))}</span>`).join('');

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

    // Calculate specific totals for this budget for the forecast
    const budgetTotals = PPStore.totals(data, activeBudget.id);
    setText('trend-forecast', `On track: ${PPFormat.money(Math.max(budgetTotals.remaining, 0))} left`);
  }

  function showNoBudgetState() {
    const banner = document.getElementById('no-budget-banner');
    if (banner) banner.classList.remove('hidden');

    const btn = document.getElementById('btn-create-first-budget');
    if (!btn || btn.dataset.bound === 'true') return;
    btn.dataset.bound = 'true';
    btn.addEventListener('click', () => {
      document.dispatchEvent(new CustomEvent('pp:open-budget'));
    });
  }

  function renderBudgetPicker(budgets, activeBudget) {
    const label = document.getElementById('budget-chip-label');
    const picker = document.getElementById('budget-chip-picker');
    const select = document.getElementById('budget-chip-select');
    if (!select || !picker || !label) return;

    if (!activeBudget) {
      label.textContent = 'No budget yet';
      label.classList.remove('hidden');
      picker.classList.add('hidden');
      picker.classList.remove('flex');
      return;
    }

    select.innerHTML = budgets.map((b) =>
      `<option value="${b.id}" style="color:#0f172a;background:#ffffff">${esc(b.name)}</option>`
    ).join('');
    select.value = String(activeBudget.id);
    select.disabled = budgets.length < 2;

    label.classList.add('hidden');
    picker.classList.remove('hidden');
    picker.classList.add('flex');

    if (!select.dataset.bound) {
      select.dataset.bound = 'true';
      select.addEventListener('change', () => {
        const id = Number(select.value);
        if (!id) return;
        PPStore.setSelectedBudgetId(id);
        window.location.href = `dashboard.html?budget=${encodeURIComponent(id)}`;
      });
    }
  }

  function render(data, user) {
    const budgets = data.budgets || [];
    const activeBudget = PPStore.resolveBudget(data);
    const totals = PPStore.totals(data); // Selected budget totals

    const displayName = (data.user && data.user.full_name) || (user && user.username) || '';
    const first = displayName.split(' ')[0];
    setText('greeting', `${greeting()}, ${cap(first)}!`);

    renderBudgetPicker(budgets, activeBudget);
    if (!activeBudget) showNoBudgetState();

    setText('remaining', PPFormat.money(totals.remaining));
    const pctUsed = totals.totalBudget > 0 ? (totals.totalSpent / totals.totalBudget) * 100 : 0;
    setText('progress-text', `You've used ${Math.round(pctUsed)}% of your total allocation`);
    setText('progress-chip', pctUsed > 100 ? 'Over budget' : `${Math.max(pctUsed, 0).toFixed(1)}% used`);
    const fill = document.getElementById('progress-fill');
    if (fill) fill.style.width = Math.max(0, Math.min(pctUsed, 100)) + '%';
    setText('cycle-budget', PPFormat.money(totals.totalBudget));
    setText('total-budget', PPFormat.money(totals.totalBudget));
    setText('total-spent', PPFormat.money(totals.totalSpent));
    
    const activeExpenses = activeBudget ? PPStore.expensesInCycle(data, activeBudget.id) : [];
    setText('total-spent-count', `${activeExpenses.length} expense${activeExpenses.length === 1 ? '' : 's'} logged`);
    
    setText('saved-to-goals', PPFormat.money(totals.totalSavedToGoals));
    const scopedGoalCount = new Set(
      (data.goalContributions || [])
        .filter(c => activeBudget && c.budgetId === activeBudget.id)
        .map(c => c.goalId)
    ).size;
    setText('saved-to-goals-note', scopedGoalCount
      ? `${scopedGoalCount} goal${scopedGoalCount === 1 ? '' : 's'} funded from this budget`
      : 'No goal contributions from this budget');

    // Populate dropdown filters
    const catFilter = document.getElementById('filter-category-budget');
    const trendFilter = document.getElementById('filter-trend-budget');
    
    if (catFilter && trendFilter && budgets.length) {
      const options = data.budgets.map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join('');
      catFilter.innerHTML = options;
      trendFilter.innerHTML = options;
      
      // Default to active budget
      if (activeBudget) {
        catFilter.value = activeBudget.id;
        trendFilter.value = activeBudget.id;
      }

      catFilter.addEventListener('change', (e) => renderCategories(data, Number(e.target.value)));
      trendFilter.addEventListener('change', (e) => renderTrend(data, Number(e.target.value)));
    }

    renderCategories(data, activeBudget ? activeBudget.id : null);
    renderRecent(data);
    renderGoals(data);
    renderTrend(data, activeBudget ? activeBudget.id : null);

    const cg = document.getElementById('btn-create-goal');
    if (cg) cg.addEventListener('click', () => window.location.href = 'add.html#goal');
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (!PPStore.requireAuth('index.html')) return;
    const data = await PPStore.getData();
    if (!data) { PPUI.toast('Could not load your dashboard. Please try again.', 'error'); return; }
    render(data, PPStore.getUser());
  });
})();