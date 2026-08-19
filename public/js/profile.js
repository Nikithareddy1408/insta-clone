// profile.js
// Powers profile.html: shows the logged-in user's own posts, with the same
// like button behavior as the feed (but no comment box, to keep the profile
// page focused on "here's what I've posted").

Api.requireLogin();
const me = Api.getUser();

document.getElementById('logout-btn').addEventListener('click', () => {
  Api.clearSession();
  window.location.href = 'index.html';
});

document.getElementById('profile-avatar').textContent = initials(me.username);
document.getElementById('profile-username').textContent = me.username;

const profileFeedEl = document.getElementById('profile-feed');

function renderPost(post) {
  return `
    <div class="post" data-post-id="${post.id}">
      <div class="post-header">
        <div class="avatar">${initials(post.username)}</div>
        <span>${escapeHtml(post.username)}</span>
      </div>
      <img class="post-image" src="${escapeHtml(post.imageUrl)}" alt="Post image" onerror="this.style.display='none'" />
      <div class="post-actions">
        <button class="like-btn ${post.likedByMe ? 'liked' : ''}" data-action="like">
          ${post.likedByMe ? '♥' : '♡'}
        </button>
      </div>
      <div class="like-count">${post.likeCount} like${post.likeCount === 1 ? '' : 's'} &middot; ${post.commentCount} comment${post.commentCount === 1 ? '' : 's'}</div>
      ${
        post.caption
          ? `<div class="post-caption"><span class="caption-username">${escapeHtml(post.username)}</span>${escapeHtml(post.caption)}</div>`
          : ''
      }
      <div class="post-meta">${timeAgo(post.createdAt)}</div>
    </div>
  `;
}

async function loadProfile() {
  const data = await Api.request(`/users/${encodeURIComponent(me.username)}/posts`);
  document.getElementById('profile-post-count').textContent = `${data.posts.length} post${data.posts.length === 1 ? '' : 's'}`;

  if (!data.posts.length) {
    profileFeedEl.innerHTML = '<div class="empty-state">You haven\'t posted anything yet.</div>';
    return;
  }
  profileFeedEl.innerHTML = data.posts.map(renderPost).join('');
}

profileFeedEl.addEventListener('click', async (e) => {
  const likeBtn = e.target.closest('[data-action="like"]');
  if (!likeBtn) return;

  const postId = likeBtn.closest('.post').dataset.postId;

  likeBtn.disabled = true;
  try {
    await Api.request(`/posts/${postId}/like`, { method: 'POST' });
    await loadProfile();
  } catch (err) {
    alert(err.message);
    likeBtn.disabled = false;
  }
});

loadProfile().catch((err) => {
  profileFeedEl.innerHTML = `<div class="empty-state">Failed to load profile: ${escapeHtml(err.message)}</div>`;
});
