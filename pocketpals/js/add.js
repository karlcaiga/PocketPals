(function () {
  const esc = PPFormat.escape;

  document.addEventListener('DOMContentLoaded', async () => {
    if (!PPStore.requireAuth('index.html')) return;
    const data = await PPStore.getData();
    if (!data) { PPUI.toast('Could not load your data. Please try again.', 'error'); return; }
    
    const tabs = document.querySelectorAll('.tab-btn');
    const contents = document.querySelectorAll('.tab-content');
    
    function activateTab(target) {
      tabs.forEach(t => {
        const isActive = t.dataset.target === target;
        t.className = isActive 
          ? 'tab-btn py-2 px-3 rounded-xl bg-brand-600 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm shadow-brand-600/30 transition-all'
          : 'tab-btn py-2 px-3 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all';
        t.setAttribute('aria-selected', isActive ? 'true' : 'false');
        t.tabIndex = isActive ? 0 : -1;
      });
      contents.forEach(c => {
        c.classList.toggle('hidden', c.id !== `tab-${target}`);
      });
    }
    
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activateTab(tab.dataset.target));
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
        activateTab(list[next].dataset.target);
        list[next].focus();
      });
    });

    let initialTab = 'expense';
    if (window.location.hash === '#goal') initialTab = 'goal';
    if (window.location.hash === '#save') initialTab = 'save';
    activateTab(initialTab);

    const dateInput = document.getElementById('ex-date');
    if (dateInput) dateInput.value = PPFormat.iso(new Date());
    
    // ADD EXPENSE
    document.getElementById('expense-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!data || !data.budgets || !data.budgets.length) {
        PPUI.toast('Create a budget first before adding expenses.', 'error');
        return;
      }
      await PPUI.withBusy(document.getElementById('btn-expense-submit'), 'Adding…', async () => {
        try {
          await PPStore.addExpense(data, {
            amount: document.getElementById('ex-amount').value,
            name: document.getElementById('ex-desc').value,
            category: document.getElementById('ex-category').value,
            date: document.getElementById('ex-date').value
          });
          PPUI.toast('Expense added!', 'success');
          setTimeout(() => window.location.href = 'dashboard.html', 600);
        } catch (err) {
          PPUI.toast(err.message, 'error');
        }
      });
    });

    // ADD GOAL
    document.getElementById('goal-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      await PPUI.withBusy(document.getElementById('btn-goal-submit'), 'Creating…', async () => {
        try {
          await PPStore.addGoal({
            name: document.getElementById('g-name').value,
            target: document.getElementById('g-target').value
          });
          PPUI.toast('Goal created!', 'success');
          setTimeout(() => window.location.href = 'dashboard.html', 600);
        } catch (err) {
          PPUI.toast(err.message, 'error');
        }
      });
    });

    // SAVE TO GOAL
    const goalSelect = document.getElementById('sg-goal');
    const saveForm = document.getElementById('save-form');
    const saveEmpty = document.getElementById('save-empty');
    const balanceDisplay = document.getElementById('sg-balance-display');

    if (data.goals.length === 0) {
      saveForm.classList.add('hidden');
      saveEmpty.classList.remove('hidden');
    } else {
      // Goal savings already reduce the active budget's limit on the server,
      // so the active budget's remaining balance is the true spendable amount.
      const spendable = PPStore.totals(data).remaining;

      balanceDisplay.innerHTML = `<strong class="text-emerald-700 font-bold">${PPFormat.money(spendable)}</strong>`;

      goalSelect.innerHTML = data.goals.map(g =>
        `<option value="${g.id}">${esc(g.name)} (${PPFormat.money(g.saved)} / ${PPFormat.money(g.target)})</option>`
      ).join('');
      
      saveForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!data.budgets || !data.budgets.length) {
          PPUI.toast('Create a budget first before saving to a goal.', 'error');
          return;
        }
        const amt = Number(document.getElementById('sg-amount').value);
        const goalId = goalSelect.value;

        if (!Number.isFinite(amt) || amt <= 0) {
          PPUI.toast('Enter an amount greater than zero.', 'error');
          return;
        }

        if (amt > spendable) {
          const over = amt - spendable;
          const proceed = await PPUI.confirm(`This transfer exceeds your spendable balance by ${PPFormat.money(over)}. Your budget will go negative. Continue?`);
          if (!proceed) return;
        }

        const activeBudgetId = data.budgets[0].id;
        await PPUI.withBusy(document.getElementById('btn-save-submit'), 'Saving…', async () => {
          try {
            await PPStore.saveToGoal({ goalId, amount: amt, budgetId: activeBudgetId });
            PPUI.toast('Funds saved to goal!', 'success');
            setTimeout(() => window.location.href = 'dashboard.html', 600);
          } catch (err) {
            PPUI.toast(err.message, 'error');
          }
        });
      });
    }
  });
})();