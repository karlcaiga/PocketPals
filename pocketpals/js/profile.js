(function () {
  document.addEventListener('DOMContentLoaded', async () => {
    if (!PPStore.requireAuth('index.html')) return;
    const data = await PPStore.getData();
    if (!data) PPUI.toast('Could not load your profile from the server. Showing cached details.', 'error');
    
    // Fallback logic to get the user data
    const currentUser = (data && data.user) ? data.user : PPStore.getUser();
    
    if (currentUser) {
      // Handle both backend snake_case and frontend camelCase
      const fullName = currentUser.full_name || currentUser.fullName || currentUser.username || 'User';
      const email = currentUser.email || 'user@pocketpals.ph';
      const initial = fullName.charAt(0).toUpperCase();

      document.getElementById('profile-name').value = fullName;
      document.getElementById('profile-email').value = email;
      document.getElementById('profile-avatar').textContent = initial;
      document.getElementById('profile-display-name').textContent = fullName;
    }

    document.getElementById('profile-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('profile-name').value.trim();
      const email = document.getElementById('profile-email').value.trim();
      
      if (!name || !email) { PPUI.toast('Please fill all fields', 'error'); return; }
      
      await PPUI.withBusy(document.getElementById('btn-save-profile'), 'Saving…', async () => {
        try {
          await PPStore.updateProfile({ fullName: name, email });
          PPUI.toast('Profile updated!', 'success');
          
          document.getElementById('profile-avatar').textContent = name.charAt(0).toUpperCase();
          document.getElementById('profile-display-name').textContent = name;
          
          setTimeout(() => window.location.href = 'dashboard.html', 1000);
        } catch (err) {
          PPUI.toast(err.message, 'error');
        }
      });
    });

    const deleteBtn = document.getElementById('btn-delete-data');
    deleteBtn.addEventListener('click', async () => {
      const confirmed = await PPUI.confirm(
        'This permanently deletes your account, budgets, expenses, goals, and deleted items. This cannot be undone.'
      );
      if (!confirmed) return;

      deleteBtn.disabled = true;
      deleteBtn.textContent = 'Deleting…';
      try {
        await PPStore.deleteAccount();
        PPUI.toast('Your account and all data were deleted.', 'success');
        setTimeout(() => window.location.href = 'index.html', 900);
      } catch (err) {
        deleteBtn.disabled = false;
        deleteBtn.textContent = 'Delete All My Data';
        PPUI.toast(err.message, 'error');
      }
    });
  });
})();