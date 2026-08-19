// login.js
// Powers index.html: toggling between the login/signup forms and submitting
// them to the backend. On success we save the token and send the user to
// the feed.

if (Api.getToken()) {
  window.location.href = 'feed.html';
}

const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const loginModeText = document.getElementById('login-mode-text');
const signupModeText = document.getElementById('signup-mode-text');

document.getElementById('show-signup').addEventListener('click', () => {
  loginForm.style.display = 'none';
  signupForm.style.display = 'flex';
  loginModeText.style.display = 'none';
  signupModeText.style.display = 'inline';
});

document.getElementById('show-login').addEventListener('click', () => {
  signupForm.style.display = 'none';
  loginForm.style.display = 'flex';
  signupModeText.style.display = 'none';
  loginModeText.style.display = 'inline';
});

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const errorEl = document.getElementById('login-error');
  errorEl.textContent = '';

  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;

  try {
    const data = await Api.request('/auth/login', { method: 'POST', body: { username, password } });
    Api.setSession(data.token, data.user);
    window.location.href = 'feed.html';
  } catch (err) {
    errorEl.textContent = err.message;
  }
});

signupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const errorEl = document.getElementById('signup-error');
  errorEl.textContent = '';

  const username = document.getElementById('signup-username').value.trim();
  const password = document.getElementById('signup-password').value;

  try {
    const data = await Api.request('/auth/signup', { method: 'POST', body: { username, password } });
    Api.setSession(data.token, data.user);
    window.location.href = 'feed.html';
  } catch (err) {
    errorEl.textContent = err.message;
  }
});
