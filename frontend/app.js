const API_BASE = 'http://localhost:5003/api';
const getAuthToken = () => localStorage.getItem('blogToken');
const authHeader = () => ({ Authorization: `Bearer ${getAuthToken()}` });

const state = {
  posts: [],
  selectedPostId: null,
  editingPostId: null,
};

const elements = {
  postList: document.getElementById('post-list'),
  postDetail: document.getElementById('post-detail'),
  detailContent: document.getElementById('detail-content'),
  postTitle: document.getElementById('post-title'),
  postMeta: document.getElementById('post-meta'),
  postBody: document.getElementById('post-body'),
  commentsList: document.getElementById('comments-list'),
  commentForm: document.getElementById('comment-form'),
  commentName: document.getElementById('comment-name'),
  commentText: document.getElementById('comment-text'),
  loginForm: document.getElementById('login-form'),
  registerForm: document.getElementById('register-form'),
  authMessage: document.getElementById('auth-message'),
  dashboardList: document.getElementById('dashboard-list'),
  dashboardForm: document.getElementById('dashboard-form'),
  dashboardTitle: document.getElementById('dashboard-title'),
  dashboardContent: document.getElementById('dashboard-content'),
  dashboardMessage: document.getElementById('dashboard-message'),
  authSection: document.getElementById('auth-section'),
  userBadge: document.getElementById('user-badge'),
  logoutBtn: document.getElementById('logout-btn'),
  dashboardLink: document.getElementById('dashboard-link'),
  postCreateBtn: document.getElementById('post-create-btn'),
  registerPanel: document.getElementById('register-panel'),
  loginPanel: document.getElementById('login-panel'),
  toggleLogin: document.getElementById('toggle-login'),
  toggleRegister: document.getElementById('toggle-register'),
  dashboardTitleHeading: document.getElementById('dashboard-title-heading'),
};

function setHidden(element, hidden) {
  if (element) {
    element.classList.toggle('hidden', hidden);
  }
}

function setAuthState() {
  const user = localStorage.getItem('blogUser');
  const token = getAuthToken();
  if (user && token) {
    if (elements.userBadge) {
      elements.userBadge.textContent = `Signed in as ${user}`;
    }
    setHidden(elements.userBadge, false);
    setHidden(elements.logoutBtn, false);
    setHidden(elements.dashboardLink, false);
  } else {
    setHidden(elements.userBadge, true);
    setHidden(elements.logoutBtn, true);
    setHidden(elements.dashboardLink, true);
  }
}

function showMessage(element, message, isError = false) {
  if (!element) return;
  element.textContent = message;
  element.style.color = isError ? '#ff6b6b' : '#4fd1c5';
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Request failed');
  }
  return data;
}

async function loadPosts() {
  if (!elements.postList) {
    return;
  }

  try {
    const posts = await fetchJson(`${API_BASE}/posts`);
    state.posts = posts;
    renderPosts(posts);
  } catch (error) {
    elements.postList.innerHTML = `<div class="empty-state">${error.message}</div>`;
  }
}

function renderPosts(posts) {
  if (!elements.postList) {
    return;
  }

  if (!posts.length) {
    elements.postList.innerHTML = '<div class="empty-state">No posts yet. Be the first to publish.</div>';
    return;
  }

  elements.postList.innerHTML = posts
    .map(
      (post) => `
        <article class="post-item" data-id="${post.id}">
          <h3>${post.title}</h3>
          <p>${post.content.slice(0, 180)}${post.content.length > 180 ? '…' : ''}</p>
          <div class="meta">By ${post.author} • ${new Date(post.created_at).toLocaleDateString()}</div>
        </article>
      `
    )
    .join('');

  Array.from(elements.postList.querySelectorAll('.post-item')).forEach((item) => {
    item.addEventListener('click', () => openPost(item.dataset.id));
  });
}

