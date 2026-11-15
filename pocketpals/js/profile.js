(function () {
  document.addEventListener('DOMContentLoaded', () => {
    if (!PPStore.requireAuth('index.html')) return;
    const data = PPStore.getData();
    
    // Populate existing data
    if (data.user) {
      const fullName = data.user.fullName || 'Batman';
      const email = data.user.email || 'batman@pocketpals.ph';
      const initial = fullName.charAt(0).toUpperCase();

      document.getElementById('profile-name').value = fullName;
      document.getElementById('profile-email').value = email;
      document.getElementById('profile-avatar').textContent = initial;
      document.getElementById('profile-display-name').textContent = fullName;
    }

    // Handle submit
    document.getElementById('profile-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('profile-name').value.trim();
      const email = document.getElementById('profile-email').value.trim();
      
      if (!name || !email) { PPUI.toast('Please fill all fields', 'error'); return; }
      
      PPStore.updateProfile(data, { fullName: name, email });
      PPStore.saveData(data);
      PPUI.toast('Profile updated!', 'success');
      
      // Update UI immediately
      document.getElementById('profile-avatar').textContent = name.charAt(0).toUpperCase();
      document.getElementById('profile-display-name').textContent = name;
      
      // Give a moment before redirecting
      setTimeout(() => window.location.href = 'dashboard.html', 1000);
    });

    // Handle delete data
    document.getElementById('btn-delete-data').addEventListener('click', () => {
      if (confirm('WARNING: This will permanently delete your account, budget, and all history. Are you sure?')) {
        if (confirm('This action cannot be undone. Click OK to confirm.')) {
          const user = PPStore.getUser();
          if (user) localStorage.removeItem(`pocketpals_v1:${user.username}`);
          PPStore.logout();
          window.location.href = 'index.html';
        }
      }
    });
  });
})();