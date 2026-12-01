(function () {
  const LOGO = 'https://lh3.googleusercontent.com/aida-public/AB6AXuBvy1JZ8PephJgyGNnTtXYoqeZ4SncvROGaJ9tUzjng3Vk6EFhcPIUHaoQbW6itsbo7odmytrbz_kAHimaldQjMWi4l8Y3H_jG-8DCDOdgDLm8VtpS7PwUxdz6iuJ3mV6yYsmxtsyU8EVJRHiMp9oDpGtPqstCf4GTjZFTOMYM3I1sR2oxeXRb46Gfs-0jf9AS4qFaNretIeZD4MHMM5cjB1wOxwPOW8E-9tat42u7lTGXIAC7OeXuj3Q';

  const I = {
    grid: '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><rect height="7" rx="1.5" width="7" x="3" y="3"></rect><rect height="7" rx="1.5" width="7" x="14" y="3"></rect><rect height="7" rx="1.5" width="7" x="14" y="14"></rect><rect height="7" rx="1.5" width="7" x="3" y="14"></rect></svg>',
    plus: '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
    list: '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h11" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
    bulb: '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
    calendar: '<svg class="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect height="18" rx="2" ry="2" width="18" x="3" y="4"></rect><line x1="16" x2="16" y1="2" y2="6"></line><line x1="8" x2="8" y1="2" y2="6"></line><line x1="3" x2="21" y1="10" y2="10"></line></svg>',
    gear: '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" stroke-linecap="round" stroke-linejoin="round"></path><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
    logout: '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
    menu: '<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16"></path></svg>',
  };

  const esc = PPFormat.escape;
  const cap = PPFormat.capitalize;

  // The dashboard's empty state can request the budget modal before this
  // script has finished injecting it. Queue the request until it is ready.
  let openBudgetModalHandler = null;
  let budgetModalRequested = false;
  document.addEventListener('pp:open-budget', () => {
    if (openBudgetModalHandler) openBudgetModalHandler();
    else budgetModalRequested = true;
  });

  function link({ href, label, icon, active }) {
    const base = 'flex items-center gap-2 px-3.5 py-1.5 text-xs rounded-lg transition-colors';
    return active
      ? `<a class="${base} font-semibold bg-white text-brand-800 shadow-sm border border-black/[0.04]" href="${href}">${icon}<span>${label}</span></a>`
      : `<a class="${base} font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/60" href="${href}">${icon}<span>${label}</span></a>`;
  }

  function mobileLink({ href, label, icon, active }) {
    const base = 'flex items-center gap-3 px-4 py-3 text-sm rounded-xl transition-colors w-full';
    return active
      ? `<a class="${base} font-bold bg-brand-50 text-brand-700" href="${href}">${icon}<span>${label}</span></a>`
      : `<a class="${base} font-semibold text-slate-600 hover:bg-slate-50" href="${href}">${icon}<span>${label}</span></a>`;
  }

  async function render() {
    if (document.body.getAttribute('data-page') !== 'app') return;
    if (!PPStore.requireAuth('index.html')) return;

    const nav = document.body.getAttribute('data-nav') || 'dashboard';
    const user = PPStore.getUser();
    const data = await PPStore.getData();
    // Prioritize DB full_name, fallback to stored session, then username
    const name = (data && data.user && data.user.full_name) || (user && user.fullName) || cap(user.username);
    const initial = name.charAt(0).toUpperCase();

    const header = document.getElementById('app-header');
    if (header) {
      header.innerHTML = `
        <header class="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between py-3.5">
            <a href="dashboard.html" class="flex items-center gap-3">
              <img src="${LOGO}" alt="PocketPals Logo" class="w-10 h-10 object-contain rounded-xl">
              <div>
                <div class="flex items-center gap-1.5">
                  <span class="text-base font-bold text-slate-900 tracking-tight">PocketPals</span>
                </div>
                <p class="text-xs text-slate-500 font-medium">Smart Budget Buddy</p>
              </div>
            </a>
            
            <!-- Desktop Nav -->
            <nav aria-label="Main Navigation" class="hidden md:flex items-center bg-slate-100/90 p-1.5 rounded-xl border border-slate-200/70">
              ${link({ href: 'dashboard.html', label: 'Dashboard', icon: I.grid, active: nav === 'dashboard' })}
              ${link({ href: 'add.html', label: 'Add', icon: I.plus, active: nav === 'add' })}
              ${link({ href: 'log.html', label: 'Log', icon: I.list, active: nav === 'log' })}
              ${link({ href: 'insights.html', label: 'Insights', icon: I.bulb, active: nav === 'insights' })}
            </nav>

            <div class="flex items-center gap-2.5">
              <button id="btn-new-budget" class="hidden lg:inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 transition border border-slate-200/80" type="button">
                ${I.calendar}<span>New Budget</span>
              </button>
              
              <!-- Profile Pill (desktop only; mobile uses the burger menu) -->
              <a href="profile.html" class="hidden md:flex items-center bg-slate-50 pl-1.5 pr-2.5 py-1.5 rounded-xl border border-slate-200/80 hover:border-slate-300 transition">
                <div class="w-7 h-7 rounded-lg bg-emerald-700 text-white font-bold text-xs flex items-center justify-center mr-2.5">${esc(initial)}</div>
                <div class="text-sm font-bold text-slate-800 tracking-tight mr-2.5 max-w-[120px] truncate">${esc(name)}</div>
                <span class="text-slate-400 hover:text-slate-600 transition p-1">${I.gear}</span>
              </a>
              
              <button id="btn-logout" class="hidden md:flex w-9 h-9 rounded-xl border border-slate-200/80 bg-slate-50 items-center justify-center text-slate-500 hover:text-rose-600 hover:bg-rose-50/50 hover:border-rose-200 transition" title="Log Out" aria-label="Log out" type="button">${I.logout}</button>
              
              <!-- Mobile Menu Toggle (Correctly hidden on desktop) -->
              <button id="btn-mobile-menu" class="flex md:hidden w-9 h-9 items-center justify-center text-slate-600 hover:bg-slate-100 rounded-lg transition" type="button" aria-label="Open menu" aria-controls="mobile-menu" aria-expanded="false">
                ${I.menu}
              </button>
            </div>
          </div>

          <!-- Mobile Menu Dropdown -->
          <div id="mobile-menu" class="hidden md:hidden absolute top-full left-0 w-full bg-white border-b border-slate-200 shadow-xl px-4 py-4 space-y-1">
            <a href="profile.html" class="flex items-center gap-3 px-4 py-3 text-sm rounded-xl transition-colors w-full font-semibold text-slate-600 hover:bg-slate-50">
              <span class="w-7 h-7 rounded-lg bg-emerald-700 text-white font-bold text-xs flex items-center justify-center">${esc(initial)}</span>
              <span class="flex-1 truncate">${esc(name)}</span>
              <span class="text-slate-400">${I.gear}</span>
            </a>
            <div class="h-px w-full bg-slate-100 my-2"></div>
            ${mobileLink({ href: 'dashboard.html', label: 'Dashboard', icon: I.grid, active: nav === 'dashboard' })}
            ${mobileLink({ href: 'add.html', label: 'Add', icon: I.plus, active: nav === 'add' })}
            ${mobileLink({ href: 'log.html', label: 'Log', icon: I.list, active: nav === 'log' })}
            ${mobileLink({ href: 'insights.html', label: 'Insights', icon: I.bulb, active: nav === 'insights' })}
            <div class="h-px w-full bg-slate-100 my-2"></div>
            <button id="btn-mobile-budget" class="w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 rounded-xl transition text-left">
              ${I.calendar}<span>New Budget</span>
            </button>
            <button id="btn-mobile-logout" class="w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition text-left">
              ${I.logout}<span>Log Out</span>
            </button>
          </div>
        </header>

        <!-- Global New Budget Modal -->
        <div id="new-budget-modal" class="fixed inset-0 z-50 hidden" role="dialog" aria-modal="true" aria-labelledby="new-budget-title">
          <div class="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" id="close-budget-modal"></div>
          <div class="absolute inset-0 flex items-center justify-center p-4">
            <div class="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden pp-pop-in">
              <div class="px-6 pt-5 pb-4 border-b border-slate-100 flex justify-between items-center">
                <h2 id="new-budget-title" class="text-lg font-bold text-slate-900">Start a New Budget</h2>
                <button id="btn-close-budget-modal" class="text-slate-400 hover:bg-slate-100 p-2 rounded-full transition" type="button" aria-label="Close">✕</button>
              </div>
              <form id="new-budget-form" class="p-6 space-y-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-600 mb-1.5" for="nb-name">Budget Name</label>
                  <input id="nb-name" class="custom-input" type="text" placeholder="e.g. November Budget" required>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-600 mb-1.5" for="nb-amount">Total Amount (₱)</label>
                  <input id="nb-amount" class="custom-input" type="number" step="0.01" placeholder="0.00" required>
                </div>
                <div class="pt-2 flex justify-end gap-2">
                  <button type="button" id="btn-cancel-budget" class="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition">Cancel</button>
                  <button type="submit" id="btn-budget-submit" class="px-5 py-2 rounded-xl bg-brand-600 text-white text-sm font-bold shadow-md hover:bg-brand-700 disabled:opacity-60 disabled:cursor-not-allowed transition">Start Budget</button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <!-- Global Edit Goal Modal -->
        <div id="edit-goal-modal" class="fixed inset-0 z-50 hidden" role="dialog" aria-modal="true" aria-labelledby="edit-goal-title">
          <div class="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" id="close-edit-goal-modal"></div>
          <div class="absolute inset-0 flex items-center justify-center p-4">
            <div class="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden pp-pop-in">
              <div class="px-6 pt-5 pb-4 border-b border-slate-100 flex justify-between items-center">
                <h2 id="edit-goal-title" class="text-lg font-bold text-slate-900">Edit Goal</h2>
                <button id="btn-close-edit-goal" class="text-slate-400 hover:bg-slate-100 p-2 rounded-full transition" type="button" aria-label="Close">✕</button>
              </div>
              <form id="edit-goal-form" class="p-6 space-y-4">
                <input type="hidden" id="eg-id">
                <div>
                  <label class="block text-xs font-semibold text-slate-600 mb-1.5" for="eg-name">Goal Name</label>
                  <input id="eg-name" class="custom-input" type="text" required>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-600 mb-1.5" for="eg-target">Target Amount (₱)</label>
                  <input id="eg-target" class="custom-input" type="number" step="0.01" required>
                </div>
                <div class="pt-2 flex justify-end gap-2">
                  <button type="button" id="btn-cancel-edit-goal" class="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition">Cancel</button>
                  <button type="submit" id="btn-edit-goal-submit" class="px-5 py-2 rounded-xl bg-brand-600 text-white text-sm font-bold shadow-md hover:bg-brand-700 disabled:opacity-60 disabled:cursor-not-allowed transition">Save Changes</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      `;

      // Mobile Menu Toggle
      const mobileMenuBtn = document.getElementById('btn-mobile-menu');
      const mobileMenu = document.getElementById('mobile-menu');
      mobileMenuBtn.addEventListener('click', () => {
        const open = !mobileMenu.classList.toggle('hidden');
        mobileMenuBtn.setAttribute('aria-expanded', String(open));
        mobileMenuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      });

      // Logout Logic
      const handleLogout = async () => {
        if (await PPUI.confirm('Are you sure you want to log out of PocketPals?')) {
          PPStore.logout();
          window.location.href = 'index.html';
        }
      };
      document.getElementById('btn-logout').addEventListener('click', handleLogout);
      document.getElementById('btn-mobile-logout').addEventListener('click', handleLogout);

      // Budget Modal Logic
      const budgetModal = document.getElementById('new-budget-modal');
      let budgetTrap = null;
      const openBudgetModal = () => {
        budgetModal.classList.remove('hidden');
        mobileMenu.classList.add('hidden');
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
        budgetTrap = PPUI.trapFocus(budgetModal, closeBudgetModal);
        budgetTrap.focusFirst('#nb-name');
      };
      const closeBudgetModal = () => {
        if (budgetModal.classList.contains('hidden')) return;
        budgetModal.classList.add('hidden');
        if (budgetTrap) { budgetTrap.release(); budgetTrap = null; }
      };

      openBudgetModalHandler = openBudgetModal;
      if (budgetModalRequested) {
        budgetModalRequested = false;
        openBudgetModal();
      }
      
      document.getElementById('btn-new-budget').addEventListener('click', openBudgetModal);
      document.getElementById('btn-mobile-budget').addEventListener('click', openBudgetModal);
      document.getElementById('close-budget-modal').addEventListener('click', closeBudgetModal);
      document.getElementById('btn-cancel-budget').addEventListener('click', closeBudgetModal);
      document.getElementById('btn-close-budget-modal').addEventListener('click', closeBudgetModal);
      
      document.getElementById('new-budget-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        await PPUI.withBusy(document.getElementById('btn-budget-submit'), 'Starting…', async () => {
          try {
            await PPStore.addBudget({
              name: document.getElementById('nb-name').value,
              limit: document.getElementById('nb-amount').value
            });
            // Land on the newly created (newest) budget.
            PPStore.clearSelectedBudgetId();
            window.location.href = 'dashboard.html';
          } catch (err) {
            PPUI.toast(err.message, 'error');
          }
        });
      });

      // Edit Goal Modal Logic
      const editModal = document.getElementById('edit-goal-modal');
      let editTrap = null;
      window.openEditGoalModal = (id, name, target) => {
        document.getElementById('eg-id').value = id;
        document.getElementById('eg-name').value = name;
        document.getElementById('eg-target').value = target;
        editModal.classList.remove('hidden');
        editTrap = PPUI.trapFocus(editModal, closeEditModal);
        editTrap.focusFirst('#eg-name');
      };
      const closeEditModal = () => {
        if (editModal.classList.contains('hidden')) return;
        editModal.classList.add('hidden');
        if (editTrap) { editTrap.release(); editTrap = null; }
      };
      
      document.getElementById('close-edit-goal-modal').addEventListener('click', closeEditModal);
      document.getElementById('btn-cancel-edit-goal').addEventListener('click', closeEditModal);
      document.getElementById('btn-close-edit-goal').addEventListener('click', closeEditModal);
      
      document.getElementById('edit-goal-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        await PPUI.withBusy(document.getElementById('btn-edit-goal-submit'), 'Saving…', async () => {
          try {
            await PPStore.updateGoal(document.getElementById('eg-id').value, {
              name: document.getElementById('eg-name').value,
              target: document.getElementById('eg-target').value
            });
            window.location.reload();
          } catch (err) {
            PPUI.toast(err.message, 'error');
          }
        });
      });
    }

    const footer = document.getElementById('app-footer');
    if (footer) {
      footer.innerHTML = `
        <footer class="mt-auto border-t border-slate-200/80 bg-white/70 py-4">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-center text-xs text-slate-400 gap-2">
            <span>© ${new Date().getFullYear()} PocketPals · Smart Budget Buddy</span>
          </div>
        </footer>`;
    }
  }

  document.addEventListener('DOMContentLoaded', render);
})();