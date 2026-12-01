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

    if (!inCycle.length) {
      document.getElementById('stat-avg').textContent = '₱0.00';
      document.getElementById('stat-total').textContent = '0 Items';
      return;
    }

    const selectedBudget = PPStore.resolveBudget(data);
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

    const cats = PPStore.spendingByCategory(data);
    const topCat = cats[0];
    if (topCat && topCat.amount > 0) {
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