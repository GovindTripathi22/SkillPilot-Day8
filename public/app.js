/* ============================================================================
   SkillPilot Day 8 — To-Do UI API Client
   Consumes the Express/Mongoose REST API:
     GET    /api/todos                 (plus ?completed=true|false)
     POST   /api/todos
     PUT    /api/todos/:id
     PATCH  /api/todos/:id
     DELETE /api/todos/:id
   ============================================================================ */

(() => {
  const API_BASE = '/api/todos';

  const state = {
    todos: [],
    filter: 'all', // 'all' | 'active' | 'completed'
    search: '',
    pendingDeleteId: null
  };

  // DOM References
  const el = {
    apiStatus: document.getElementById('api-status'),
    refreshBtn: document.getElementById('refresh-btn'),
    themeToggle: document.getElementById('theme-toggle'),
    errorBanner: document.getElementById('error-banner'),
    errorMsg: document.getElementById('error-message'),
    retryBtn: document.getElementById('retry-btn'),
    dismissErrBtn: document.getElementById('dismiss-error-btn'),
    createForm: document.getElementById('create-form'),
    newTitle: document.getElementById('new-title'),
    newDesc: document.getElementById('new-description'),
    createBtn: document.getElementById('create-btn'),
    createErr: document.getElementById('create-error'),
    segBtns: document.querySelectorAll('.seg-btn'),
    countAll: document.getElementById('count-all'),
    countActive: document.getElementById('count-active'),
    countCompleted: document.getElementById('count-completed'),
    searchInput: document.getElementById('search-input'),
    clearCompletedBtn: document.getElementById('clear-completed-btn'),
    loadingState: document.getElementById('loading-state'),
    taskList: document.getElementById('task-list'),
    emptyState: document.getElementById('empty-state'),
    emptyTitle: document.getElementById('empty-title'),
    emptySub: document.getElementById('empty-sub'),
    summaryText: document.getElementById('summary-text'),
    editModal: document.getElementById('edit-modal'),
    editForm: document.getElementById('edit-form'),
    editId: document.getElementById('edit-id'),
    editTitle: document.getElementById('edit-title'),
    editDesc: document.getElementById('edit-description'),
    editCompleted: document.getElementById('edit-completed'),
    editErr: document.getElementById('edit-error'),
    saveEditBtn: document.getElementById('save-edit-btn'),
    deleteModal: document.getElementById('delete-modal'),
    deleteTaskName: document.getElementById('delete-task-name'),
    confirmDeleteBtn: document.getElementById('confirm-delete-btn'),
    toast: document.getElementById('toast')
  };

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2400);
  }

  function showError(msg) {
    el.errorMsg.textContent = msg;
    el.errorBanner.hidden = false;
  }

  function clearError() {
    el.errorBanner.hidden = true;
  }

  function setStatus(text, tone = '') {
    el.apiStatus.textContent = text;
    el.apiStatus.className = `brand-sub ${tone}`.trim();
  }

  async function apiRequest(path = '', options = {}) {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    const isJson = (res.headers.get('content-type') || '').includes('application/json');
    const body = isJson ? await res.json() : null;

    if (!res.ok) {
      const message = body?.error?.message || `Request failed (${res.status})`;
      throw new Error(message);
    }
    return body;
  }

  function formatTimestamp(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function getVisibleTodos() {
    const q = state.search.trim().toLowerCase();
    return state.todos.filter((t) => {
      if (state.filter === 'active' && t.completed) return false;
      if (state.filter === 'completed' && !t.completed) return false;
      if (q) {
        const hay = `${t.title || ''} ${t.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function updateCounts() {
    const total = state.todos.length;
    const completed = state.todos.filter((t) => t.completed).length;
    const active = total - completed;
    el.countAll.textContent = String(total);
    el.countActive.textContent = String(active);
    el.countCompleted.textContent = String(completed);
    el.clearCompletedBtn.hidden = completed === 0;
    el.summaryText.textContent = `${active} active · ${completed} completed`;
  }

  function renderTodos() {
    updateCounts();
    const items = getVisibleTodos();
    el.loadingState.hidden = true;
    el.taskList.innerHTML = '';

    if (items.length === 0) {
      el.taskList.hidden = true;
      el.emptyState.hidden = false;
      if (state.search.trim()) {
        el.emptyTitle.textContent = 'No matching tasks';
        el.emptySub.textContent = `Nothing matched "${state.search.trim()}". Try clearing the search box.`;
      } else if (state.filter === 'active') {
        el.emptyTitle.textContent = 'All caught up';
        el.emptySub.textContent = 'There are no active tasks remaining.';
      } else if (state.filter === 'completed') {
        el.emptyTitle.textContent = 'No completed tasks';
        el.emptySub.textContent = 'Check off a task to move it here.';
      } else {
        el.emptyTitle.textContent = 'No tasks yet';
        el.emptySub.textContent = 'Create your first task above to store it via POST /api/todos.';
      }
      return;
    }

    el.emptyState.hidden = true;
    el.taskList.hidden = false;

    const frag = document.createDocumentFragment();
    items.forEach((todo) => {
      const li = document.createElement('li');
      li.className = `task-item${todo.completed ? ' is-completed' : ''}`;
      li.dataset.id = todo._id;

      // Toggle checkbox button
      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'task-check';
      checkBtn.setAttribute('aria-label', todo.completed ? `Mark "${todo.title}" incomplete` : `Mark "${todo.title}" completed`);
      checkBtn.innerHTML = '<svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M3 8.2L6.3 11.5L13 4.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      checkBtn.addEventListener('click', () => handleToggle(todo, li));

      // Body
      const body = document.createElement('div');
      body.className = 'task-body';

      const title = document.createElement('div');
      title.className = 'task-title';
      title.textContent = todo.title;
      body.appendChild(title);

      if (todo.description) {
        const desc = document.createElement('p');
        desc.className = 'task-desc';
        desc.textContent = todo.description;
        body.appendChild(desc);
      }

      const meta = document.createElement('div');
      meta.className = 'task-meta';
      const created = formatTimestamp(todo.createdAt);
      const updated = formatTimestamp(todo.updatedAt);
      if (created) {
        const cSpan = document.createElement('span');
        cSpan.textContent = `Created ${created}`;
        meta.appendChild(cSpan);
      }
      if (updated && updated !== created) {
        const uSpan = document.createElement('span');
        uSpan.textContent = `Updated ${updated}`;
        meta.appendChild(uSpan);
      }
      if (meta.childNodes.length) body.appendChild(meta);

      // Action buttons
      const actions = document.createElement('div');
      actions.className = 'task-actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'row-btn';
      editBtn.title = 'Edit task';
      editBtn.setAttribute('aria-label', `Edit "${todo.title}"`);
      editBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>';
      editBtn.addEventListener('click', () => openEditModal(todo));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'row-btn danger';
      delBtn.title = 'Delete task';
      delBtn.setAttribute('aria-label', `Delete "${todo.title}"`);
      delBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';
      delBtn.addEventListener('click', () => openDeleteModal(todo));

      actions.append(editBtn, delBtn);
      li.append(checkBtn, body, actions);
      frag.appendChild(li);
    });

    el.taskList.appendChild(frag);
  }

  // ---- CRUD Handlers ----
  async function loadTodos({ silent = false } = {}) {
    clearError();
    if (!silent) {
      el.loadingState.hidden = false;
      el.taskList.hidden = true;
      el.emptyState.hidden = true;
    }
    el.refreshBtn.classList.add('spinning');
    try {
      const data = await apiRequest('');
      state.todos = Array.isArray(data) ? data : [];
      setStatus('Connected to /api/todos', 'ok');
      renderTodos();
    } catch (err) {
      el.loadingState.hidden = true;
      setStatus('API disconnected', 'err');
      showError(`Failed to load tasks: ${err.message}`);
      renderTodos();
    } finally {
      el.refreshBtn.classList.remove('spinning');
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    el.createErr.hidden = true;
    clearError();

    const title = el.newTitle.value.trim();
    const description = el.newDesc.value.trim();
    if (!title) {
      el.createErr.textContent = 'Please enter a task title.';
      el.createErr.hidden = false;
      el.newTitle.focus();
      return;
    }

    el.createBtn.disabled = true;
    try {
      const created = await apiRequest('', {
        method: 'POST',
        body: JSON.stringify({ title, description, completed: false })
      });
      state.todos.unshift(created);
      el.createForm.reset();
      el.newTitle.focus();
      renderTodos();
      showToast('Task created');
    } catch (err) {
      el.createErr.textContent = err.message;
      el.createErr.hidden = false;
    } finally {
      el.createBtn.disabled = false;
    }
  }

  async function handleToggle(todo, rowEl) {
    clearError();
    rowEl.classList.add('is-busy');
    try {
      const updated = await apiRequest(`/${encodeURIComponent(todo._id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed: !todo.completed })
      });
      state.todos = state.todos.map((t) => (t._id === updated._id ? updated : t));
      renderTodos();
      showToast(updated.completed ? 'Task completed' : 'Marked active');
    } catch (err) {
      showError(`Could not update task: ${err.message}`);
      rowEl.classList.remove('is-busy');
    }
  }

  function openEditModal(todo) {
    el.editErr.hidden = true;
    el.editId.value = todo._id;
    el.editTitle.value = todo.title || '';
    el.editDesc.value = todo.description || '';
    el.editCompleted.checked = Boolean(todo.completed);
    el.editModal.hidden = false;
    el.editTitle.focus();
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    el.editErr.hidden = true;
    clearError();

    const id = el.editId.value;
    const title = el.editTitle.value.trim();
    const description = el.editDesc.value.trim();
    const completed = el.editCompleted.checked;
    if (!title) {
      el.editErr.textContent = 'Title cannot be empty.';
      el.editErr.hidden = false;
      el.editTitle.focus();
      return;
    }

    el.saveEditBtn.disabled = true;
    try {
      const updated = await apiRequest(`/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify({ title, description, completed })
      });
      state.todos = state.todos.map((t) => (t._id === updated._id ? updated : t));
      el.editModal.hidden = true;
      renderTodos();
      showToast('Task updated');
    } catch (err) {
      el.editErr.textContent = err.message;
      el.editErr.hidden = false;
    } finally {
      el.saveEditBtn.disabled = false;
    }
  }

  function openDeleteModal(todo) {
    state.pendingDeleteId = todo._id;
    el.deleteTaskName.textContent = `"${todo.title}"`;
    el.deleteModal.hidden = false;
    el.confirmDeleteBtn.focus();
  }

  async function handleConfirmDelete() {
    const id = state.pendingDeleteId;
    if (!id) return;
    el.confirmDeleteBtn.disabled = true;
    clearError();
    try {
      await apiRequest(`/${encodeURIComponent(id)}`, { method: 'DELETE' });
      state.todos = state.todos.filter((t) => t._id !== id);
      el.deleteModal.hidden = true;
      state.pendingDeleteId = null;
      renderTodos();
      showToast('Task deleted');
    } catch (err) {
      el.deleteModal.hidden = true;
      showError(`Could not delete task: ${err.message}`);
    } finally {
      el.confirmDeleteBtn.disabled = false;
    }
  }

  async function handleClearCompleted() {
    const done = state.todos.filter((t) => t.completed);
    if (done.length === 0) return;
    el.clearCompletedBtn.disabled = true;
    clearError();
    try {
      await Promise.all(done.map((t) => apiRequest(`/${encodeURIComponent(t._id)}`, { method: 'DELETE' })));
      const removed = new Set(done.map((t) => t._id));
      state.todos = state.todos.filter((t) => !removed.has(t._id));
      renderTodos();
      showToast(`Deleted ${done.length} completed task${done.length === 1 ? '' : 's'}`);
    } catch (err) {
      showError(`Could not clear completed tasks: ${err.message}`);
      loadTodos({ silent: true });
    } finally {
      el.clearCompletedBtn.disabled = false;
    }
  }

  // ---- Wire Events ----
  el.createForm.addEventListener('submit', handleCreate);
  el.editForm.addEventListener('submit', handleSaveEdit);
  el.confirmDeleteBtn.addEventListener('click', handleConfirmDelete);
  el.clearCompletedBtn.addEventListener('click', handleClearCompleted);
  el.refreshBtn.addEventListener('click', () => loadTodos({ silent: true }));
  el.retryBtn.addEventListener('click', () => loadTodos());
  el.dismissErrBtn.addEventListener('click', clearError);

  el.segBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filter = btn.dataset.filter;
      el.segBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderTodos();
    });
  });

  el.searchInput.addEventListener('input', () => {
    state.search = el.searchInput.value;
    renderTodos();
  });

  document.querySelectorAll('[data-close-modal]').forEach((node) => {
    node.addEventListener('click', () => {
      const target = document.getElementById(node.dataset.closeModal);
      if (target) target.hidden = true;
      if (node.dataset.closeModal === 'delete-modal') state.pendingDeleteId = null;
    });
  });

  el.themeToggle.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('todo-theme', next);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      el.editModal.hidden = true;
      el.deleteModal.hidden = true;
      state.pendingDeleteId = null;
    } else if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
      e.preventDefault();
      el.searchInput.focus();
    }
  });

  loadTodos();
})();
