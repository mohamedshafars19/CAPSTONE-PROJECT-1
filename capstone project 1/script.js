// ---------- APP STATE ----------
let assignments = [];        // each object: { id, title, dueDate, priority, completed }
let currentFilter = "all";   // 'all', 'pending', 'completed'
let editModeId = null;       // if not null, we are editing this assignment id

// DOM elements
const form = document.getElementById('assignmentForm');
const titleInput = document.getElementById('titleInput');
const dueDateInput = document.getElementById('dueDateInput');
const prioritySelect = document.getElementById('prioritySelect');
const submitBtn = document.getElementById('submitBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const formModeBadge = document.getElementById('formModeBadge');
const assignmentsContainer = document.getElementById('assignmentsContainer');
const statsDisplay = document.getElementById('statsDisplay');
const filterBtns = document.querySelectorAll('.filter-btn');

// Helper: set min date for dueDate to today (UX friendly)
const setMinDate = () => {
    const today = new Date().toISOString().split('T')[0];
    dueDateInput.min = today;
};
setMinDate();

// ----- PERSISTENCE (localStorage) -----
function saveToLocalStorage() {
    localStorage.setItem('capstone_assignments', JSON.stringify(assignments));
}

function loadFromLocalStorage() {
    const stored = localStorage.getItem('capstone_assignments');
    if (stored) {
        assignments = JSON.parse(stored);
    } else {
        // Default seed data to showcase wireframe/demo
        assignments = [
            { id: Date.now() + 1, title: "🎨 Create wireframes & layout planning", dueDate: new Date().toISOString().split('T')[0], priority: "High", completed: false },
            { id: Date.now() + 2, title: "🧩 Implement DOM + validation module", dueDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0], priority: "Medium", completed: false },
            { id: Date.now() + 3, title: "💾 localStorage persistence integration", dueDate: new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0], priority: "Low", completed: true }
        ];
        saveToLocalStorage();
    }
}

// ----- VALIDATION -----
function validateForm() {
    let isValid = true;
    const title = titleInput.value.trim();
    const dueDate = dueDateInput.value;

    // Title validation
    if (!title) {
        document.getElementById('titleError').innerText = "Title is required.";
        isValid = false;
    } else {
        document.getElementById('titleError').innerText = "";
    }

    // Due date validation
    if (!dueDate) {
        document.getElementById('dateError').innerText = "Please select a due date.";
        isValid = false;
    } else {
        document.getElementById('dateError').innerText = "";
    }
    return isValid;
}

function resetFormErrors() {
    document.getElementById('titleError').innerText = "";
    document.getElementById('dateError').innerText = "";
}

// clear form fields
function resetFormFields() {
    titleInput.value = "";
    dueDateInput.value = "";
    prioritySelect.value = "Medium";
    resetFormErrors();
}

// exit edit mode (UI cleanup)
function exitEditMode() {
    editModeId = null;
    submitBtn.innerHTML = "➕ Add Assignment";
    formModeBadge.innerHTML = "➕ ADD MODE";
    cancelEditBtn.style.display = "none";
    resetFormFields();
}

// populate form for editing
function populateFormForEdit(assignment) {
    titleInput.value = assignment.title;
    dueDateInput.value = assignment.dueDate;
    prioritySelect.value = assignment.priority;
    editModeId = assignment.id;
    submitBtn.innerHTML = "✏️ Update Assignment";
    formModeBadge.innerHTML = "✏️ EDIT MODE";
    cancelEditBtn.style.display = "inline-flex";
    resetFormErrors();
}

// ----- CORE CRUD + dynamic rendering -----
function addAssignment(title, dueDate, priority) {
    const newId = Date.now();
    const newAssignment = {
        id: newId,
        title: title.trim(),
        dueDate: dueDate,
        priority: priority,
        completed: false
    };
    assignments.push(newAssignment);
    saveToLocalStorage();
    renderCurrentView();
}

function updateAssignment(id, newTitle, newDueDate, newPriority) {
    const index = assignments.findIndex(item => item.id === id);
    if (index !== -1) {
        assignments[index].title = newTitle.trim();
        assignments[index].dueDate = newDueDate;
        assignments[index].priority = newPriority;
        saveToLocalStorage();
        renderCurrentView();
    }
    exitEditMode();
}

function deleteAssignment(id) {
    assignments = assignments.filter(item => item.id !== id);
    saveToLocalStorage();
    if (editModeId === id) exitEditMode();
    renderCurrentView();
}

