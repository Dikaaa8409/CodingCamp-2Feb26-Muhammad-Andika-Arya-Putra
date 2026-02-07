let todos = JSON.parse(localStorage.getItem('todos')) || [];
let currentFilter = 'all';
let currentSort = 'date-asc';
let searchQuery = '';
let editingId = null;

const todoForm = document.getElementById('todoForm');
const taskInput = document.getElementById('taskInput');
const dateInput = document.getElementById('dateInput');
const filterSelect = document.getElementById('filterSelect');
const sortSelect = document.getElementById('sortSelect');
const searchInput = document.getElementById('searchInput');
const todoList = document.getElementById('todoList');
const deleteAllBtn = document.getElementById('deleteAllBtn');
const notificationEl = document.getElementById('notification');

// Theme elements
const primaryColorInput = document.getElementById('primaryColor');
const successColorInput = document.getElementById('successColor');
const dangerColorInput = document.getElementById('dangerColor');
const resetThemeBtn = document.getElementById('resetThemeBtn');

// Set today's date as default
const today = new Date().toISOString().split('T')[0];
dateInput.value = today;

// Load and apply saved theme
function loadTheme() {
    const savedTheme = JSON.parse(localStorage.getItem('theme')) || {};
    const primaryColor = savedTheme.primary || '#667eea';
    const successColor = savedTheme.success || '#48bb78';
    const dangerColor = savedTheme.danger || '#ff6b6b';
    
    applyTheme(primaryColor, successColor, dangerColor);
    primaryColorInput.value = primaryColor;
    successColorInput.value = successColor;
    dangerColorInput.value = dangerColor;
}

// Apply theme colors
function applyTheme(primaryColor, successColor, dangerColor) {
    const root = document.documentElement;
    const primaryDark = adjustColor(primaryColor, -20);
    const successDark = adjustColor(successColor, -20);
    const dangerLight = adjustColor(dangerColor, 15);
    
    root.style.setProperty('--primary-color', primaryColor);
    root.style.setProperty('--primary-dark', primaryDark);
    root.style.setProperty('--success-color', successColor);
    root.style.setProperty('--success-dark', successDark);
    root.style.setProperty('--danger-color', dangerColor);
    root.style.setProperty('--danger-light', dangerLight);
}

// Adjust color brightness
function adjustColor(color, percent) {
    const num = parseInt(color.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) + amt;
    const G = (num >> 8 & 0x00FF) + amt;
    const B = (num & 0x0000FF) + amt;
    return '#' + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
        (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
        (B < 255 ? B < 1 ? 0 : B : 255))
        .toString(16).slice(1);
}

// Save and apply theme
function saveTheme() {
    const theme = {
        primary: primaryColorInput.value,
        success: successColorInput.value,
        danger: dangerColorInput.value
    };
    localStorage.setItem('theme', JSON.stringify(theme));
    applyTheme(theme.primary, theme.success, theme.danger);
}

// Theme event listeners
primaryColorInput.addEventListener('change', saveTheme);
successColorInput.addEventListener('change', saveTheme);
dangerColorInput.addEventListener('change', saveTheme);

resetThemeBtn.addEventListener('click', () => {
    primaryColorInput.value = '#667eea';
    successColorInput.value = '#48bb78';
    dangerColorInput.value = '#ff6b6b';
    saveTheme();
    showNotification('✓ Theme reset to default!', 'success');
});

// Notification function
function showNotification(message, type = 'success') {
    notificationEl.textContent = message;
    notificationEl.className = `notification ${type} show`;
    
    setTimeout(() => {
        notificationEl.classList.remove('show');
    }, 3000);
}

// Event listeners
todoForm.addEventListener('submit', addTodo);
filterSelect.addEventListener('change', (e) => {
    currentFilter = e.target.value;
    renderTodos();
});
sortSelect.addEventListener('change', (e) => {
    currentSort = e.target.value;
    renderTodos();
});
searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value.toLowerCase();
    renderTodos();
});
deleteAllBtn.addEventListener('click', deleteAllTodos);

function addTodo(e) {
    e.preventDefault();
    
    const task = taskInput.value.trim();
    const date = dateInput.value;
    
    if (task === '') return;
    
    if (editingId) {
        // Update existing todo
        const todo = todos.find(t => t.id === editingId);
        if (todo) {
            todo.task = task;
            todo.date = date;
            showNotification('✓ Task updated!', 'success');
            editingId = null;
        }
    } else {
        // Add new todo
        const todo = {
            id: Date.now(),
            task: task,
            date: date,
            completed: false,
            createdAt: new Date().toISOString()
        };
        todos.push(todo);
        showNotification('✓ Task added: ' + task, 'success');
    }
    
    saveTodos();
    renderTodos();
    
    // Reset form
    taskInput.value = '';
    dateInput.value = today;
    taskInput.focus();
}

