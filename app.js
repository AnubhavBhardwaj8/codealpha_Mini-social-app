// public/js/app.js
// Main frontend logic: auth state, view switching, rendering the feed,
// profile page, posts, comments and likes. Talks to the backend only
// through the helpers in api.js.

let currentUser = JSON.parse(localStorage.getItem('user') || 'null');

// ----- element refs -----
const els = {
  navFeed: document.getElementById('nav-feed'),
  navProfile: document.getElementById('nav-profile'),
  navUsername: document.getElementById('nav-username'),
  btnLogout: document.getElementById('btn-logout'),
  btnShowLogin: document.getElementById('btn-show-login'),
  btnShowRegister: document.getElementById('btn-show-register'),

  viewAuth: document.getElementById('view-auth'),
  viewFeed: document.getElementById('view-feed'),
  viewProfile: document.getElementById('view-profile'),

  tabLogin: document.getElementById('tab-login'),
  tabRegister: document.getElementById('tab-register'),
  formLogin: document.getElementById('form-login'),
  formRegister: document.getElementById('form-register'),
  loginError: document.getElementById('login-error'),
  registerError: document.getElementById('register-error'),

  composerBox: document.getElementById('composer-box'),
  composerInput: document.getElementById('composer-input'),
  btnPost: document.getElementById('btn-post'),
  feedList: document.getElementById('feed-list'),

  profileHeader: document.getElementById('profile-header'),
  profilePosts: document.getElementById('profile-posts')
};

// ----- view switching -----
function showView(name) {
  els.viewAuth.classList.add('hidden');
  els.viewFeed.classList.add('hidden');
  els.viewProfile.classList.add('hidden');
  els.navFeed.classList.remove('active');
  els.navProfile.classList.remove('active');

  if (name === 'auth') els.viewAuth.classList.remove('hidden');
  if (name === 'feed') { els.viewFeed.classList.remove('hidden'); els.navFeed.classList.add('active'); loadFeed(); }
  if (name === 'profile') { els.viewProfile.classList.remove('hidden'); els.navProfile.classList.add('active'); loadProfile(currentUser.id); }
}

function refreshAuthUI() {
  const loggedIn = !!currentUser;
  els.navUsername.classList.toggle('hidden', !loggedIn);
  els.btnLogout.classList.toggle('hidden', !loggedIn);
  els.btnShowLogin.classList.toggle('hidden', loggedIn);
  els.btnShowRegister.classList.toggle('hidden', loggedIn);
  els.navProfile.classList.toggle('hidden', !loggedIn);
  els.composerBox.classList.toggle('hidden', !loggedIn);
  if (loggedIn) els.navUsername.textContent = '@' + currentUser.username;
  showView(loggedIn ? 'feed' : 'auth');
}

// ----- auth events -----
els.btnShowLogin.addEventListener('click', () => { showView('auth'); switchAuthTab('login'); });
els.btnShowRegister.addEventListener('click', () => { showView('auth'); switchAuthTab('register'); });
els.tabLogin.addEventListener('click', () => switchAuthTab('login'));
els.tabRegister.addEventListener('click', () => switchAuthTab('register'));

function switchAuthTab(which) {
  const isLogin = which === 'login';
  els.tabLogin.classList.toggle('active', isLogin);
  els.tabRegister.classList.toggle('active', !isLogin);
  els.formLogin.classList.toggle('hidden', !isLogin);
  els.formRegister.classList.toggle('hidden', isLogin);
}

els.formLogin.addEventListener('submit', async (e) => {
  e.preventDefault();
  els.loginError.textContent = '';
  try {
    const { token, user } = await api.login({
      username: document.getElementById('login-username').value.trim(),
      password: document.getElementById('login-password').value
    });
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    currentUser = user;
    refreshAuthUI();
  } catch (err) {
    els.loginError.textContent = err.message;
  }
});

els.formRegister.addEventListener('submit', async (e) => {
  e.preventDefault();
  els.registerError.textContent = '';
  try {
    const { token, user } = await api.register({
      username: document.getElementById('register-username').value.trim(),
      email: document.getElementById('register-email').value.trim(),
      password: document.getElementById('register-password').value,
      bio: document.getElementById('register-bio').value.trim()
    });
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    currentUser = user;
    refreshAuthUI();
  } catch (err) {
    els.registerError.textContent = err.message;
  }
});

els.btnLogout.addEventListener('click', () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  currentUser = null;
  refreshAuthUI();
});

els.navFeed.addEventListener('click', () => showView('feed'));
els.navProfile.addEventListener('click', () => showView('profile'));

// ----- posting -----
els.btnPost.addEventListener('click', async () => {
  const content = els.composerInput.value.trim();
  if (!content) return;
  try {
    await api.createPost(content);
    els.composerInput.value = '';
    loadFeed();
  } catch (err) {
    alert(err.message);
  }
});

// ----- feed rendering -----
async function loadFeed() {
  els.feedList.innerHTML = '<p class="empty-state">Loading...</p>';
  try {
    const posts = await api.getFeed();
    renderPosts(posts, els.feedList);
  } catch (err) {
    els.feedList.innerHTML = `<p class="empty-state">${err.message}</p>`;
  }
}

function renderPosts(posts, container) {
  container.innerHTML = '';
  if (posts.length === 0) {
    container.innerHTML = '<p class="empty-state">No posts yet. Be the first to share something!</p>';
    return;
  }
  posts.forEach(post => container.appendChild(renderPostCard(post)));
}