function toggleComplete(id) {
    const assignment = assignments.find(item => item.id === id);
    if (assignment) {
        assignment.completed = !assignment.completed;
        saveToLocalStorage();
        renderCurrentView();
    }
}

// FILTER logic
function getFilteredAssignments() {
    if (currentFilter === "all") return [...assignments];
    if (currentFilter === "pending") return assignments.filter(a => !a.completed);
    if (currentFilter === "completed") return assignments.filter(a => a.completed);
    return assignments;
}

// update stats (pending + total)
function updateStats() {
    const total = assignments.length;
    const pendingCount = assignments.filter(a => !a.completed).length;
    statsDisplay.innerHTML = `📊 ${total} task${total !== 1 ? 's' : ''} | ⏳ ${pendingCount} pending`;
}

// render cards dynamically (DOM manipulation heart)
function renderAssignments() {
    const filtered = getFilteredAssignments();
    if (filtered.length === 0) {
        assignmentsContainer.innerHTML = `<div class="empty-state">📭 No assignments match the filter. Add a new one!</div>`;
        updateStats();
        return;
    }

    let cardsHtml = "";
    for (let item of filtered) {
        const dueDateFormatted = item.dueDate ? new Date(item.dueDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : "No date";
        const completedClass = item.completed ? "completed" : "";
        const priorityClass = `priority-${item.priority}`;
        const statusText = item.completed ? "✅ Completed" : "🕒 Pending";

        cardsHtml += `
      <div class="assignment-card ${completedClass}" data-id="${item.id}">
        <div class="card-header">
          <span class="assignment-title">${escapeHtml(item.title)}</span>
          <span class="priority-badge ${priorityClass}">${item.priority}</span>
        </div>
        <div class="due-date">📅 ${dueDateFormatted}</div>
        <div style="font-size:0.7rem; font-weight:500;">${statusText}</div>
        <div class="card-actions">
          <button class="edit-btn" data-id="${item.id}">✏️ Edit</button>
          <button class="delete-btn" data-id="${item.id}">🗑 Delete</button>
          <button class="complete-toggle" data-id="${item.id}">${item.completed ? "↩️ Undo" : "✔️ Complete"}</button>
        </div>
      </div>
    `;
    }
    assignmentsContainer.innerHTML = cardsHtml;
    updateStats();

    // attach event listeners to dynamically created buttons
    document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(btn.dataset.id);
            const assignment = assignments.find(a => a.id === id);
            if (assignment) populateFormForEdit(assignment);
        });
    });
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(btn.dataset.id);
            if (confirm("Delete this assignment?")) deleteAssignment(id);
        });
    });
    document.querySelectorAll('.complete-toggle').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(btn.dataset.id);
            toggleComplete(id);
        });
    });
}

// simple XSS protection
function escapeHtml(str) {
    return str.replace(/[&<>]/g, function (m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    }).replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, function (c) {
        return c;
    });
}

function renderCurrentView() {
    renderAssignments();
}

// ----- FORM HANDLER (submit with validation)-----
function onFormSubmit(e) {
    e.preventDefault();
    const isValid = validateForm();
    if (!isValid) return;

    const title = titleInput.value.trim();
    const dueDate = dueDateInput.value;
    const priority = prioritySelect.value;

    if (editModeId !== null) {
        // UPDATE existing assignment
        updateAssignment(editModeId, title, dueDate, priority);
    } else {
        // ADD new
        addAssignment(title, dueDate, priority);
        resetFormFields();
    }
    // after adding or updating, ensure edit mode exits
    if (editModeId === null) {
        resetFormFields();
    }
    // re-render already called inside methods
}

// cancel edit handler
function onCancelEdit() {
    exitEditMode();
    renderCurrentView(); // re-render to ensure no stale UI
}

// Filter buttons event
function initFilters() {
    filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const filterValue = btn.dataset.filter;
            currentFilter = filterValue;
            // update active class
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderCurrentView();
        });
    });
}

// Additional: listen to localStorage changes across tabs? (nice but optional)
window.addEventListener('storage', (e) => {
    if (e.key === 'capstone_assignments') {
        loadFromLocalStorage();
        if (editModeId) exitEditMode();
        renderCurrentView();
    }
});

// ----- INITIALIZATION -----
function init() {
    loadFromLocalStorage();
    initFilters();
    form.addEventListener('submit', onFormSubmit);
    cancelEditBtn.addEventListener('click', onCancelEdit);
    renderCurrentView();
}

init();