function deleteTodo(id) {
    const todo = todos.find(t => t.id === id);
    todos = todos.filter(todo => todo.id !== id);
    saveTodos();
    renderTodos();
    showNotification('✓ Task deleted: ' + todo.task, 'success');
}

function editTodo(id) {
    const todo = todos.find(t => t.id === id);
    if (todo) {
        taskInput.value = todo.task;
        dateInput.value = todo.date;
        editingId = id;
        taskInput.focus();
        showNotification('Editing task...', 'success');
    }
}

function toggleComplete(id) {
    const todo = todos.find(t => t.id === id);
    if (todo) {
        todo.completed = !todo.completed;
        saveTodos();
        renderTodos();
        const status = todo.completed ? 'completed' : 'uncompleted';
        showNotification('✓ Task marked as ' + status, 'success');
    }
}

function deleteAllTodos() {
    if (todos.length === 0) {
        showNotification('No tasks to delete', 'error');
        return;
    }
    if (confirm('Are you sure you want to delete all tasks?')) {
        todos = [];
        saveTodos();
        renderTodos();
        showNotification('✓ All tasks deleted!', 'success');
    }
}

function saveTodos() {
    localStorage.setItem('todos', JSON.stringify(todos));
}

function getFilteredTodos() {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    
    let filtered = todos.filter(todo => {
        const todoDate = new Date(todo.date);
        
        // Apply status filter
        if (currentFilter === 'completed') {
            return todo.completed;
        }
        if (currentFilter === 'pending') {
            return !todo.completed;
        }
        
        // For 'all' and date filters, hide completed tasks automatically
        if (currentFilter === 'all') {
            return !todo.completed;
        }
        
        // Apply date filter for pending tasks only
        switch (currentFilter) {
            case 'today':
                return todoDate.toDateString() === now.toDateString() && !todo.completed;
            
            case 'week':
                const weekEnd = new Date(now);
                weekEnd.setDate(weekEnd.getDate() + 7);
                return todoDate >= now && todoDate <= weekEnd && !todo.completed;
            
            case 'overdue':
                return todoDate < now && !todo.completed;
            
            default:
                return !todo.completed;
        }
    });
    
    // Apply search filter
    if (searchQuery) {
        filtered = filtered.filter(todo => 
            todo.task.toLowerCase().includes(searchQuery)
        );
    }
    
    // Apply sorting
    return filtered.sort((a, b) => {
        switch (currentSort) {
            case 'date-asc':
                return new Date(a.date) - new Date(b.date);
            case 'date-desc':
                return new Date(b.date) - new Date(a.date);
            case 'name-asc':
                return a.task.localeCompare(b.task);
            case 'name-desc':
                return b.task.localeCompare(a.task);
            default:
                return 0;
        }
    });
}

function isOverdue(date) {
    const todoDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return todoDate < today;
}

function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString + 'T00:00:00').toLocaleDateString('en-US', options);
}

function renderTodos() {
    const filteredTodos = getFilteredTodos();
    
    // Update stats
    const totalCount = todos.length;
    const completedCount = todos.filter(t => t.completed).length;
    const pendingCount = totalCount - completedCount;
    const progressPercent = totalCount === 0 ? 0 : (completedCount / totalCount) * 100;
    
    document.getElementById('totalTasks').textContent = totalCount;
    document.getElementById('completedTasks').textContent = completedCount;
    document.getElementById('pendingTasks').textContent = pendingCount;
    document.getElementById('progressFill').style.width = progressPercent + '%';
    
    if (filteredTodos.length === 0) {
        todoList.innerHTML = '<div class="empty-message">No tasks to display</div>';
        return;
    }
    
    todoList.innerHTML = filteredTodos.map(todo => {
        const overdue = isOverdue(todo.date) && !todo.completed ? 'overdue' : '';
        const completedClass = todo.completed ? 'completed' : '';
        const status = todo.completed ? 'Completed' : 'Pending';
        const statusClass = todo.completed ? 'completed' : 'pending';
        const completeButtonText = todo.completed ? 'Uncomplete' : 'Complete';
        
        return `
            <div class="todo-item ${overdue} ${completedClass}">
                <div class="todo-content">
                    <div class="todo-task">${escapeHtml(todo.task)}</div>
                    <div class="todo-date">${formatDate(todo.date)}</div>
                </div>
                <span class="todo-status ${statusClass}">${status}</span>
                <div class="todo-actions">
                    <button class="btn-complete" onclick="toggleComplete(${todo.id})">${completeButtonText}</button>
                    <button class="btn-edit" onclick="editTodo(${todo.id})">Edit</button>
                    <button class="btn-delete" onclick="deleteTodo(${todo.id})">Delete</button>
                </div>
            </div>
        `;
    }).join('');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Initial render
loadTheme();
renderTodos();
