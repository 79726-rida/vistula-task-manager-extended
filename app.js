let config = null;
let editingTaskId = null;
let categories = [];

const taskForm = document.getElementById("task-form");
const taskIdInput = document.getElementById("task-id");
const taskTitleInput = document.getElementById("task-title");
const taskDescriptionInput = document.getElementById("task-description");
const taskCategorySelect = document.getElementById("task-category");
const taskSubmitButton = document.getElementById("task-submit");
const taskCancelEditButton = document.getElementById("task-cancel-edit");
const taskList = document.getElementById("task-list");
const statusMessage = document.getElementById("status-message");
const taskItemTemplate = document.getElementById("task-item-template");

const categoryForm = document.getElementById("category-form");
const categoryNameInput = document.getElementById("category-name");

const filterCategorySelect = document.getElementById("filter-category");
const filterStatusSelect = document.getElementById("filter-status");

function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.style.color = isError ? "crimson" : "green";
}

function apiHeaders(extra = {}) {
  return {
    apikey: config.supabasePublishableKey,
    Authorization: `Bearer ${config.supabasePublishableKey}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

function restUrl(path) {
  return `${config.supabaseUrl}/rest/v1/${path}`;
}

async function loadConfig() {
  const response = await fetch("config.json");
  if (!response.ok) {
    throw new Error("Failed to load config.json");
  }
  config = await response.json();
}

// --- Categories ---

async function fetchCategories() {
  const response = await fetch(restUrl("categories?select=*&order=name.asc"), {
    headers: apiHeaders(),
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch categories (status ${response.status})`);
  }
  return response.json();
}

async function createCategory(category) {
  const response = await fetch(restUrl("categories"), {
    method: "POST",
    headers: apiHeaders({ Prefer: "return=representation" }),
    body: JSON.stringify(category),
  });
  if (!response.ok) {
    throw new Error(`Failed to create category (status ${response.status})`);
  }
  return response.json();
}

function renderCategoryOptions(select, { includeBlank, blankLabel } = {}) {
  select.innerHTML = "";
  if (includeBlank) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = blankLabel;
    select.appendChild(option);
  }
  for (const category of categories) {
    const option = document.createElement("option");
    option.value = category.id;
    option.textContent = category.name;
    select.appendChild(option);
  }
}

async function refreshCategories() {
  categories = await fetchCategories();
  renderCategoryOptions(taskCategorySelect, {
    includeBlank: true,
    blankLabel: "No category",
  });
  renderCategoryOptions(filterCategorySelect, {
    includeBlank: true,
    blankLabel: "All categories",
  });
}

async function handleCategoryFormSubmit(event) {
  event.preventDefault();
  const name = categoryNameInput.value.trim();
  if (!name) {
    showStatus("Category name is required.", true);
    return;
  }
  try {
    await createCategory({ name });
    categoryForm.reset();
    showStatus("Category added.");
    await refreshCategories();
  } catch (error) {
    showStatus(error.message, true);
  }
}

// --- Tasks ---

function categoryNameFor(categoryId) {
  const category = categories.find((c) => String(c.id) === String(categoryId));
  return category ? category.name : null;
}

function buildTaskQuery() {
  const params = new URLSearchParams();
  params.set("select", "*,categories(name)");
  params.set("order", "id.asc");

  const categoryId = filterCategorySelect.value;
  if (categoryId) {
    params.set("category_id", `eq.${categoryId}`);
  }

  const completed = filterStatusSelect.value;
  if (completed) {
    params.set("completed", `eq.${completed}`);
  }

  return `tasks?${params.toString()}`;
}

