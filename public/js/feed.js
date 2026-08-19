// feed.js
// Powers feed.html: loads the list of all posts, lets the user create a new
// post, like/unlike posts, and add comments — all by calling the JSON API
// defined in api.js.

Api.requireLogin();
const me = Api.getUser();

document.getElementById('logout-btn').addEventListener('click', () => {
  Api.clearSession();
  window.location.href = 'index.html';
});

const feedEl = document.getElementById('feed');

function renderPost(post) {
  const commentsHtml = post.comments.length
    ? post.comments
        .map(
          (c) => `<div><span class="comment-username">${escapeHtml(c.username)}</span>${escapeHtml(c.text)}</div>`
        )
        .join('')
    : '<div class="no-comments">No comments yet.</div>';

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
      <div class="like-count">${post.likeCount} like${post.likeCount === 1 ? '' : 's'}</div>
      ${
        post.caption
          ? `<div class="post-caption"><span class="caption-username">${escapeHtml(post.username)}</span>${escapeHtml(post.caption)}</div>`
          : ''
      }
      <div class="comments-list">${commentsHtml}</div>
      <form class="comment-form" data-action="comment-form">
        <input type="text" placeholder="Add a comment..." data-role="comment-input" required />
        <button type="submit" class="link-btn">Post</button>
      </form>
      <div class="post-meta">${timeAgo(post.createdAt)}</div>
    </div>
  `;
}

function renderFeed(posts) {
  if (!posts.length) {
    feedEl.innerHTML = '<div class="empty-state">No posts yet. Be the first to share something!</div>';
    return;
  }
  feedEl.innerHTML = posts.map(renderPost).join('');
}

async function loadFeed() {
  const data = await Api.request('/posts');
  renderFeed(data.posts);
}

// Event delegation: one listener on the feed container handles clicks/submits
// for every post card, since post cards are re-created whenever data changes.
feedEl.addEventListener('click', async (e) => {
  const likeBtn = e.target.closest('[data-action="like"]');
  if (!likeBtn) return;

  const postEl = likeBtn.closest('.post');
  const postId = postEl.dataset.postId;

  likeBtn.disabled = true;
  try {
    const result = await Api.request(`/posts/${postId}/like`, { method: 'POST' });
    likeBtn.classList.toggle('liked', result.liked);
    likeBtn.innerHTML = result.liked ? '♥' : '♡';
    const countEl = postEl.querySelector('.like-count');
    countEl.textContent = `${result.likeCount} like${result.likeCount === 1 ? '' : 's'}`;
  } catch (err) {
    alert(err.message);
  } finally {
    likeBtn.disabled = false;
  }
});

feedEl.addEventListener('submit', async (e) => {
  const form = e.target.closest('[data-action="comment-form"]');
  if (!form) return;
  e.preventDefault();

  const postEl = form.closest('.post');
  const postId = postEl.dataset.postId;
  const input = form.querySelector('[data-role="comment-input"]');
  const text = input.value.trim();
  if (!text) return;

  try {
    await Api.request(`/posts/${postId}/comments`, { method: 'POST', body: { text } });
    input.value = '';
    await loadFeed();
  } catch (err) {
    alert(err.message);
  }
});

document.getElementById('new-post-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errorEl = document.getElementById('new-post-error');
  errorEl.textContent = '';

  const imageUrl = document.getElementById('new-post-image').value.trim();
  const caption = document.getElementById('new-post-caption').value.trim();
  const submitBtn = document.getElementById('new-post-submit');

  submitBtn.disabled = true;
  try {
    await Api.request('/posts', { method: 'POST', body: { imageUrl, caption } });
    document.getElementById('new-post-form').reset();
    await loadFeed();
  } catch (err) {
    errorEl.textContent = err.message;
  } finally {
    submitBtn.disabled = false;
  }
});

loadFeed().catch((err) => {
  feedEl.innerHTML = `<div class="empty-state">Failed to load feed: ${escapeHtml(err.message)}</div>`;
});
