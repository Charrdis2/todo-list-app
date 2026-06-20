const taskForm = document.getElementById('taskForm');
const searchInput = document.getElementById('searchInput');
const todayList = document.getElementById('todayList');
const upcomingList = document.getElementById('upcomingList');
const completedList = document.getElementById('completedList');
const emptyState = document.getElementById('emptyState');
const progressbar = document.getElementById('progressbar');
const statCompletion = document.getElementById('stat-completion');
const statTotal = document.getElementById('stat-total');
const statStreak = document.getElementById('stat-streak');
const metricDone = document.getElementById('metric-done');
const metricUpcoming = document.getElementById('metric-upcoming');
const metricCompleted = document.getElementById('metric-completed');
const metricHigh = document.getElementById('metric-priority-high');
const metricMedium = document.getElementById('metric-priority-medium');
const metricLow = document.getElementById('metric-priority-low');
const todayCount = document.getElementById('todayCount');
const upcomingCount = document.getElementById('upcomingCount');
const completedCount = document.getElementById('completedCount');
const themeToggle = document.getElementById('themeToggle');
const modalBackdrop = document.getElementById('modalBackdrop');
const editForm = document.getElementById('editForm');
const cancelEdit = document.getElementById('cancelEdit');
const navItems = document.querySelectorAll('.nav-item');

let tasks = JSON.parse(localStorage.getItem('focusflowTasks') || '[]');
let editTaskId = null;
let dragSource = null;

const defaults = {
  title: document.getElementById('taskTitle'),
  due: document.getElementById('taskDue'),
  category: document.getElementById('taskCategory'),
  priority: document.getElementById('taskPriority'),
  notes: document.getElementById('taskNotes'),
};

const editFields = {
  title: document.getElementById('editTitle'),
  due: document.getElementById('editDue'),
  category: document.getElementById('editCategory'),
  priority: document.getElementById('editPriority'),
  notes: document.getElementById('editNotes'),
};

function saveTasks() {
  localStorage.setItem('focusflowTasks', JSON.stringify(tasks));
}

function buildTaskCard(task) {
  const card = document.createElement('article');
  card.className = `task-card ${task.completed ? 'completed' : ''}`;
  card.draggable = !task.completed;
  card.dataset.id = task.id;
  card.innerHTML = `
    <div class="task-top">
      <div>
        <h4>${task.title}</h4>
        <div class="task-meta">
          <span class="meta-chip category-chip">${task.category}</span>
          <span class="meta-chip priority-${task.priority}">${task.priority}</span>
          ${task.due ? `<span class="meta-chip">Due ${task.due}</span>` : ''}
        </div>
      </div>
      <label class="task-checkbox">
        <input type="checkbox" ${task.completed ? 'checked' : ''} />
      </label>
    </div>
    <p class="task-notes">${task.notes || ''}</p>
    <div class="task-actions">
      <button type="button" class="edit-button">Edit</button>
      <button type="button" class="delete-button">Delete</button>
    </div>
  `;

  const checkbox = card.querySelector('input[type="checkbox"]');
  const editButton = card.querySelector('.edit-button');
  const deleteButton = card.querySelector('.delete-button');

  checkbox.addEventListener('change', () => toggleTaskCompletion(task.id));
  editButton.addEventListener('click', () => openEditModal(task.id));
  deleteButton.addEventListener('click', () => removeTask(task.id));

  card.addEventListener('dragstart', handleDragStart);
  card.addEventListener('dragover', handleDragOver);
  card.addEventListener('drop', handleDrop);
  card.addEventListener('dragend', handleDragEnd);

  return card;
}

function renderTasks() {
  todayList.innerHTML = '';
  upcomingList.innerHTML = '';
  completedList.innerHTML = '';

  const query = searchInput.value.trim().toLowerCase();
  const filtered = tasks.filter((task) => {
    const text = `${task.title} ${task.category} ${task.notes}`.toLowerCase();
    return text.includes(query);
  });

  filtered.forEach((task) => {
    const card = buildTaskCard(task);
    if (task.completed) {
      completedList.appendChild(card);
    } else if (task.due && new Date(task.due) <= new Date()) {
      todayList.appendChild(card);
    } else {
      upcomingList.appendChild(card);
    }
  });

  updateStats(filtered);
  emptyState.classList.toggle('hidden', filtered.length > 0);
}

function updateStats(filtered) {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const upcoming = tasks.filter((task) => !task.completed && (!task.due || new Date(task.due) > new Date())).length;
  const today = tasks.filter((task) => !task.completed && task.due && new Date(task.due) <= new Date()).length;
  const high = tasks.filter((task) => task.priority === 'High').length;
  const medium = tasks.filter((task) => task.priority === 'Medium').length;
  const low = tasks.filter((task) => task.priority === 'Low').length;
  const completionRate = total ? Math.round((completed / total) * 100) : 0;
  const streak = Math.min(7, Math.max(0, Math.floor(completed / 2)));

  statCompletion.textContent = `${completionRate}%`;
  statTotal.textContent = total;
  statStreak.textContent = `${streak}d`;
  metricDone.textContent = today;
  metricUpcoming.textContent = upcoming;
  metricCompleted.textContent = completed;
  metricHigh.textContent = high;
  metricMedium.textContent = medium;
  metricLow.textContent = low;
  todayCount.textContent = today;
  upcomingCount.textContent = upcoming;
  completedCount.textContent = completed;
  progressbar.style.width = `${completionRate}%`;
}

