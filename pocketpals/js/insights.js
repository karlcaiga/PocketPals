(function () {
  const meta = (name) => PPUI.categoryMeta(name);

  document.addEventListener('DOMContentLoaded', async () => {
    if (!PPStore.requireAuth('index.html')) return;
    const data = await PPStore.getData();
    if (!data) {
      PPUI.toast('Could not load your insights. Please try again.', 'error');
      return;
    }
    const totals = PPStore.totals(data);
    const inCycle = PPStore.expensesInCycle(data);
    const selectedBudget = PPStore.resolveBudget(data);
    const cats = PPStore.spendingByCategory(data);
    const topCat = cats.find(c => c.amount > 0) || null;

    // The saving tip leans on what the user is doing right now and always falls
    // back to a rotating PocketPals feature tip, so it stays useful to everyone.
    const evergreenTips = [
      'Record expenses as they happen — your remaining balance updates instantly.',
      'Mistyped an entry? Edit it from the Log page and your totals and charts recalculate automatically.',
      'Switch budgets from the dashboard dropdown to compare cycles and see where your money goes.',
      'Export your log as CSV or JSON anytime for a backup or a quick report.',
      'Tag every expense with a category to get a clearer dashboard breakdown.',
      'Check Insights regularly to spot your peak spending days and top categories.'
    ];

    function chooseTip() {
      const goals = data.goals || [];
      if (!goals.length) {
        return 'Create a savings goal and PocketPals will track how close you are — contributions come straight out of your available budget so your numbers stay accurate.';
      }
      if (totals.remaining < 0) {
        return "You've spent more than this budget allows. Log or edit each expense as it happens so your remaining balance and charts stay accurate.";
      }
      if (!inCycle.length) {
        return 'Add your first expense for this budget to unlock your category breakdown, daily trend, and personalised insights.';
      }
      if (totals.totalSavedToGoals > 0) {
        return `You've moved ${PPFormat.money(totals.totalSavedToGoals)} into goals from this budget. Contributions also reduce your spendable balance, so plan for them when budgeting.`;
      }
      if (topCat) {
        return `${topCat.name} makes up ${topCat.pct.toFixed(1)}% of your spending this period. A small weekly cap for it can keep it from creeping up.`;
      }
      return evergreenTips[Math.floor(Date.now() / 86400000) % evergreenTips.length];
    }

    const tipDesc = document.getElementById('insight-tip-desc');
    if (tipDesc) tipDesc.textContent = chooseTip();

    if (!inCycle.length) {
      document.getElementById('stat-avg').textContent = '₱0.00';
      document.getElementById('stat-total').textContent = '0 Items';
      return;
    }

    const startDate = PPFormat.parseLocal(selectedBudget && selectedBudget.startDate) || new Date();
    const daysTracked = Math.max(1, Math.ceil((new Date() - startDate) / (1000 * 60 * 60 * 24)));
    const avgDaily = totals.totalSpent / daysTracked;

    document.getElementById('stat-avg').textContent = PPFormat.money(avgDaily);
    document.getElementById('stat-total').textContent = `${inCycle.length} Items`;

    const dailyTotals = {};
    inCycle.forEach(e => {
      dailyTotals[e.date] = (dailyTotals[e.date] || 0) + Number(e.amount);
    });
    
    let peakDate = '', peakAmt = 0;
    Object.entries(dailyTotals).forEach(([date, amt]) => {
      if (amt > peakAmt) { peakAmt = amt; peakDate = date; }
    });

    const peakDateObj = PPFormat.parseLocal(peakDate);
    if (peakDateObj) {
      const dateStr = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(peakDateObj);
      document.getElementById('stat-highest-day').textContent = dateStr;
      document.getElementById('stat-highest-val').textContent = `${PPFormat.money(peakAmt)} logged`;
      
      document.getElementById('insight-peak').classList.remove('hidden');
      document.getElementById('insight-peak-title').textContent = `Peak spending occurred on ${dateStr}.`;
      document.getElementById('insight-peak-desc').textContent = `You spent ${PPFormat.money(peakAmt)} on ${dateStr}, your highest day of the period.`;
    }

    if (topCat) {
      const m = meta(topCat.name);
      const iconContainer = document.getElementById('insight-cat-icon');
      iconContainer.className = `w-12 h-12 rounded-xl bg-white/90 border ${m.border} ${m.text} flex items-center justify-center flex-shrink-0 shadow-2xs`;
      iconContainer.innerHTML = `<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">${m.icon}</svg>`;

      document.getElementById('insight-category').classList.remove('hidden');
      document.getElementById('insight-cat-title').textContent = `You spend the most on ${topCat.name}.`;
      document.getElementById('insight-cat-desc').textContent = `${topCat.name} accounts for ${topCat.pct.toFixed(1)}% of your total logged expenses.`;
    }

    if (totals.remaining > 0 && avgDaily > 0) {
      const daysLeft = Math.floor(totals.remaining / avgDaily);
      document.getElementById('insight-runway').classList.remove('hidden');
      document.getElementById('insight-runway-title').textContent = `Your remaining balance can last about ${daysLeft} days.`;
      document.getElementById('insight-runway-desc').textContent = `At your current pace of ${PPFormat.money(avgDaily)}/day, your remaining ${PPFormat.money(totals.remaining)} is projected to last ${daysLeft} days.`;
    }
  });
})();