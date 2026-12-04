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

    const createGoalFirst = document.getElementById('btn-create-goal-first');
    if (createGoalFirst) {
      createGoalFirst.addEventListener('click', () => {
        activateTab('goal');
        const goalTab = document.getElementById('tab-btn-goal');
        if (goalTab) goalTab.focus();
      });
    }

    const dateInput = document.getElementById('ex-date');
    const todayIso = PPFormat.iso(new Date());
    const selectedBudget = PPStore.resolveBudget(data);
    const activeStart = selectedBudget ? selectedBudget.startDate : '';
    if (dateInput) {
      dateInput.value = todayIso;
      dateInput.max = todayIso;
      if (/^\d{4}-\d{2}-\d{2}$/.test(activeStart || '')) dateInput.min = activeStart;
    }

    // Spendable balance for the selected budget (already excludes money moved
    // to goals). Shown under the amount and used to warn before an overspend.
    const spendable = PPStore.totals(data).remaining;
    const amountInput = document.getElementById('ex-amount');
    const balanceHint = document.getElementById('ex-balance-hint');
    const spendableLabel = PPFormat.money(spendable);

    function refreshBalanceHint() {
      if (!balanceHint || !amountInput) return;
      const amt = Number(amountInput.value);
      const over = Number.isFinite(amt) && amt - spendable > 0.005;
      balanceHint.classList.toggle('text-rose-600', over);
      balanceHint.classList.toggle('text-slate-500', !over);
      balanceHint.textContent = over
        ? `This is ${PPFormat.money(amt - spendable)} over your remaining spendable balance (${spendableLabel}).`
        : `Remaining spendable balance: ${spendableLabel}`;
    }
    if (amountInput) {
      amountInput.addEventListener('input', refreshBalanceHint);
      refreshBalanceHint();
    }
    
    // ADD EXPENSE
    document.getElementById('expense-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!data || !data.budgets || !data.budgets.length) {
        PPUI.toast('Create a budget first before adding expenses.', 'error');
        return;
      }

      const date = dateInput ? dateInput.value : '';
      if (date > PPFormat.iso(new Date())) {
        PPUI.toast('Expense date cannot be in the future.', 'error');
        return;
      }
      if (activeStart && /^\d{4}-\d{2}-\d{2}$/.test(activeStart) && date < activeStart) {
        PPUI.toast(`Expense date cannot be before your budget start date (${PPFormat.date(activeStart)}).`, 'error');
        return;
      }

      const amount = Number(amountInput ? amountInput.value : '');
      if (!Number.isFinite(amount) || amount <= 0) {
        PPUI.toast('Enter an amount greater than zero.', 'error');
        if (amountInput) amountInput.focus();
        return;
      }

      // Warn before recording an overspend. The user may still proceed, keeping
      // the existing negative-balance behaviour intentional rather than accidental.
      if (amount - spendable > 0.005) {
        const proceed = await PPUI.confirm(
          `This expense is ${PPFormat.money(amount - spendable)} more than your remaining spendable balance (${spendableLabel}). Do you still want to add it?`
        );
        if (!proceed) {
          if (amountInput) amountInput.focus();
          return;
        }
      }

      await PPUI.withBusy(document.getElementById('btn-expense-submit'), 'Adding…', async () => {
        try {
          await PPStore.addExpense(data, {
            amount,
            name: document.getElementById('ex-desc').value,
            category: document.getElementById('ex-category').value,
            date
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

        const selectedGoal = data.goals.find(g => String(g.id) === String(goalId));
        if (!selectedGoal) {
          PPUI.toast('Choose a goal to save toward.', 'error');
          return;
        }

        const leftToSave = Number(selectedGoal.target) - Number(selectedGoal.saved);
        if (amt - leftToSave > 0.005) {
          PPUI.toast(`That is more than what is left to save for ${selectedGoal.name} (${PPFormat.money(Math.max(leftToSave, 0))}).`, 'error');
          return;
        }

        if (amt - spendable > 0.005) {
          PPUI.toast(`That is more than your remaining budget (${PPFormat.money(Math.max(spendable, 0))}).`, 'error');
          return;
        }

        const activeBudgetId = selectedBudget ? selectedBudget.id : null;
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