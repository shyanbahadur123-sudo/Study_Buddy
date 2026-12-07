

// These names are used to save data in the browser.
const ASSIGNMENTS_KEY = "deadlineBuddy_assignments";
const SUBJECTS_KEY = "deadlineBuddy_subjects";

const PRIORITIES = ["Low", "Medium", "High"];
const STATUSES = ["Pending", "In Progress", "Completed"];

// Main application data
let assignments = [];
let subjects = [];
let currentPage = "dashboard";
let editingId = null;
let notificationTimer;


// --------------------------------------------------
// 1. LOCAL STORAGE
// --------------------------------------------------

// Load saved data. Return an empty array if storage is empty.
function loadData(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Could not load saved data:", error);
    return [];
  }
}

// Save data in the browser.
function saveData(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    showNotification("Could not save data. Check your browser storage.", "error");
  }
}


// --------------------------------------------------
// 2. DATE FUNCTIONS
// --------------------------------------------------

// Get today's date in YYYY-MM-DD format.
function todayString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Convert a date string into a local Date object.
// This avoids timezone problems with new Date("YYYY-MM-DD").
function parseDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  // JavaScript can automatically change invalid dates, so check them.
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

// Display dates in a more readable format.
function formatDate(value) {
  const date = parseDate(value);

  if (!date) return value;

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

// Find out how close an assignment is to its deadline.
function getDeadline(assignment) {
  if (assignment.status === "Completed") {
    return {
      label: "Completed",
      className: "badge-completed",
      overdue: false
    };
  }

  const dueDate = parseDate(assignment.dueDate);

  if (!dueDate) {
    return {
      label: "Invalid Date",
      className: "badge-later",
      overdue: false
    };
  }

  const today = parseDate(todayString());
  const difference = Math.round(
    (dueDate - today) / (1000 * 60 * 60 * 24)
  );

  if (difference < 0) {
    return { label: "Overdue", className: "badge-overdue", overdue: true };
  }

  if (difference === 0) {
    return { label: "Due Today", className: "badge-today", overdue: false };
  }

  if (difference === 1) {
    return { label: "Due Tomorrow", className: "badge-tomorrow", overdue: false };
  }

  if (difference <= 7) {
    return { label: "Upcoming", className: "badge-upcoming", overdue: false };
  }

  return { label: "Later", className: "badge-later", overdue: false };
}


// --------------------------------------------------
// 3. NOTIFICATIONS
// --------------------------------------------------

function showNotification(message, type = "info") {
  const banner = document.getElementById("statusMessage");

  banner.textContent = message;
  banner.className = `status-banner ${type}`;

  clearTimeout(notificationTimer);

  notificationTimer = setTimeout(() => {
    banner.classList.add("hidden");
  }, 4000);
}


// --------------------------------------------------
// 4. FORM VALIDATION
// --------------------------------------------------

function showError(id, message) {
  const element = document.getElementById(id);
  element.textContent = message;
  element.classList.remove("hidden");
}

function clearFormErrors() {
  [
    "titleError",
    "subjectFieldError",
    "dueDateError",
    "priorityError",
    "statusError",
    "descriptionError"
  ].forEach(id => {
    const element = document.getElementById(id);
    element.textContent = "";
    element.classList.add("hidden");
  });
}

// Check all assignment form fields before saving.
function validateForm() {
  clearFormErrors();

  const title = document.getElementById("assignmentTitle").value.trim();
  const subject = document.getElementById("assignmentSubject").value;
  const dueDate = document.getElementById("assignmentDueDate").value;
  const priority = document.getElementById("assignmentPriority").value;
  const status = document.getElementById("assignmentStatus").value;
  const description = document.getElementById("assignmentDescription").value.trim();

  let valid = true;

  if (!title) {
    showError("titleError", "Please enter an assignment title.");
    valid = false;
  }

  if (title.length > 100) {
    showError("titleError", "Title cannot exceed 100 characters.");
    valid = false;
  }

  if (!subjects.includes(subject)) {
    showError("subjectFieldError", "Please select a valid subject.");
    valid = false;
  }

  if (!parseDate(dueDate)) {
    showError("dueDateError", "Please select a valid due date.");
    valid = false;
  }

  if (!PRIORITIES.includes(priority)) {
    showError("priorityError", "Please select a valid priority.");
    valid = false;
  }

  if (!STATUSES.includes(status)) {
    showError("statusError", "Please select a valid status.");
    valid = false;
  }

  if (description.length > 500) {
    showError("descriptionError", "Description cannot exceed 500 characters.");
    valid = false;
  }

  return valid;
}


// --------------------------------------------------
// 5. ADD, EDIT AND DELETE ASSIGNMENTS
// --------------------------------------------------

// Get the information entered in the assignment form.
function getFormData() {
  return {
    title: document.getElementById("assignmentTitle").value.trim(),
    subject: document.getElementById("assignmentSubject").value,
    dueDate: document.getElementById("assignmentDueDate").value,
    priority: document.getElementById("assignmentPriority").value,
    status: document.getElementById("assignmentStatus").value,
    description: document.getElementById("assignmentDescription").value.trim()
  };
}

function addAssignment() {
  const assignment = {
    id: Date.now(),
    ...getFormData(),
    createdAt: todayString(),
    updatedAt: todayString()
  };

  assignments.push(assignment);
  saveData(ASSIGNMENTS_KEY, assignments);

  closeAssignmentModal();
  refreshAllViews();

  showNotification("Assignment added successfully.", "success");
}

function editAssignment(id) {
  const assignment = assignments.find(item => item.id === id);

  if (!assignment) {
    showNotification("Assignment could not be found.", "error");
    return;
  }

  Object.assign(assignment, getFormData());
  assignment.updatedAt = todayString();

  saveData(ASSIGNMENTS_KEY, assignments);

  closeAssignmentModal();
  refreshAllViews();

  showNotification("Assignment updated successfully.", "success");
}

function deleteAssignment(id) {
  const assignment = assignments.find(item => item.id === id);

  if (!assignment) return;

  if (!confirm(`Delete "${assignment.title}"?`)) return;

  assignments = assignments.filter(item => item.id !== id);

  saveData(ASSIGNMENTS_KEY, assignments);
  refreshAllViews();

  showNotification("Assignment deleted.", "info");
}

// Change status directly from the assignments table.
function changeAssignmentStatus(id, newStatus) {
  if (!STATUSES.includes(newStatus)) return;

  const assignment = assignments.find(item => item.id === id);

  if (!assignment) return;

  assignment.status = newStatus;
  assignment.updatedAt = todayString();

  saveData(ASSIGNMENTS_KEY, assignments);
  refreshAllViews();

  showNotification("Assignment status updated.", "success");
}


// --------------------------------------------------
// 6. SUBJECT MANAGEMENT
// --------------------------------------------------

function addSubject(name) {
  const cleanName = name.trim();
  const error = document.getElementById("subjectError");

  error.textContent = "";
  error.classList.add("hidden");

  if (!cleanName) {
    showError("subjectError", "Please enter a subject name.");
    return false;
  }

  if (cleanName.length > 60) {
    showError("subjectError", "Subject name cannot exceed 60 characters.");
    return false;
  }

  const exists = subjects.some(
    subject => subject.toLowerCase() === cleanName.toLowerCase()
  );

  if (exists) {
    showError("subjectError", "This subject already exists.");
    return false;
  }

  subjects.push(cleanName);
  subjects.sort();

  saveData(SUBJECTS_KEY, subjects);
  refreshAllViews();

  showNotification("Subject added successfully.", "success");
  return true;
}

function deleteSubject(name) {
  const isUsed = assignments.some(item => item.subject === name);

  if (isUsed) {
    showNotification("This subject is being used by an assignment.", "error");
    return;
  }

  if (!confirm(`Delete subject "${name}"?`)) return;

  subjects = subjects.filter(subject => subject !== name);

  saveData(SUBJECTS_KEY, subjects);
  refreshAllViews();

  showNotification("Subject deleted.", "info");
}

// Update both subject dropdowns.
function populateSubjectDropdowns() {
  const filter = document.getElementById("subjectFilter");
  const assignment = document.getElementById("assignmentSubject");

  const oldFilter = filter.value;
  const oldSubject = assignment.value;

  filter.innerHTML = '<option value="All">All</option>';
  assignment.innerHTML = '<option value="">Select a subject...</option>';

  subjects.forEach(subject => {
    filter.add(new Option(subject, subject));
    assignment.add(new Option(subject, subject));
  });

  filter.value = subjects.includes(oldFilter) ? oldFilter : "All";
  assignment.value = subjects.includes(oldSubject) ? oldSubject : "";
}

// Display all subjects and their assignment counts.
function renderSubjects() {
  const container = document.getElementById("subjectsList");
  const count = document.getElementById("subjectsTotalCount");

  container.innerHTML = "";
  count.textContent = `${subjects.length} ${subjects.length === 1 ? "subject" : "subjects"}`;

  if (subjects.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <p class="empty-state-title">No subjects yet</p>
        <p class="empty-state-text">Add your first subject to get started.</p>
      </div>`;
    return;
  }

  subjects.forEach(subject => {
    const total = assignments.filter(item => item.subject === subject).length;

    const row = document.createElement("div");
    row.className = "subject-item";

    const info = document.createElement("div");
    const name = document.createElement("div");
    const amount = document.createElement("div");

    name.className = "subject-item-name";
    name.textContent = subject;

    amount.className = "subject-item-count";
    amount.textContent = `${total} ${total === 1 ? "assignment" : "assignments"}`;

    info.append(name, amount);

    const actions = document.createElement("div");
    actions.className = "subject-item-actions";

    const viewButton = document.createElement("button");
    viewButton.type = "button";
    viewButton.className = "btn btn-secondary btn-sm";
    viewButton.textContent = "View Assignments";

    viewButton.addEventListener("click", () => {
      switchPage("all");
      document.getElementById("subjectFilter").value = subject;
      renderAssignments();
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "btn-action-delete";
    deleteButton.textContent = "Delete";
    deleteButton.disabled = total > 0;
    deleteButton.title = total > 0 ? "Subject is currently in use" : "Delete subject";

    deleteButton.addEventListener("click", () => deleteSubject(subject));

    actions.append(viewButton, deleteButton);
    row.append(info, actions);
    container.appendChild(row);
  });
}


// --------------------------------------------------
// 7. SEARCH, FILTER AND SORT
// --------------------------------------------------

function filterAssignments() {
  const search = document.getElementById("searchInput").value.trim().toLowerCase();
  const status = document.getElementById("statusFilter").value;
  const priority = document.getElementById("priorityFilter").value;
  const subject = document.getElementById("subjectFilter").value;
  const sort = document.getElementById("sortSelect").value;

  const result = assignments.filter(item => {
    const text = `${item.title} ${item.subject} ${item.description || ""}`.toLowerCase();

    const matchesSearch = text.includes(search);
    const deadline = getDeadline(item);

    const matchesStatus = status === "All" ||
      (status === "Overdue" ? deadline.overdue : item.status === status);

    const matchesPriority = priority === "All" || item.priority === priority;
    const matchesSubject = subject === "All" || item.subject === subject;

    return matchesSearch && matchesStatus && matchesPriority && matchesSubject;
  });

  const priorityOrder = { High: 1, Medium: 2, Low: 3 };

  // Sorting only changes the filtered copy, not the original assignments.
  result.sort((a, b) => {
    if (sort === "latest") return b.dueDate.localeCompare(a.dueDate);
    if (sort === "priority") {
      return priorityOrder[a.priority] - priorityOrder[b.priority] ||
        a.dueDate.localeCompare(b.dueDate);
    }
    if (sort === "alphabetical") return a.title.localeCompare(b.title);
    if (sort === "recent") return b.id - a.id;

    return a.dueDate.localeCompare(b.dueDate);
  });

  return result;
}

function resetFilters() {
  document.getElementById("searchInput").value = "";
  document.getElementById("priorityFilter").value = "All";
  document.getElementById("subjectFilter").value = "All";
  document.getElementById("sortSelect").value = "earliest";

  const statusPages = {
    pending: "Pending",
    "in-progress": "In Progress",
    completed: "Completed",
    overdue: "Overdue"
  };

  document.getElementById("statusFilter").value =
    statusPages[currentPage] || "All";

  renderAssignments();
}


// --------------------------------------------------
// 8. DISPLAY ASSIGNMENTS
// --------------------------------------------------

function renderAssignments() {
  const table = document.getElementById("assignmentsTable");
  const body = document.getElementById("assignmentsTableBody");
  const empty = document.getElementById("assignmentsEmptyState");
  const count = document.getElementById("assignmentsResultCount");

  const list = filterAssignments();

  body.innerHTML = "";
  count.textContent = `${list.length} ${list.length === 1 ? "assignment" : "assignments"}`;

  if (list.length === 0) {
    table.classList.add("hidden");
    empty.classList.remove("hidden");
    empty.innerHTML = "";

    const heading = document.createElement("p");
    heading.className = "empty-state-title";

    const message = document.createElement("p");
    message.className = "empty-state-text";

    const button = document.createElement("button");
    button.type = "button";

    if (assignments.length === 0) {
      heading.textContent = "No assignments yet";
      message.textContent = "Add your first assignment to start tracking deadlines.";
      button.className = "btn btn-primary";
      button.textContent = "Add Assignment";
      button.addEventListener("click", () => openAssignmentModal());
    } else {
      heading.textContent = "No matching assignments";
      message.textContent = "Try changing your search or filters.";
      button.className = "btn btn-secondary";
      button.textContent = "Reset Filters";
      button.addEventListener("click", resetFilters);
    }

    empty.append(heading, message, button);
    return;
  }

  table.classList.remove("hidden");
  empty.classList.add("hidden");

  list.forEach(item => {
    const deadline = getDeadline(item);
    const row = document.createElement("tr");

    // Assignment title and description
    const titleCell = document.createElement("td");
    titleCell.dataset.label = "Assignment";

    const title = document.createElement("div");
    title.className = "assignment-title-text";
    title.textContent = item.title;

    if (item.status === "Completed") title.classList.add("is-completed");

    titleCell.appendChild(title);

    if (item.description) {
      const description = document.createElement("div");
      description.className = "assignment-desc-text";
      description.textContent = item.description;
      titleCell.appendChild(description);
    }

    // Subject
    const subjectCell = document.createElement("td");
    subjectCell.dataset.label = "Subject";

    const subjectPill = document.createElement("span");
    subjectPill.className = "subject-pill";
    subjectPill.textContent = item.subject;
    subjectCell.appendChild(subjectPill);

    // Due date
    const dateCell = document.createElement("td");
    dateCell.dataset.label = "Due Date";
    dateCell.textContent = formatDate(item.dueDate);

    // Deadline label
    const deadlineCell = document.createElement("td");
    deadlineCell.dataset.label = "Deadline";

    const badge = document.createElement("span");
    badge.className = `badge ${deadline.className}`;
    badge.textContent = deadline.label;
    deadlineCell.appendChild(badge);

    // Priority
    const priorityCell = document.createElement("td");
    priorityCell.dataset.label = "Priority";

    const priorityBadge = document.createElement("span");
    priorityBadge.className = `badge priority-${item.priority.toLowerCase()}`;
    priorityBadge.textContent = item.priority;
    priorityCell.appendChild(priorityBadge);

    // Status dropdown
    const statusCell = document.createElement("td");
    statusCell.dataset.label = "Status";

    const select = document.createElement("select");
    select.className = "status-select-inline";
    select.setAttribute("aria-label", `Status for ${item.title}`);

    STATUSES.forEach(status => {
      const option = new Option(status, status);
      select.add(option);
    });

    select.value = item.status;
    select.addEventListener("change", () => {
      changeAssignmentStatus(item.id, select.value);
    });

    statusCell.appendChild(select);

    // Edit and delete buttons
    const actionCell = document.createElement("td");
    actionCell.dataset.label = "Actions";
    actionCell.className = "row-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "btn-action-edit";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => openAssignmentModal(item.id));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "btn-action-delete";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteAssignment(item.id));

    actionCell.append(editButton, deleteButton);

    row.append(
      titleCell,
      subjectCell,
      dateCell,
      deadlineCell,
      priorityCell,
      statusCell,
      actionCell
    );

    body.appendChild(row);
  });
}


// --------------------------------------------------
// 9. DASHBOARD
// --------------------------------------------------

function createDashboardItem(item, label, badgeClass) {
  const row = document.createElement("div");
  row.className = "compact-item";

  const main = document.createElement("div");
  main.className = "compact-item-main";

  const title = document.createElement("div");
  title.className = "compact-item-title";
  title.textContent = item.title;

  const meta = document.createElement("div");
  meta.className = "compact-item-meta";
  meta.textContent = `${item.subject} · Due ${formatDate(item.dueDate)}`;

  const badge = document.createElement("span");
  badge.className = `badge ${badgeClass}`;
  badge.textContent = label;

  main.append(title, meta);
  row.append(main, badge);

  return row;
}

function updateDashboard() {
  const total = assignments.length;

  const pending = assignments.filter(item => item.status === "Pending").length;
  const progress = assignments.filter(item => item.status === "In Progress").length;
  const completed = assignments.filter(item => item.status === "Completed").length;

  const overdue = assignments.filter(item => getDeadline(item).overdue).length;

  const percentage = total ? Math.round((completed / total) * 100) : 0;

  // Update the dashboard numbers.
  const values = {
    statTotal: total,
    statPending: pending,
    statInProgress: progress,
    statCompleted: completed,
    statOverdue: overdue,
    navCountAll: total,
    navCountPending: pending,
    navCountInProgress: progress,
    navCountCompleted: completed,
    navCountOverdue: overdue,
    navCountSubjects: subjects.length,
    completionPercentage: `${percentage}%`
  };

  Object.entries(values).forEach(([id, value]) => {
    document.getElementById(id).textContent = value;
  });

  document.getElementById("progressDetailText").textContent =
    `${completed} of ${total} ${total === 1 ? "assignment" : "assignments"} completed`;

  document.getElementById("progressBarFill").style.width = `${percentage}%`;
  document.getElementById("progressBarTrack").setAttribute("aria-valuenow", percentage);

  // Show a short summary of the student's workload.
  const summary = total === 0
    ? "You have no assignments yet. Add your first assignment to get started."
    : overdue > 0
      ? `You have ${overdue} overdue assignments and ${pending + progress} active tasks.`
      : completed === total
        ? "All your assignments are completed. Great work!"
        : `You have ${pending + progress} active assignments remaining.`;

  document.getElementById("dashboardSummaryText").textContent = summary;

  // Upcoming deadlines: incomplete assignments, earliest date first.
  const upcoming = assignments
    .filter(item => item.status !== "Completed")
    .slice()
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  const upcomingBox = document.getElementById("upcomingDeadlinesList");
  upcomingBox.innerHTML = "";

  if (upcoming.length === 0) {
    upcomingBox.textContent = "No upcoming deadlines.";
  } else {
    upcoming.forEach(item => {
      const deadline = getDeadline(item);
      upcomingBox.appendChild(
        createDashboardItem(item, deadline.label, deadline.className)
      );
    });
  }

  // Recently added assignments.
  const recent = assignments.slice().sort((a, b) => b.id - a.id).slice(0, 5);
  const recentBox = document.getElementById("recentlyAddedList");

  recentBox.innerHTML = "";

  if (recent.length === 0) {
    recentBox.textContent = "Your recent assignments will appear here.";
  } else {
    recent.forEach(item => {
      const deadline = getDeadline(item);
      recentBox.appendChild(
        createDashboardItem(item, deadline.label, deadline.className)
      );
    });
  }
}


// --------------------------------------------------
// 10. REFRESH ALL VIEWS
// --------------------------------------------------

function refreshAllViews() {
  populateSubjectDropdowns();
  updateDashboard();
  renderAssignments();
  renderSubjects();
}


// --------------------------------------------------
// 11. ASSIGNMENT MODAL
// --------------------------------------------------

function openAssignmentModal(id = null) {
  const form = document.getElementById("assignmentForm");

  clearFormErrors();
  populateSubjectDropdowns();

  document.getElementById("inlineSubjectBox").classList.add("hidden");
  document.getElementById("inlineSubjectInput").value = "";

  form.reset();

  editingId = id;

  if (id === null) {
    document.getElementById("modalTitle").textContent = "Add Assignment";
    document.getElementById("saveAssignmentBtn").textContent = "Save Assignment";
    document.getElementById("assignmentDueDate").value = todayString();
    document.getElementById("assignmentPriority").value = "Medium";
    document.getElementById("assignmentStatus").value = "Pending";
    document.getElementById("descriptionCharCount").textContent = "0 / 500";
  } else {
    const item = assignments.find(assignment => assignment.id === id);

    if (!item) return;

    document.getElementById("modalTitle").textContent = "Edit Assignment";
    document.getElementById("saveAssignmentBtn").textContent = "Update Assignment";

    document.getElementById("assignmentTitle").value = item.title;
    document.getElementById("assignmentSubject").value = item.subject;
    document.getElementById("assignmentDueDate").value = item.dueDate;
    document.getElementById("assignmentPriority").value = item.priority;
    document.getElementById("assignmentStatus").value = item.status;
    document.getElementById("assignmentDescription").value = item.description || "";

    document.getElementById("descriptionCharCount").textContent =
      `${(item.description || "").length} / 500`;
  }

  document.getElementById("assignmentModal").classList.remove("hidden");
  document.getElementById("assignmentTitle").focus();
}

function closeAssignmentModal() {
  document.getElementById("assignmentModal").classList.add("hidden");
  editingId = null;
}


// --------------------------------------------------
// 12. PAGE NAVIGATION
// --------------------------------------------------

function switchPage(page) {
  currentPage = page;

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  document.querySelectorAll(".view-section").forEach(view => {
    view.classList.remove("active");
  });

  const pageNames = {
    dashboard: "Dashboard",
    subjects: "Subjects",
    settings: "Settings",
    all: "All Assignments",
    pending: "Pending Assignments",
    "in-progress": "In Progress Assignments",
    completed: "Completed Assignments",
    overdue: "Overdue Assignments"
  };

  document.getElementById("pageTitle").textContent = pageNames[page] || "Dashboard";

  if (page === "dashboard") {
    document.getElementById("dashboardView").classList.add("active");
  } else if (page === "subjects") {
    document.getElementById("subjectsView").classList.add("active");
  } else if (page === "settings") {
    document.getElementById("settingsView").classList.add("active");
  } else {
    document.getElementById("assignmentsView").classList.add("active");

    const statusPages = {
      pending: "Pending",
      "in-progress": "In Progress",
      completed: "Completed",
      overdue: "Overdue"
    };

    document.getElementById("statusFilter").value = statusPages[page] || "All";
    renderAssignments();
  }

  closeMobileSidebar();
}


// --------------------------------------------------
// 13. BACKUP AND RESTORE
// --------------------------------------------------

function exportData() {
  const backup = {
    app: "Deadline Buddy",
    version: 1,
    exportedAt: todayString(),
    subjects,
    assignments
  };

  const file = new Blob([JSON.stringify(backup, null, 2)], {
    type: "application/json"
  });

  const url = URL.createObjectURL(file);
  const link = document.createElement("a");

  link.href = url;
  link.download = `deadline-buddy-backup-${todayString()}.json`;
  link.click();

  URL.revokeObjectURL(url);
  showNotification("Backup exported successfully.", "success");
}

// Check imported data before replacing the existing data.
function validateBackup(data) {
  if (!data || !Array.isArray(data.subjects) || !Array.isArray(data.assignments)) {
    return false;
  }

  const validSubjects = data.subjects.every(
    item => typeof item === "string" && item.trim().length > 0 && item.trim().length <= 60
  );

  if (!validSubjects) return false;

  const ids = new Set();

  return data.assignments.every(item => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return false;

    const valid =
      Number.isSafeInteger(item.id) &&
      !ids.has(item.id) &&
      typeof item.title === "string" &&
      item.title.trim().length > 0 &&
      item.title.length <= 100 &&
      typeof item.subject === "string" &&
      item.subject.trim().length > 0 &&
      parseDate(item.dueDate) !== null &&
      PRIORITIES.includes(item.priority) &&
      STATUSES.includes(item.status) &&
      (typeof item.description === "undefined" ||
        (typeof item.description === "string" && item.description.length <= 500));

    if (valid) ids.add(item.id);
    return valid;
  });
}

function importData(file) {
  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);

      if (!validateBackup(data)) {
        showNotification("Invalid backup file. Your existing data was not changed.", "error");
        return;
      }

      subjects = [...new Set(data.subjects.map(item => item.trim()))];

      assignments = data.assignments.map(item => ({
        ...item,
        title: item.title.trim(),
        subject: item.subject.trim(),
        description: item.description || "",
        createdAt: item.createdAt || todayString(),
        updatedAt: item.updatedAt || todayString()
      }));

      // Save only after the complete file passes validation.
      saveData(SUBJECTS_KEY, subjects);
      saveData(ASSIGNMENTS_KEY, assignments);

      refreshAllViews();

      showNotification("Backup imported successfully.", "success");
    } catch (error) {
      showNotification("Could not read this JSON file.", "error");
    }
  };

  reader.readAsText(file);
}

function clearAllData() {
  if (!confirm("Delete all assignments and subjects? This cannot be undone.")) return;

  assignments = [];
  subjects = [];

  saveData(ASSIGNMENTS_KEY, assignments);
  saveData(SUBJECTS_KEY, subjects);

  refreshAllViews();
  showNotification("All application data has been cleared.", "success");
}


// --------------------------------------------------
// 14. MOBILE SIDEBAR
// --------------------------------------------------

function openMobileSidebar() {
  document.getElementById("sidebar").classList.add("open");
  document.getElementById("sidebarOverlay").classList.add("open");
}

function closeMobileSidebar() {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebarOverlay").classList.remove("open");
}


// --------------------------------------------------
// 15. INITIALISE THE APPLICATION
// --------------------------------------------------

function initializeApp() {
  assignments = loadData(ASSIGNMENTS_KEY);
  subjects = loadData(SUBJECTS_KEY);

  // Update the date and greeting in the top navigation.
  const now = new Date();

  document.getElementById("currentDateDisplay").textContent =
    now.toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });

  const greeting = now.getHours() < 12
    ? "Good morning, Student"
    : now.getHours() < 18
      ? "Good afternoon, Student"
      : "Good evening, Student";

  document.getElementById("welcomeMessage").textContent = greeting;

  refreshAllViews();

  // Sidebar navigation
  document.querySelectorAll(".nav-item").forEach(button => {
    button.addEventListener("click", () => switchPage(button.dataset.page));
  });

  document.getElementById("brandLink").addEventListener("click", event => {
    event.preventDefault();
    switchPage("dashboard");
  });

  // Dashboard buttons
  document.querySelectorAll(".stat-card").forEach(button => {
    button.addEventListener("click", () => switchPage(button.dataset.jump));
  });

  ["topAddAssignmentBtn", "quickAddBtn"].forEach(id => {
    document.getElementById(id).addEventListener("click", () => openAssignmentModal());
  });

  document.getElementById("goToSubjectsBtn").addEventListener("click", () => switchPage("subjects"));
  document.getElementById("viewAllUpcomingBtn").addEventListener("click", () => switchPage("all"));

  document.getElementById("viewAllRecentBtn").addEventListener("click", () => {
    switchPage("all");
    document.getElementById("sortSelect").value = "recent";
    renderAssignments();
  });

  // Mobile navigation
  document.getElementById("openSidebarBtn").addEventListener("click", openMobileSidebar);
  document.getElementById("closeSidebarBtn").addEventListener("click", closeMobileSidebar);
  document.getElementById("sidebarOverlay").addEventListener("click", closeMobileSidebar);

  // Search and filters
  ["searchInput", "statusFilter", "priorityFilter", "subjectFilter", "sortSelect"]
    .forEach(id => {
      document.getElementById(id).addEventListener("input", renderAssignments);
      document.getElementById(id).addEventListener("change", renderAssignments);
    });

  document.getElementById("resetFiltersBtn").addEventListener("click", resetFilters);

  // Add and edit form
  document.getElementById("assignmentForm").addEventListener("submit", event => {
    event.preventDefault();

    if (!validateForm()) return;

    if (editingId === null) {
      addAssignment();
    } else {
      editAssignment(editingId);
    }
  });

  // Character counter
  document.getElementById("assignmentDescription").addEventListener("input", event => {
    document.getElementById("descriptionCharCount").textContent =
      `${event.target.value.length} / 500`;
  });

  // Add a subject without leaving the assignment form.
  document.getElementById("toggleInlineSubjectBtn").addEventListener("click", () => {
    const box = document.getElementById("inlineSubjectBox");
    box.classList.toggle("hidden");

    if (!box.classList.contains("hidden")) {
      document.getElementById("inlineSubjectInput").focus();
    }
  });

  document.getElementById("inlineSubjectAddBtn").addEventListener("click", () => {
    const input = document.getElementById("inlineSubjectInput");

    if (addSubject(input.value)) {
      document.getElementById("assignmentSubject").value = subjects.find(
        item => item.toLowerCase() === input.value.trim().toLowerCase()
      );
      input.value = "";
      document.getElementById("inlineSubjectBox").classList.add("hidden");
    }
  });

  // Subject form and suggestion buttons
  document.getElementById("subjectForm").addEventListener("submit", event => {
    event.preventDefault();

    const input = document.getElementById("subjectNameInput");

    if (addSubject(input.value)) input.value = "";
  });

  document.querySelectorAll("[data-subject]").forEach(button => {
    button.addEventListener("click", () => {
      if (addSubject(button.dataset.subject)) {
        document.getElementById("subjectNameInput").value = "";
      }
    });
  });

  // Close the assignment modal.
  document.getElementById("closeModalBtn").addEventListener("click", closeAssignmentModal);
  document.getElementById("cancelModalBtn").addEventListener("click", closeAssignmentModal);

  document.getElementById("assignmentModal").addEventListener("click", event => {
    if (event.target.id === "assignmentModal") closeAssignmentModal();
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeAssignmentModal();
      closeMobileSidebar();
    }
  });

  // Backup and restore
  document.getElementById("exportJsonBtn").addEventListener("click", exportData);

  document.getElementById("importJsonInput").addEventListener("change", event => {
    const file = event.target.files[0];

    document.getElementById("importFileName").textContent =
      file ? file.name : "No file selected";

    if (file) importData(file);

    event.target.value = "";
  });

  document.getElementById("clearDataBtn").addEventListener("click", clearAllData);
}

// Start only after the HTML page has loaded.
document.addEventListener("DOMContentLoaded", initializeApp);
