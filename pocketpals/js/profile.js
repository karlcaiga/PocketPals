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
    const deleteModal = document.getElementById('delete-account-modal');
    const deleteForm = document.getElementById('delete-account-form');
    const deletePassword = document.getElementById('delete-account-password');
    const deleteSubmit = document.getElementById('btn-confirm-delete-account');
    let deleteTrap = null;
    let previousBodyOverflow = '';

    const closeDeleteModal = () => {
      if (deleteModal.classList.contains('hidden')) return;
      deleteModal.classList.add('hidden');
      deleteModal.setAttribute('aria-hidden', 'true');
      if (deleteTrap) { deleteTrap.release(); deleteTrap = null; }
      document.body.style.overflow = previousBodyOverflow;
      deleteForm.reset();
    };

    const openDeleteModal = () => {
      if (!deleteModal.classList.contains('hidden')) return;
      deleteModal.classList.remove('hidden');
      deleteModal.setAttribute('aria-hidden', 'false');
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      deleteTrap = PPUI.trapFocus(deleteModal, closeDeleteModal);
      deleteTrap.focusFirst('#delete-account-password');
    };

    deleteBtn.addEventListener('click', openDeleteModal);
    document.getElementById('close-delete-account-modal').addEventListener('click', closeDeleteModal);
    document.getElementById('btn-close-delete-account').addEventListener('click', closeDeleteModal);
    document.getElementById('btn-cancel-delete-account').addEventListener('click', closeDeleteModal);

    deleteForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const password = deletePassword.value;
      if (!password) {
        PPUI.toast('Enter your current password.', 'error');
        deletePassword.focus();
        return;
      }

      await PPUI.withBusy(deleteSubmit, 'Deleting…', async () => {
        try {
          await PPStore.deleteAccount(password);
          PPUI.toast('Your account and all data were deleted.', 'success');
          closeDeleteModal();
          setTimeout(() => window.location.href = 'index.html', 900);
        } catch (err) {
          PPUI.toast(err.message, 'error');
          deletePassword.value = '';
          deletePassword.focus();
        }
      });
    });
  });
})();