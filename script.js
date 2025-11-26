// Client-side login that talks to Express backend
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('loginForm');
  const msg = document.getElementById('message');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = '';

    const email = form.email.value.trim();
    const password = form.password.value;

    if (!validateEmail(email)) return showMessage('Please enter a valid email.', 'error');
    if (password.length < 4) return showMessage('Password must be at least 4 characters.', 'error');

    try {
      const r = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await r.json();
      if (!r.ok) return showMessage(data.error || 'Login failed', 'error');

      showMessage('Login successful. Redirecting...','success');

      // Redirect based on role
      if (data.user && data.user.role === 'admin') {
        window.location.href = '/admin.html';
      } else {
        window.location.href = '/home.html';
      }
    } catch (err) {
      showMessage('Network error. Could not reach server.', 'error');
      console.error(err);
    }
  });
});

function validateEmail(email){
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function showMessage(text, type='info'){
  const el = document.getElementById('message');
  el.textContent = text;
  el.style.color = type === 'success' ? '#059669' : type === 'error' ? '#b91c1c' : '';
}