async function openPost(id) {
  try {
    const data = await fetchJson(`${API_BASE}/posts/${id}`);
    state.selectedPostId = id;
    if (elements.postTitle) {
      elements.postTitle.textContent = data.post.title;
    }
    if (elements.postMeta) {
      elements.postMeta.textContent = `By ${data.post.author} • ${new Date(data.post.created_at).toLocaleDateString()}`;
    }
    if (elements.postBody) {
      elements.postBody.textContent = data.post.content;
    }

    if (!data.comments.length) {
      if (elements.commentsList) {
        elements.commentsList.innerHTML = '<div class="empty-state">No comments yet. Start the conversation.</div>';
      }
    } else {
      if (elements.commentsList) {
        elements.commentsList.innerHTML = data.comments
        .map(
          (comment) => `
            <div class="comment-item">
              <strong>${comment.username}</strong>
              <div>${comment.comment_text}</div>
              <div class="comment-meta">${new Date(comment.created_at).toLocaleString()}</div>
            </div>
          `
        )
        .join('');
      }
    }

    if (elements.postDetail) {
      elements.postDetail.classList.remove('hidden');
    }
    if (elements.detailContent) {
      elements.detailContent.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  } catch (error) {
    showMessage(elements.authMessage, error.message, true);
  }
}

async function submitComment(event) {
  event.preventDefault();
  if (!state.selectedPostId) {
    showMessage(elements.authMessage, 'Select a post first.', true);
    return;
  }

  try {
    await fetchJson(`${API_BASE}/posts/${state.selectedPostId}/comments`, {
      method: 'POST',
      body: JSON.stringify({
        username: elements.commentName.value.trim(),
        comment_text: elements.commentText.value.trim(),
      }),
    });
    elements.commentForm.reset();
    openPost(state.selectedPostId);
  } catch (error) {
    showMessage(elements.authMessage, error.message, true);
  }
}

async function handleAuthSubmit(event, mode) {
  event.preventDefault();
  const form = mode === 'register' ? elements.registerForm : elements.loginForm;
  if (!form) {
    showMessage(elements.authMessage, 'Authentication form is unavailable.', true);
    return;
  }

  const usernameInput = form.querySelector('input[name="username"]');
  const passwordInput = form.querySelector('input[name="password"]');

  if (!usernameInput || !passwordInput) {
    showMessage(elements.authMessage, 'Authentication fields are missing.', true);
    return;
  }

  const payload = {
    username: usernameInput.value.trim(),
    password: passwordInput.value,
  };

  try {
    const data = await fetchJson(`${API_BASE}/auth/${mode}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    localStorage.setItem('blogToken', data.token);
    localStorage.setItem('blogUser', data.user.username);
    setAuthState();
    showMessage(elements.authMessage, data.message);
    form.reset();
    window.location.href = 'dashboard.html';
  } catch (error) {
    showMessage(elements.authMessage, error.message, true);
  }
}

function logout() {
  localStorage.removeItem('blogToken');
  localStorage.removeItem('blogUser');
  setAuthState();
  window.location.href = 'index.html';
}

async function loadDashboardPosts() {
  const token = localStorage.getItem('blogToken');
  if (!token) {
    window.location.href = 'auth.html';
    return;
  }

  try {
    const posts = await fetchJson(`${API_BASE}/dashboard/posts`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    state.posts = posts;
    renderDashboard(posts);
  } catch (error) {
    showMessage(elements.dashboardMessage, error.message, true);
  }
}

function renderDashboard(posts) {
  if (!posts.length) {
    elements.dashboardList.innerHTML = '<div class="empty-state">You have not published any posts yet.</div>';
    return;
  }

  elements.dashboardList.innerHTML = posts
    .map(
      (post) => `
        <article class="post-item">
          <h3>${post.title}</h3>
          <p>${post.content.slice(0, 140)}${post.content.length > 140 ? '…' : ''}</p>
          <div class="meta">Posted ${new Date(post.created_at).toLocaleDateString()}</div>
          <div class="dashboard-actions" style="margin-top: 0.7rem;">
            <button class="btn-secondary" data-action="edit" data-id="${post.id}">Edit</button>
            <button class="btn-danger" data-action="delete" data-id="${post.id}">Delete</button>
          </div>
        </article>
      `
    )
    .join('');

  Array.from(elements.dashboardList.querySelectorAll('button[data-action="edit"]')).forEach((button) => {
    button.addEventListener('click', () => startEdit(button.dataset.id));
  });
  Array.from(elements.dashboardList.querySelectorAll('button[data-action="delete"]')).forEach((button) => {
    button.addEventListener('click', () => deletePost(button.dataset.id));
  });
}

function resetDashboardForm() {
  state.editingPostId = null;
  if (elements.dashboardForm) {
    elements.dashboardForm.reset();
  }
  if (elements.dashboardTitleHeading) {
    elements.dashboardTitleHeading.textContent = 'Create a New Post';
  }
}

function startEdit(id) {
  const post = state.posts.find((item) => item.id === Number(id)) || null;
  if (!post) {
    return;
  }
  state.editingPostId = Number(id);
  if (elements.dashboardTitle) {
    elements.dashboardTitle.value = post.title;
  }
  if (elements.dashboardContent) {
    elements.dashboardContent.value = post.content;
  }
  if (elements.dashboardTitleHeading) {
    elements.dashboardTitleHeading.textContent = 'Edit Post';
  }
  if (elements.dashboardTitle) {
    elements.dashboardTitle.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

async function submitDashboardPost(event) {
  event.preventDefault();
  const title = elements.dashboardTitle.value.trim();
  const content = elements.dashboardContent.value.trim();

  if (!title || !content) {
    showMessage(elements.dashboardMessage, 'Both title and content are required.', true);
    return;
  }

  try {
    if (state.editingPostId) {
      await fetchJson(`${API_BASE}/dashboard/posts/${state.editingPostId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${localStorage.getItem('blogToken')}` },
        body: JSON.stringify({ title, content }),
      });
    } else {
      await fetchJson(`${API_BASE}/dashboard/posts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('blogToken')}` },
        body: JSON.stringify({ title, content }),
      });
    }

    resetDashboardForm();
    showMessage(elements.dashboardMessage, state.editingPostId ? 'Post updated.' : 'Post created.');
    loadDashboardPosts();
    loadPosts();
  } catch (error) {
    showMessage(elements.dashboardMessage, error.message, true);
  }
}

async function deletePost(id) {
  if (!confirm('Delete this post?')) {
    return;
  }

  try {
    await fetchJson(`${API_BASE}/dashboard/posts/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${localStorage.getItem('blogToken')}` },
    });
    showMessage(elements.dashboardMessage, 'Post deleted.');
    loadDashboardPosts();
    loadPosts();
  } catch (error) {
    showMessage(elements.dashboardMessage, error.message, true);
  }
}

function setupAuthForms() {
  if (elements.registerForm) {
    elements.registerForm.addEventListener('submit', (event) => handleAuthSubmit(event, 'register'));
  }
  if (elements.loginForm) {
    elements.loginForm.addEventListener('submit', (event) => handleAuthSubmit(event, 'login'));
  }

  if (elements.toggleRegister) {
    elements.toggleRegister.addEventListener('click', () => {
      if (elements.registerPanel) {
        elements.registerPanel.classList.add('active');
      }
      if (elements.loginPanel) {
        elements.loginPanel.classList.remove('active');
      }
    });
  }
  if (elements.toggleLogin) {
    elements.toggleLogin.addEventListener('click', () => {
      if (elements.registerPanel) {
        elements.registerPanel.classList.remove('active');
      }
      if (elements.loginPanel) {
        elements.loginPanel.classList.add('active');
      }
    });
  }
}

function setupHomePage() {
  if (!elements.postList) return;
  loadPosts();
  elements.commentForm?.addEventListener('submit', submitComment);
  elements.logoutBtn?.addEventListener('click', logout);
  setAuthState();
}

function setupDashboardPage() {
  if (!elements.dashboardForm) return;
  setAuthState();
  elements.dashboardForm.addEventListener('submit', submitDashboardPost);
  elements.postCreateBtn?.addEventListener('click', () => {
    resetDashboardForm();
    if (elements.dashboardTitle) {
      elements.dashboardTitle.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
  elements.logoutBtn?.addEventListener('click', logout);
  loadDashboardPosts();
  loadPosts();
}

function init() {
  if (document.getElementById('login-form')) {
    setupAuthForms();
  }
  if (document.getElementById('post-list')) {
    setupHomePage();
  }
  if (document.getElementById('dashboard-form')) {
    setupDashboardPage();
  }
}

document.addEventListener('DOMContentLoaded', init);
