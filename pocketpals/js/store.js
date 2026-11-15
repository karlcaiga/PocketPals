(function () {
  const PREFIX = 'pocketpals_v1:';
  const USER_KEY = 'pocketpals_user_v1';
  const DEFAULT_CATEGORIES = ['Food', 'Transportation', 'School', 'Utilities', 'Shopping', 'Others'];

  const nowISO = () => new Date().toISOString();
  const todayISO = () => new Date().toISOString().slice(0, 10);
  const uid = (p) => p + '_' + Math.random().toString(36).slice(2, 10);
  const key = (u) => PREFIX + u;

  function emptyData() {
    return { settings: { currency: 'PHP', dateFormat: 'M/D/Y', categories: [...DEFAULT_CATEGORIES] },
             budgets: [], expenses: [], goals: [], trash: [] };
  }
  
  function demoData() {
    const budgetId = uid('b'), d = todayISO();
    return {
      settings: { currency: 'PHP', dateFormat: 'M/D/Y', categories: [...DEFAULT_CATEGORIES] },
      budgets: [{ id: budgetId, name: 'General', limit: 1000, startDate: d, createdAt: nowISO() }],
      expenses: [
        { id: uid('e'), budgetId, category: 'Food', name: 'Food', amount: 115, date: d, createdAt: nowISO() },
        { id: uid('e'), budgetId, category: 'Transportation', name: 'Transportation', amount: 100, date: d, createdAt: nowISO() },
      ],
      goals: [], trash: [],
    };
  }

  function purgeTrash(data) {
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    data.trash = (data.trash || []).filter(t => new Date(t.deletedAt).getTime() > cutoff);
    return data;
  }

  function loadFor(u) {
    try { const raw = localStorage.getItem(key(u)); return raw ? purgeTrash(JSON.parse(raw)) : null; }
    catch (e) { return null; }
  }
  function saveFor(u, d) { localStorage.setItem(key(u), JSON.stringify(d)); }

  const getUser = () => { try { const r = localStorage.getItem(USER_KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; } };
  const setUser = (u) => localStorage.setItem(USER_KEY, JSON.stringify(u));
  const clearUser = () => localStorage.removeItem(USER_KEY);

  function login(username) {
    let data = loadFor(username);
    if (!data) { data = demoData(); data.user = { username, fullName: 'Batman' }; saveFor(username, data); }
    setUser({ username, loggedInAt: nowISO() });
    return data;
  }
  function register({ fullName, email, username }) {
    const data = emptyData();
    data.user = { fullName, email, username };
    saveFor(username, data);
    setUser({ username, loggedInAt: nowISO() });
    return data;
  }
  function logout() { clearUser(); }
  function getData() { const u = getUser(); return u ? loadFor(u.username) : null; }
  function saveData(d) { const u = getUser(); if (u) saveFor(u.username, d); }
  function requireAuth(redirectTo) {
    if (!getUser()) { window.location.href = redirectTo || 'index.html'; return false; }
    return true;
  }

  // --- UPDATED: Only calculate totals for the CURRENT active budget ---
  function totals(data) {
    const activeBudget = data.budgets[0];
    if (!activeBudget) return { totalBudget: 0, totalSpent: 0, remaining: 0, totalSavedToGoals: 0 };
    
    const totalBudget = Number(activeBudget.limit || 0);
    const totalSpent = data.expenses
      .filter(e => e.budgetId === activeBudget.id)
      .reduce((s, e) => s + Number(e.amount || 0), 0);
      
    const totalSavedToGoals = data.goals.reduce((s, g) => s + Number(g.saved || 0), 0);
    
    return { totalBudget, totalSpent, remaining: totalBudget - totalSpent, totalSavedToGoals };
  }

  // --- UPDATED: Only show categories for the CURRENT active budget ---
  function spendingByCategory(data) {
    const map = {};
    (data.settings.categories || []).forEach(c => { map[c] = 0; });
    
    const activeBudget = data.budgets[0];
    const activeExpenses = activeBudget ? data.expenses.filter(e => e.budgetId === activeBudget.id) : data.expenses;
    
    activeExpenses.forEach(e => {
      const c = e.category || 'Uncategorized';
      map[c] = (map[c] || 0) + Number(e.amount || 0);
    });
    
    const total = Object.values(map).reduce((s, v) => s + v, 0);
    return Object.entries(map).map(([name, amount]) => ({
      name, amount, pct: total ? (amount / total) * 100 : 0,
    })).sort((a, b) => b.amount - a.amount);
  }

  // --- UPDATED: Only show recent expenses for the CURRENT active budget ---
  function recentExpenses(data, n = 5) {
    const activeBudget = data.budgets[0];
    const activeExpenses = activeBudget ? data.expenses.filter(e => e.budgetId === activeBudget.id) : data.expenses;
    return [...activeExpenses].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, n);
  }

  function addExpense(data, { amount, category, name, date }) {
    const budget = data.budgets[0]; 
    data.expenses.push({
      id: uid('e'), budgetId: budget ? budget.id : null, category, name: name || category,
      amount: Number(amount), date, createdAt: nowISO()
    });
    return data;
  }
  function addGoal(data, { name, target, targetDate }) {
    data.goals.push({
      id: uid('g'), name, target: Number(target), targetDate: targetDate || '',
      saved: 0, createdAt: nowISO()
    });
    return data;
  }
  function saveToGoal(data, { goalId, amount, budgetId }) {
    const goal = data.goals.find(g => g.id === goalId);
    const budget = data.budgets.find(b => b.id === budgetId);
    if (!goal || !budget) return data;
    const amt = Number(amount);
    goal.saved = (goal.saved || 0) + amt;
    budget.limit = Number(budget.limit) - amt; 
    return data;
  }
  function addBudget(data, { name, limit, startDate, endDate }) {
    data.budgets = [{ 
      id: uid('b'), name: name || 'New Budget', limit: Number(limit),
      startDate: startDate || todayISO(), endDate: endDate || '', createdAt: nowISO()
    }];
    return data;
  }

  function moveToTrash(data, { id, type }) {
    if (type === 'expense') {
      const idx = data.expenses.findIndex(e => e.id === id);
      if (idx > -1) {
        const [item] = data.expenses.splice(idx, 1);
        item.deletedAt = nowISO();
        data.trash.push({ ...item, type: 'expense' });
      }
    }
    return data;
  }

  function restoreFromTrash(data, trashId) {
    const idx = data.trash.findIndex(t => t.id === trashId);
    if (idx > -1) {
      const [item] = data.trash.splice(idx, 1);
      delete item.deletedAt;
      if (item.type === 'expense') data.expenses.push(item);
      if (item.type === 'goal') data.goals.push(item);
    }
    return data;
  }

  function deletePermanently(data, trashId) {
    data.trash = data.trash.filter(t => t.id !== trashId);
    return data;
  }

  function updateProfile(data, { fullName, email }) {
    if (!data.user) data.user = {};
    if (fullName) data.user.fullName = fullName;
    if (email) data.user.email = email;
    return data;
  }

  function deleteGoal(data, id) {
    const idx = data.goals.findIndex(g => g.id === id);
    if (idx > -1) {
      const [item] = data.goals.splice(idx, 1);
      if (data.budgets.length > 0 && item.saved > 0) {
        data.budgets[0].limit = Number(data.budgets[0].limit) + Number(item.saved);
      }
      item.deletedAt = nowISO();
      data.trash.push({ ...item, type: 'goal' });
    }
    return data;
  }

  function updateGoal(data, id, { name, target }) {
    const goal = data.goals.find(g => g.id === id);
    if (goal) {
      if (name) goal.name = name;
      if (target) goal.target = Number(target);
    }
    return data;
  }

  window.PPStore = {
    DEFAULT_CATEGORIES, getUser, setUser, clearUser,
    login, register, logout, getData, saveData, requireAuth,
    totals, spendingByCategory, recentExpenses,
    addExpense, addGoal, saveToGoal, addBudget,
    moveToTrash, restoreFromTrash, deletePermanently, updateProfile,
    deleteGoal, updateGoal
  };
})();