async function fetchTasks() {
  const response = await fetch(restUrl(buildTaskQuery()), {
    headers: apiHeaders(),
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch tasks (status ${response.status})`);
  }
  return response.json();
}

async function createTask(task) {
  const response = await fetch(restUrl("tasks"), {
    method: "POST",
    headers: apiHeaders({ Prefer: "return=representation" }),
    body: JSON.stringify(task),
  });
  if (!response.ok) {
    throw new Error(`Failed to create task (status ${response.status})`);
  }
  return response.json();
}

async function updateTask(id, task) {
  const response = await fetch(restUrl(`tasks?id=eq.${id}`), {
    method: "PATCH",
    headers: apiHeaders({ Prefer: "return=representation" }),
    body: JSON.stringify(task),
  });
  if (!response.ok) {
    throw new Error(`Failed to update task (status ${response.status})`);
  }
  return response.json();
}

async function deleteTask(id) {
  const response = await fetch(restUrl(`tasks?id=eq.${id}`), {
    method: "DELETE",
    headers: apiHeaders(),
  });
  if (!response.ok) {
    throw new Error(`Failed to delete task (status ${response.status})`);
  }
}

function renderTasks(tasks) {
  taskList.innerHTML = "";

  if (tasks.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "No tasks match the current filters.";
    taskList.appendChild(empty);
    return;
  }

  for (const task of tasks) {
    const node = taskItemTemplate.content.cloneNode(true);
    const item = node.querySelector(".task-item");
    item.dataset.id = task.id;

    node.querySelector(".task-title").textContent = task.title;
    node.querySelector(".task-description").textContent = task.description || "";
    const categoryName = task.categories ? task.categories.name : null;
    node.querySelector(".task-category").textContent = categoryName
      ? `Category: ${categoryName}`
      : "Category: none";
    node.querySelector(".task-status").textContent = task.completed
      ? "Completed"
      : "Incomplete";

    const toggleButton = node.querySelector(".toggle-task");
    toggleButton.textContent = task.completed
      ? "Mark Incomplete"
      : "Mark Complete";
    toggleButton.addEventListener("click", () => handleToggleTask(task));

    node.querySelector(".edit-task").addEventListener("click", () => {
      startEditingTask(task);
    });

    node.querySelector(".delete-task").addEventListener("click", () => {
      handleDeleteTask(task.id);
    });

    taskList.appendChild(node);
  }
}

async function refreshTasks() {
  try {
    const tasks = await fetchTasks();
    renderTasks(tasks);
  } catch (error) {
    showStatus(error.message, true);
  }
}

function startEditingTask(task) {
  editingTaskId = task.id;
  taskIdInput.value = task.id;
  taskTitleInput.value = task.title;
  taskDescriptionInput.value = task.description || "";
  taskCategorySelect.value = task.category_id || "";
  taskSubmitButton.textContent = "Save Changes";
  taskCancelEditButton.hidden = false;
  taskTitleInput.focus();
}

function stopEditingTask() {
  editingTaskId = null;
  taskIdInput.value = "";
  taskForm.reset();
  taskSubmitButton.textContent = "Add Task";
  taskCancelEditButton.hidden = true;
}

async function handleToggleTask(task) {
  try {
    await updateTask(task.id, { completed: !task.completed });
    showStatus("Task updated.");
    await refreshTasks();
  } catch (error) {
    showStatus(error.message, true);
  }
}

async function handleDeleteTask(id) {
  try {
    await deleteTask(id);
    showStatus("Task deleted.");
    await refreshTasks();
  } catch (error) {
    showStatus(error.message, true);
  }
}

async function handleFormSubmit(event) {
  event.preventDefault();

  const title = taskTitleInput.value.trim();
  const description = taskDescriptionInput.value.trim();
  const categoryIdValue = taskCategorySelect.value;
  const category_id = categoryIdValue ? Number(categoryIdValue) : null;

  if (!title) {
    showStatus("Title is required.", true);
    return;
  }

  try {
    if (editingTaskId) {
      await updateTask(editingTaskId, { title, description, category_id });
      showStatus("Task updated.");
    } else {
      await createTask({ title, description, completed: false, category_id });
      showStatus("Task added.");
    }
    stopEditingTask();
    await refreshTasks();
  } catch (error) {
    showStatus(error.message, true);
  }
}

taskForm.addEventListener("submit", handleFormSubmit);
taskCancelEditButton.addEventListener("click", stopEditingTask);
categoryForm.addEventListener("submit", handleCategoryFormSubmit);
filterCategorySelect.addEventListener("change", refreshTasks);
filterStatusSelect.addEventListener("change", refreshTasks);

async function init() {
  try {
    await loadConfig();
    await refreshCategories();
    await refreshTasks();
  } catch (error) {
    showStatus(error.message, true);
  }
}

init();