function renderPostCard(post) {
  const tpl = document.getElementById('tpl-post');
  const node = tpl.content.cloneNode(true);
  const card = node.querySelector('.post-card');
  card.dataset.postId = post.id;

  node.querySelector('.post-author').textContent = '@' + post.author.username;
  node.querySelector('.post-time').textContent = new Date(post.created_at).toLocaleString();
  node.querySelector('.post-content').textContent = post.content;

  // clicking the author name opens their profile
  node.querySelector('.post-author').style.cursor = 'pointer';
  node.querySelector('.post-author').addEventListener('click', () => {
    if (!currentUser) return;
    loadProfile(post.author.id);
    showView('profile');
  });

  const likeBtn = node.querySelector('.btn-like');
  const likeCountEl = node.querySelector('.like-count');
  likeCountEl.textContent = post.likeCount;
  likeBtn.classList.toggle('liked', post.likedByMe);
  likeBtn.firstChild.textContent = post.likedByMe ? '❤️ ' : '🤍 ';

  likeBtn.addEventListener('click', async () => {
    if (!currentUser) return alert('Log in to like posts.');
    try {
      const result = post.likedByMe ? await api.unlikePost(post.id) : await api.likePost(post.id);
      post.likedByMe = result.likedByMe;
      likeCountEl.textContent = result.likeCount;
      likeBtn.classList.toggle('liked', result.likedByMe);
      likeBtn.firstChild.textContent = result.likedByMe ? '❤️ ' : '🤍 ';
    } catch (err) { alert(err.message); }
  });

  const commentCountEl = node.querySelector('.comment-count');
  commentCountEl.textContent = post.commentCount;

  const toggleBtn = node.querySelector('.btn-toggle-comments');
  const commentsSection = node.querySelector('.comments-section');
  const commentsList = node.querySelector('.comments-list');

  toggleBtn.addEventListener('click', async () => {
    commentsSection.classList.toggle('hidden');
    if (!commentsSection.classList.contains('hidden')) {
      commentsList.innerHTML = '<p class="empty-state">Loading...</p>';
      try {
        const comments = await api.getComments(post.id);
        renderComments(comments, commentsList);
      } catch (err) {
        commentsList.innerHTML = `<p class="empty-state">${err.message}</p>`;
      }
    }
  });

  const commentForm = node.querySelector('.comment-form');
  const commentInput = node.querySelector('.comment-input');
  commentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser) return alert('Log in to comment.');
    const content = commentInput.value.trim();
    if (!content) return;
    try {
      await api.addComment(post.id, content);
      commentInput.value = '';
      const comments = await api.getComments(post.id);
      renderComments(comments, commentsList);
      commentCountEl.textContent = comments.length;
    } catch (err) { alert(err.message); }
  });

  // delete button only shows for your own posts
  const deleteBtn = node.querySelector('.btn-delete-post');
  if (currentUser && post.author.id === currentUser.id) {
    deleteBtn.classList.remove('hidden');
    deleteBtn.addEventListener('click', async () => {
      if (!confirm('Delete this post?')) return;
      try {
        await api.deletePost(post.id);
        card.remove();
      } catch (err) { alert(err.message); }
    });
  }

  return node;
}

function renderComments(comments, container) {
  container.innerHTML = '';
  if (comments.length === 0) {
    container.innerHTML = '<p class="empty-state">No comments yet.</p>';
    return;
  }
  const tpl = document.getElementById('tpl-comment');
  comments.forEach(c => {
    const node = tpl.content.cloneNode(true);
    node.querySelector('.comment-author').textContent = '@' + c.author.username;
    node.querySelector('.comment-content').textContent = c.content;
    container.appendChild(node);
  });
}

// ----- profile rendering -----
async function loadProfile(userId) {
  els.profileHeader.innerHTML = '<p class="empty-state">Loading...</p>';
  els.profilePosts.innerHTML = '';
  try {
    const profile = await api.getProfile(userId);
    renderProfileHeader(profile);

    const allPosts = await api.getFeed();
    const userPosts = allPosts.filter(p => p.author.id === profile.id);
    renderPosts(userPosts, els.profilePosts);
  } catch (err) {
    els.profileHeader.innerHTML = `<p class="empty-state">${err.message}</p>`;
  }
}

function renderProfileHeader(profile) {
  const isMe = currentUser && profile.id === currentUser.id;
  els.profileHeader.innerHTML = `
    <div class="profile-top">
      <div class="profile-avatar"></div>
      <div>
        <div class="profile-name">@${profile.username}</div>
        <div class="profile-stats">
          <span><b>${profile.postCount}</b> posts</span>
          <span><b>${profile.followers}</b> followers</span>
          <span><b>${profile.following}</b> following</span>
        </div>
      </div>
    </div>
    <p class="profile-bio">${profile.bio ? escapeHtml(profile.bio) : 'No bio yet.'}</p>
    <div class="profile-actions">
      ${isMe ? '' : `<button id="btn-follow-toggle" class="btn ${profile.isFollowing ? 'btn-ghost' : 'btn-primary'}">
        ${profile.isFollowing ? 'Unfollow' : 'Follow'}
      </button>`}
    </div>
  `;

  if (!isMe) {
    document.getElementById('btn-follow-toggle').addEventListener('click', async () => {
      if (!currentUser) return alert('Log in to follow users.');
      try {
        profile.isFollowing
          ? await api.unfollow(profile.id)
          : await api.follow(profile.id);
        loadProfile(profile.id);
      } catch (err) { alert(err.message); }
    });
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ----- init -----
refreshAuthUI();
