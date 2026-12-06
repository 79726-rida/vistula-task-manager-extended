let config = null;

const refreshButton = document.getElementById("refresh-stats");
const statTotal = document.getElementById("stat-total");
const statCompleted = document.getElementById("stat-completed");
const statIncomplete = document.getElementById("stat-incomplete");
const statPercent = document.getElementById("stat-percent");
const categoryStatsList = document.getElementById("category-stats-list");
const statusMessage = document.getElementById("stats-status-message");

function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.style.color = isError ? "crimson" : "green";
}

function apiHeaders(extra = {}) {
  return {
    apikey: config.supabasePublishableKey,
    Authorization: `Bearer ${config.supabasePublishableKey}`,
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

function countFromContentRange(response) {
  const contentRange = response.headers.get("content-range");
  if (!contentRange) return 0;
  const total = contentRange.split("/")[1];
  return total === "*" ? 0 : Number(total);
}

async function countTasks(query) {
  const response = await fetch(restUrl(`tasks?${query}`), {
    headers: apiHeaders({
      Prefer: "count=exact",
      Range: "0-0",
    }),
  });
  if (!response.ok) {
    throw new Error(`Failed to count tasks (status ${response.status})`);
  }
  return countFromContentRange(response);
}

async function fetchCategories() {
  const response = await fetch(restUrl("categories?select=*&order=name.asc"), {
    headers: apiHeaders(),
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch categories (status ${response.status})`);
  }
  return response.json();
}

async function loadStatistics() {
  const [total, completed, incomplete, categories] = await Promise.all([
    countTasks("select=id"),
    countTasks("select=id&completed=eq.true"),
    countTasks("select=id&completed=eq.false"),
    fetchCategories(),
  ]);

  statTotal.textContent = total;
  statCompleted.textContent = completed;
  statIncomplete.textContent = incomplete;
  statPercent.textContent = total === 0 ? "0%" : `${Math.round((completed / total) * 100)}%`;

  categoryStatsList.innerHTML = "";
  const perCategoryCounts = await Promise.all(
    categories.map((category) => countTasks(`select=id&category_id=eq.${category.id}`))
  );
  const uncategorizedCount = await countTasks("select=id&category_id=is.null");

  categories.forEach((category, index) => {
    const li = document.createElement("li");
    li.innerHTML = `<span>${category.name}</span><span>${perCategoryCounts[index]}</span>`;
    categoryStatsList.appendChild(li);
  });

  const uncategorizedLi = document.createElement("li");
  uncategorizedLi.innerHTML = `<span>Uncategorized</span><span>${uncategorizedCount}</span>`;
  categoryStatsList.appendChild(uncategorizedLi);
}

async function refresh() {
  try {
    showStatus("Loading statistics...");
    await loadStatistics();
    showStatus("Statistics up to date.");
  } catch (error) {
    showStatus(error.message, true);
  }
}

refreshButton.addEventListener("click", refresh);

async function init() {
  try {
    await loadConfig();
    await refresh();
  } catch (error) {
    showStatus(error.message, true);
  }
}

init();
