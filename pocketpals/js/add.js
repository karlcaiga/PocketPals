(function () {
  document.addEventListener('DOMContentLoaded', () => {
    if (!PPStore.requireAuth('index.html')) return;
    const data = PPStore.getData();
    
    // 1. Tab Switching Logic
    const tabs = document.querySelectorAll('.tab-btn');
    const contents = document.querySelectorAll('.tab-content');
    
    function activateTab(target) {
      tabs.forEach(t => {
        const isActive = t.dataset.target === target;
        t.className = isActive 
          ? 'tab-btn py-2 px-3 rounded-xl bg-brand-600 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm shadow-brand-600/30 transition-all'
          : 'tab-btn py-2 px-3 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all';
      });
      contents.forEach(c => {
        c.classList.toggle('hidden', c.id !== `tab-${target}`);
      });
    }
    
    tabs.forEach(t => t.addEventListener('click', () => activateTab(t.dataset.target)));

    // Check URL hash for direct navigation, default to expense
    let initialTab = 'expense';
    if (window.location.hash === '#goal') initialTab = 'goal';
    if (window.location.hash === '#save') initialTab = 'save';
    activateTab(initialTab);

    // 2. Setup Add Expense
    const dateInput = document.getElementById('ex-date');
    if (dateInput) dateInput.value = new Date().toISOString().slice(0, 10);
    
    document.getElementById('expense-form').addEventListener('submit', (e) => {
      e.preventDefault();
      PPStore.addExpense(data, {
        amount: document.getElementById('ex-amount').value,
        name: document.getElementById('ex-desc').value,
        category: document.getElementById('ex-category').value,
        date: document.getElementById('ex-date').value
      });
      PPStore.saveData(data);
      PPUI.toast('Expense added!', 'success');
      setTimeout(() => window.location.href = 'dashboard.html', 600);
    });

    // 3. Setup Add Goal
    document.getElementById('goal-form').addEventListener('submit', (e) => {
      e.preventDefault();
      PPStore.addGoal(data, {
        name: document.getElementById('g-name').value,
        target: document.getElementById('g-target').value
      });
      PPStore.saveData(data);
      PPUI.toast('Goal created!', 'success');
      setTimeout(() => window.location.href = 'dashboard.html', 600);
    });

    // 4. Setup Save to Goal
    const goalSelect = document.getElementById('sg-goal');
    const saveForm = document.getElementById('save-form');
    const saveEmpty = document.getElementById('save-empty');
    const balanceDisplay = document.getElementById('sg-balance-display');

    if (data.goals.length === 0) {
      saveForm.classList.add('hidden');
      saveEmpty.classList.remove('hidden');
    } else {
      const totalBudget = data.budgets.reduce((s, b) => s + Number(b.limit), 0);
      const totalSpent = data.expenses.reduce((s, e) => s + Number(e.amount), 0);
      const totalGoalSaves = data.goals.reduce((s, g) => s + Number(g.saved), 0);
      const spendable = totalBudget - totalSpent - totalGoalSaves;
      
      // Updated to only show the amount
      balanceDisplay.innerHTML = `<strong class="text-emerald-700 font-bold">${PPFormat.money(spendable)}</strong>`;
      
      goalSelect.innerHTML = data.goals.map(g => 
        `<option value="${g.id}">${g.name} (${PPFormat.money(g.saved)} / ${PPFormat.money(g.target)})</option>`
      ).join('');
      
      saveForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const amt = Number(document.getElementById('sg-amount').value);
        const goalId = goalSelect.value;
        
        // Warn and allow negative logic
        if (amt > spendable) {
          const over = amt - spendable;
          if (!confirm(`Warning: This transfer exceeds your spendable balance by ${PPFormat.money(over)}. Your budget will go negative. Continue?`)) {
            return;
          }
        }
        
        const activeBudgetId = data.budgets.length ? data.budgets[0].id : null;
        PPStore.saveToGoal(data, { goalId, amount: amt, budgetId: activeBudgetId });
        PPStore.saveData(data);
        PPUI.toast('Funds saved to goal!', 'success');
        setTimeout(() => window.location.href = 'dashboard.html', 600);
      });
    }
  });
})();