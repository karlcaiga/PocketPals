(function () {
  const TOKEN_KEY = 'pocketpals_token';
  const USER_KEY = 'pocketpals_user';
  const API_URL = 'http://127.0.0.1:3000/api'; 

  const getUser = () => { try { const r = localStorage.getItem(USER_KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; } };
  const getToken = () => localStorage.getItem(TOKEN_KEY);
  const setUser = (u) => localStorage.setItem(USER_KEY, JSON.stringify(u));
  
  function logout() { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); }

  function isTokenExpired(token) {
    try {
      const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + (4 - (base64.length % 4)) % 4, '=');
      const payload = JSON.parse(atob(padded));
      return typeof payload.exp === 'number' ? payload.exp * 1000 <= Date.now() : false;
    } catch (e) {
      return true;
    }
  }

  function clearSessionAndRedirect() {
    logout();
    if (!/index\.html$/.test(window.location.pathname)) window.location.href = 'index.html';
  }

  function requireAuth(redirectTo) {
    const token = getToken();
    if (!token || !getUser() || isTokenExpired(token)) {
      logout();
      window.location.href = redirectTo || 'index.html';
      return false;
    }
    return true;
  }

  async function getData() {
    const token = getToken();
    if (!token) { clearSessionAndRedirect(); return null; }
    try {
      const response = await fetch(`${API_URL}/data`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (response.status === 401) { clearSessionAndRedirect(); return null; }
      if (!response.ok) throw new Error('Failed to fetch data');
      const data = await response.json();
      return {
        budgets: data.budgets.map(b => ({ id: b.id, name: b.name, limit: Number(b.amount_limit), startDate: PPFormat.iso(b.start_date) })),
        expenses: data.expenses.map(e => ({ 
          id: e.id, 
          budgetId: e.budget_id, 
          category: e.category, 
          name: e.description, 
          amount: Number(e.amount), 
          date: PPFormat.iso(e.expense_date) 
        })),
        goals: data.goals.map(g => ({ id: g.id, name: g.name, target: Number(g.target_amount), saved: Number(g.saved_amount) })),
        trash: data.trash.map(t => ({ 
          id: t.id, 
          category: t.category, 
          name: t.description, 
          amount: Number(t.amount), 
          date: PPFormat.iso(t.expense_date), 
          deletedAt: t.deleted_at 
        })),
        user: data.user 
      };
    } catch (error) { console.error(error); return null; }
  }

  function totals(data, budgetId = null) {
    if (!data || !data.budgets || !data.budgets.length) return { totalBudget: 0, totalSpent: 0, remaining: 0, totalSavedToGoals: 0 };
    const activeBudget = budgetId ? data.budgets.find(b => b.id === budgetId) : data.budgets[0];
    if (!activeBudget) return { totalBudget: 0, totalSpent: 0, remaining: 0, totalSavedToGoals: 0 };

    const totalBudget = Number(activeBudget.limit || 0);
    const totalSpent = data.expenses.filter(e => e.budgetId === activeBudget.id).reduce((s, e) => s + Number(e.amount || 0), 0);
    const totalSavedToGoals = data.goals.reduce((s, g) => s + Number(g.saved || 0), 0);
    return { totalBudget, totalSpent, remaining: totalBudget - totalSpent, totalSavedToGoals };
  }

  function spendingByCategory(data, budgetId = null) {
    if (!data || !data.expenses) return [];
    const map = {};
    const defaultCats = ['Food', 'Transportation', 'School', 'Utilities', 'Shopping', 'Others'];
    defaultCats.forEach(c => { map[c] = 0; });
    
    const activeBudget = budgetId ? data.budgets.find(b => b.id === budgetId) : data.budgets[0];
    const activeExpenses = activeBudget ? data.expenses.filter(e => e.budgetId === activeBudget.id) : [];
    
    activeExpenses.forEach(e => { const c = e.category || 'Others'; map[c] = (map[c] || 0) + Number(e.amount || 0); });
    const total = Object.values(map).reduce((s, v) => s + v, 0);
    return Object.entries(map).map(([name, amount]) => ({ name, amount, pct: total ? (amount / total) * 100 : 0 })).sort((a, b) => b.amount - a.amount);
  }

  function recentExpenses(data, n = 5) {
    if (!data || !data.expenses) return [];
    const activeBudget = data.budgets[0];
    const activeExpenses = activeBudget ? data.expenses.filter(e => e.budgetId === activeBudget.id) : [];
    return [...activeExpenses].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, n);
  }

  async function handleResponse(response) {
    if (response.status === 401) {
      clearSessionAndRedirect();
      throw new Error('Your session expired. Please log in again.');
    }
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || 'Server error occurred');
    }
  }

  async function addExpense(data, { amount, category, name, date }) {
    const token = getToken();
    const budgetId = data?.budgets?.[0]?.id;
    const res = await fetch(`${API_URL}/data/expenses`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ budgetId, category, name, amount, date })
    });
    await handleResponse(res);
  }

  async function addGoal({ name, target }) {
    const token = getToken();
    const res = await fetch(`${API_URL}/data/goals`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ name, target })
    });
    await handleResponse(res);
  }

  async function saveToGoal({ goalId, amount, budgetId }) {
    const token = getToken();
    const res = await fetch(`${API_URL}/data/goals/${goalId}/save`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ amount, budgetId })
    });
    await handleResponse(res);
  }

  async function addBudget({ name, limit }) {
    const token = getToken();
    const startDate = PPFormat.iso(new Date());
    const res = await fetch(`${API_URL}/data/budgets`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ name, limit, startDate })
    });
    await handleResponse(res);
  }

  async function deleteGoal(id) {
    const token = getToken();
    const res = await fetch(`${API_URL}/data/goals/${id}`, {
      method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` }
    });
    await handleResponse(res);
  }

  async function updateGoal(id, { name, target }) {
    const token = getToken();
    const res = await fetch(`${API_URL}/data/goals/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ name, target })
    });
    await handleResponse(res);
  }

  async function deleteExpense(id) {
    const token = getToken();
    const res = await fetch(`${API_URL}/data/expenses/${id}`, {
      method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` }
    });
    await handleResponse(res);
  }

  async function restoreExpense(id) {
    const token = getToken();
    const res = await fetch(`${API_URL}/data/expenses/${id}/restore`, {
      method: 'PUT', headers: { 'Authorization': `Bearer ${token}` }
    });
    await handleResponse(res);
  }

  async function permanentlyDeleteExpense(id) {
    const token = getToken();
    const res = await fetch(`${API_URL}/data/expenses/${id}/permanent`, {
      method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` }
    });
    await handleResponse(res);
  }

  async function updateProfile({ fullName, email }) {
    const token = getToken();
    const res = await fetch(`${API_URL}/data/profile`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ fullName, email })
    });
    await handleResponse(res);

    const u = getUser();
    if (u) { u.fullName = fullName; u.email = email; setUser(u); }
  }

  async function deleteAccount() {
    const token = getToken();
    const res = await fetch(`${API_URL}/data/account`, {
      method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` }
    });
    await handleResponse(res);
    logout();
  }

  window.PPStore = {
    getUser, requireAuth, logout, getData,
    totals, spendingByCategory, recentExpenses,
    addExpense, addGoal, saveToGoal, addBudget,
    deleteGoal, updateGoal, deleteExpense, restoreExpense, permanentlyDeleteExpense,
    updateProfile, deleteAccount
  };
})();