function addTask(task) {
  tasks.unshift(task);
  saveTasks();
  renderTasks();
}

function toggleTaskCompletion(id) {
  tasks = tasks.map((task) => task.id === id ? { ...task, completed: !task.completed } : task);
  saveTasks();
  renderTasks();
}

function removeTask(id) {
  tasks = tasks.filter((task) => task.id !== id);
  saveTasks();
  renderTasks();
}

function openEditModal(id) {
  const task = tasks.find((item) => item.id === id);
  if (!task) return;
  editTaskId = id;
  editFields.title.value = task.title;
  editFields.due.value = task.due || '';
  editFields.category.value = task.category;
  editFields.priority.value = task.priority;
  editFields.notes.value = task.notes;
  modalBackdrop.classList.remove('hidden');
}

function closeEditModal() {
  editTaskId = null;
  modalBackdrop.classList.add('hidden');
}

function updateTask(id, updates) {
  tasks = tasks.map((task) => task.id === id ? { ...task, ...updates } : task);
  saveTasks();
  renderTasks();
}

function handleDragStart(event) {
  dragSource = event.currentTarget;
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', dragSource.dataset.id);
  dragSource.classList.add('dragging');
}

function handleDragOver(event) {
  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
}

function handleDrop(event) {
  event.preventDefault();
  const sourceId = event.dataTransfer.getData('text/plain');
  const target = event.currentTarget;
  if (!sourceId || sourceId === target.dataset.id) return;
  const sourceIndex = tasks.findIndex((task) => task.id === sourceId);
  const targetIndex = tasks.findIndex((task) => task.id === target.dataset.id);
  if (sourceIndex < 0 || targetIndex < 0) return;
  const [movedTask] = tasks.splice(sourceIndex, 1);
  tasks.splice(targetIndex, 0, movedTask);
  saveTasks();
  renderTasks();
}

function handleDragEnd() {
  if (dragSource) dragSource.classList.remove('dragging');
  dragSource = null;
}

function createTaskFromForm() {
  return {
    id: `task-${Date.now()}`,
    title: defaults.title.value.trim(),
    due: defaults.due.value || null,
    category: defaults.category.value,
    priority: defaults.priority.value,
    notes: defaults.notes.value.trim(),
    completed: false,
    createdAt: Date.now(),
  };
}

function clearForm() {
  defaults.title.value = '';
  defaults.due.value = '';
  defaults.notes.value = '';
  defaults.category.value = 'Planning';
  defaults.priority.value = 'Medium';
}

taskForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!defaults.title.value.trim()) return;
  addTask(createTaskFromForm());
  clearForm();
});

searchInput.addEventListener('input', renderTasks);

editForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!editTaskId) return;
  updateTask(editTaskId, {
    title: editFields.title.value.trim(),
    due: editFields.due.value || null,
    category: editFields.category.value,
    priority: editFields.priority.value,
    notes: editFields.notes.value.trim(),
  });
  closeEditModal();
});

cancelEdit.addEventListener('click', closeEditModal);
modalBackdrop.addEventListener('click', (event) => {
  if (event.target === modalBackdrop) closeEditModal();
});

themeToggle.addEventListener('click', () => {
  document.documentElement.classList.toggle('dark-mode');
  const current = document.documentElement.classList.contains('dark-mode');
  localStorage.setItem('focusflowTheme', current ? 'dark' : 'light');
});

navItems.forEach((button) => {
  button.addEventListener('click', () => {
    navItems.forEach((item) => item.classList.remove('active'));
    button.classList.add('active');
    const section = button.dataset.section;
    document.getElementById('todayColumn').scrollIntoView({ behavior: 'smooth' });
  });
});

window.addEventListener('keydown', (event) => {
  if (event.ctrlKey && event.key.toLowerCase() === 'n') {
    defaults.title.focus();
    event.preventDefault();
  }
  if (event.key === 'Escape' && !modalBackdrop.classList.contains('hidden')) {
    closeEditModal();
  }
});

function initializeTheme() {
  const storedTheme = localStorage.getItem('focusflowTheme');
  if (storedTheme === 'dark') {
    document.documentElement.classList.add('dark-mode');
  }
}

function initializeDefaults() {
  const today = new Date().toISOString().slice(0, 10);
  defaults.due.value = today;
}

initializeTheme();
initializeDefaults();
renderTasks();
