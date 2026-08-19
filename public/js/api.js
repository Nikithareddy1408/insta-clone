// api.js
// Small shared helper library loaded by every page. It wraps fetch() so the
// rest of the frontend code doesn't have to repeat auth-header/error-handling
// boilerplate, and it manages the login token + current user in localStorage
// (a simple in-browser key/value store that survives page reloads).

const Api = (() => {
  const TOKEN_KEY = 'insta_clone_token';
  const USER_KEY = 'insta_clone_user';

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function getUser() {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  }

  function setSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  // Redirects to the login page if there is no logged-in user.
  // Call this at the top of any page that requires authentication.
  function requireLogin() {
    if (!getToken()) {
      window.location.href = 'index.html';
    }
  }

  async function request(path, { method = 'GET', body } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      if (res.status === 401) {
        clearSession();
        window.location.href = 'index.html';
      }
      throw new Error(data.error || 'Something went wrong');
    }

    return data;
  }

  return { getToken, getUser, setSession, clearSession, requireLogin, request };
})();

// Escapes text before we drop it into innerHTML, so a caption/comment like
// "<script>" is shown as text instead of being run as HTML.
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str == null ? '' : String(str);
  return div.innerHTML;
}

function initials(username) {
  return (username || '?').slice(0, 2).toUpperCase();
}

function timeAgo(isoString) {
  const seconds = Math.floor((Date.now() - new Date(isoString + 'Z')) / 1000);
  const units = [
    ['y', 31536000],
    ['mo', 2592000],
    ['d', 86400],
    ['h', 3600],
    ['m', 60],
  ];
  for (const [label, secs] of units) {
    const val = Math.floor(seconds / secs);
    if (val >= 1) return `${val}${label} ago`;
  }
  return 'just now';
}
