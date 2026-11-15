(function () {
  const META = {
    Food: { bg: 'bg-rose-50', border: 'border-rose-200/60', text: 'text-rose-500', svg: '<path d="M12 2v20M17 5v6a3 3 0 01-3 3v8M7 2v6a2 2 0 002 2h0a2 2 0 002-2V2" stroke-linecap="round" stroke-linejoin="round"></path>' },
    Transportation: { bg: 'bg-sky-50', border: 'border-sky-200/60', text: 'text-sky-500', svg: '<rect height="15" rx="2" stroke-linecap="round" stroke-linejoin="round" width="16" x="4" y="3"></rect><path d="M4 11h16M8 15h.01M16 15h.01M6 18v2M18 18v2" stroke-linecap="round" stroke-linejoin="round"></path>' },
    School: { bg: 'bg-amber-50', border: 'border-amber-200/60', text: 'text-amber-600', svg: '<path d="M12 14l9-5-9-5-9 5 9 5z" stroke-linecap="round" stroke-linejoin="round"></path><path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" stroke-linecap="round" stroke-linejoin="round"></path>' },
    Utilities: { bg: 'bg-teal-50', border: 'border-teal-200/60', text: 'text-teal-600', svg: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />' },
    Shopping: { bg: 'bg-purple-50', border: 'border-purple-200/60', text: 'text-purple-600', svg: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />' },
    Others: { bg: 'bg-slate-50', border: 'border-slate-200/60', text: 'text-slate-600', svg: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />' }
  };
  const meta = (name) => META[name] || META['Others'];

  document.addEventListener('DOMContentLoaded', () => {
    if (!PPStore.requireAuth('index.html')) return;
    const data = PPStore.getData();
    const totals = PPStore.totals(data);

    if (!data.expenses.length) {
      document.getElementById('stat-avg').textContent = '₱0.00';
      document.getElementById('stat-total').textContent = '0 Items';
      return;
    }

    // 1. Basic Stats
    const daysTracked = Math.max(1, Math.ceil((new Date() - new Date(data.budgets[0]?.startDate || new Date())) / (1000 * 60 * 60 * 24)));
    const avgDaily = totals.totalSpent / daysTracked;

    document.getElementById('stat-avg').textContent = PPFormat.money(avgDaily);
    document.getElementById('stat-total').textContent = `${data.expenses.length} Items`;

    // 2. Group by Day to find Peak
    const dailyTotals = {};
    data.expenses.forEach(e => {
      dailyTotals[e.date] = (dailyTotals[e.date] || 0) + Number(e.amount);
    });
    
    let peakDate = '', peakAmt = 0;
    Object.entries(dailyTotals).forEach(([date, amt]) => {
      if (amt > peakAmt) { peakAmt = amt; peakDate = date; }
    });

    if (peakDate) {
      const d = new Date(peakDate);
      const dateStr = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(d);
      document.getElementById('stat-highest-day').textContent = dateStr;
      document.getElementById('stat-highest-val').textContent = `${PPFormat.money(peakAmt)} logged`;
      
      document.getElementById('insight-peak').classList.remove('hidden');
      document.getElementById('insight-peak-title').textContent = `Peak spending occurred on ${dateStr}.`;
      document.getElementById('insight-peak-desc').textContent = `You spent ${PPFormat.money(peakAmt)} on ${dateStr}, your highest day of the period.`;
    }

    // 3. Top Category (Dynamic SVG and Colors)
    const cats = PPStore.spendingByCategory(data);
    const topCat = cats[0];
    if (topCat && topCat.amount > 0) {
      const m = meta(topCat.name);
      
      // Update the container background and border to use bg-white/90 for a formal look
      const iconContainer = document.getElementById('insight-cat-icon');
      iconContainer.className = `w-12 h-12 rounded-xl bg-white/90 border ${m.border} ${m.text} flex items-center justify-center flex-shrink-0 shadow-2xs`;
      
      // Inject the correct SVG
      iconContainer.innerHTML = `<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">${m.svg}</svg>`;

      document.getElementById('insight-category').classList.remove('hidden');
      document.getElementById('insight-cat-title').textContent = `You spend the most on ${topCat.name}.`;
      document.getElementById('insight-cat-desc').textContent = `${topCat.name} accounts for ${topCat.pct.toFixed(1)}% of your total logged expenses.`;
    }

    // 4. Runway / Pace
    if (totals.remaining > 0 && avgDaily > 0) {
      const daysLeft = Math.floor(totals.remaining / avgDaily);
      document.getElementById('insight-runway').classList.remove('hidden');
      document.getElementById('insight-runway-title').textContent = `Your remaining balance can last about ${daysLeft} days.`;
      document.getElementById('insight-runway-desc').textContent = `At your current pace of ${PPFormat.money(avgDaily)}/day, your remaining ${PPFormat.money(totals.remaining)} is projected to last ${daysLeft} days.`;
    }
  });
})();