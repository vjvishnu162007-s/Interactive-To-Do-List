/* ==========================================================================
   Interactive To-Do List — Vanilla JavaScript (ES5/ES6 friendly, no modules)
   Single source of truth: tasks array persisted in localStorage
   ========================================================================== */

(function () {
  "use strict";

  var STORAGE_KEY = "todoApp.tasks";
  var MAX_TASK_LENGTH = 200;
  var DELETE_ANIMATION_MS = 230;
  var SVG_NS = "http://www.w3.org/2000/svg";

  // Application state
  var tasks = [];
  var editingId = null;
  var editError = "";
  var lastAddedId = null;
  var lastToggledId = null;
  var deletingIds = {};

  // Cached DOM references
  var taskForm = document.getElementById("task-form");
  var taskInput = document.getElementById("task-input");
  var formMessage = document.getElementById("form-message");
  var storageMessage = document.getElementById("storage-message");
  var taskList = document.getElementById("task-list");
  var emptyState = document.getElementById("empty-state");

  /* ------------------------------------------------------------------------
     Helper utilities
     ------------------------------------------------------------------------ */

  function generateId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "task-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);
  }

  function showMessage(element, text) {
    if (!text) {
      element.textContent = "";
      element.hidden = true;
      return;
    }
    element.textContent = text;
    element.hidden = false;
  }

  function isValidTask(item) {
    return (
      typeof item === "object" &&
      item !== null &&
      typeof item.id === "string" &&
      item.id.length > 0 &&
      typeof item.text === "string" &&
      item.text.trim().length > 0 &&
      typeof item.completed === "boolean"
    );
  }

  function createSvgIcon(paths, size, strokeWidth) {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", String(strokeWidth));
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    for (var i = 0; i < paths.length; i += 1) {
      var el = document.createElementNS(SVG_NS, paths[i].tag);
      var attrs = paths[i].attrs;
      for (var key in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, key)) {
          el.setAttribute(key, attrs[key]);
        }
      }
      svg.appendChild(el);
    }

    return svg;
  }

  function prefersReducedMotion() {
    return (
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function findTaskIndex(id) {
    for (var i = 0; i < tasks.length; i += 1) {
      if (tasks[i].id === id) {
        return i;
      }
    }
    return -1;
  }

  /* ------------------------------------------------------------------------
     Storage functions
     ------------------------------------------------------------------------ */

  function loadTasks() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }

      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }

      var validTasks = [];
      for (var i = 0; i < parsed.length; i += 1) {
        var item = parsed[i];
        if (isValidTask(item)) {
          validTasks.push({
            id: item.id,
            text: item.text.trim().slice(0, MAX_TASK_LENGTH),
            completed: item.completed,
            createdAt: typeof item.createdAt === "number" ? item.createdAt : Date.now()
          });
        }
      }

      return validTasks;
    } catch (error) {
      return [];
    }
  }

  function saveTasks() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      showMessage(storageMessage, "");
      return true;
    } catch (error) {
      showMessage(
        storageMessage,
        "Could not save changes to browser storage. Your tasks may not persist after refresh."
      );
      return false;
    }
  }

  /* ------------------------------------------------------------------------
     Rendering functions
     ------------------------------------------------------------------------ */

  function buildTaskViewElement(task) {
    var row = document.createElement("div");
    row.className = "task-row";

    var mainGroup = document.createElement("div");
    mainGroup.className = "task-main";

    // Completion toggle button
    var toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "toggle-btn";
    toggleBtn.setAttribute("data-action", "toggle");
    toggleBtn.setAttribute("aria-pressed", task.completed ? "true" : "false");
    toggleBtn.setAttribute(
      "aria-label",
      task.completed
        ? "Mark \"" + task.text + "\" as active"
        : "Mark \"" + task.text + "\" as completed"
    );

    var checkBox = document.createElement("span");
    checkBox.className = "check-box";
    var checkIcon = createSvgIcon(
      [{ tag: "path", attrs: { d: "M5 12.5l4.2 4.2L19 7" } }],
      14,
      3
    );
    checkIcon.classList.add("check-icon");
    checkBox.appendChild(checkIcon);
    toggleBtn.appendChild(checkBox);

    // Task text (always inserted safely with textContent)
    var textEl = document.createElement("p");
    textEl.className = "task-text";
    textEl.textContent = task.text;

    mainGroup.appendChild(toggleBtn);
    mainGroup.appendChild(textEl);

    // Action buttons (always visible)
    var actions = document.createElement("div");
    actions.className = "task-actions";

    var editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "icon-btn edit-btn";
    editBtn.setAttribute("data-action", "edit");
    editBtn.setAttribute("aria-label", "Edit \"" + task.text + "\"");
    editBtn.appendChild(
      createSvgIcon(
        [
          { tag: "path", attrs: { d: "M12 20h9" } },
          { tag: "path", attrs: { d: "M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" } }
        ],
        18,
        2
      )
    );

    var deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "icon-btn delete-btn";
    deleteBtn.setAttribute("data-action", "delete");
    deleteBtn.setAttribute("aria-label", "Delete \"" + task.text + "\"");
    deleteBtn.appendChild(
      createSvgIcon(
        [
          { tag: "path", attrs: { d: "M3 6h18" } },
          { tag: "path", attrs: { d: "M8 6V4h8v2" } },
          { tag: "path", attrs: { d: "M19 6l-1 14H6L5 6" } },
          { tag: "path", attrs: { d: "M10 11v6M14 11v6" } }
        ],
        18,
        2
      )
    );

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    row.appendChild(mainGroup);
    row.appendChild(actions);

    return row;
  }

  function buildTaskEditElement(task) {
    var container = document.createElement("div");
    container.className = "edit-container";

    var editRow = document.createElement("div");
    editRow.className = "edit-row";

    var editInput = document.createElement("input");
    editInput.type = "text";
    editInput.className = "edit-input";
    editInput.value = task.text;
    editInput.maxLength = MAX_TASK_LENGTH;
    editInput.setAttribute("data-role", "edit-input");
    editInput.setAttribute("aria-label", "Edit task text");

    var editActions = document.createElement("div");
    editActions.className = "edit-actions";

    var saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "btn btn-primary";
    saveBtn.setAttribute("data-action", "save");
    saveBtn.textContent = "Save";

    var cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "btn btn-secondary";
    cancelBtn.setAttribute("data-action", "cancel");
    cancelBtn.textContent = "Cancel";

    editActions.appendChild(saveBtn);
    editActions.appendChild(cancelBtn);

    editRow.appendChild(editInput);
    editRow.appendChild(editActions);
    container.appendChild(editRow);

    if (editError) {
      var errEl = document.createElement("p");
      errEl.className = "inline-message edit-message";
      errEl.setAttribute("role", "alert");
      errEl.setAttribute("aria-live", "polite");
      errEl.textContent = editError;
      container.appendChild(errEl);
    }

    return container;
  }

  function renderTasks() {
    taskList.textContent = "";

    var hasTasks = tasks.length > 0;
    emptyState.hidden = hasTasks;
    taskList.hidden = !hasTasks;

    if (!hasTasks) {
      lastAddedId = null;
      lastToggledId = null;
      return;
    }

    // Show newest tasks first without mutating stored order unexpectedly
    var fragment = document.createDocumentFragment();
    var focusEditInput = null;

    for (var i = 0; i < tasks.length; i += 1) {
      var task = tasks[i];
      var li = document.createElement("li");
      li.className = "task-item";
      li.setAttribute("data-id", task.id);

      if (task.completed) {
        li.classList.add("is-completed");
      }

      if (task.id === lastAddedId) {
        li.classList.add("task-enter");
      } else if (task.id === lastToggledId) {
        li.classList.add("task-toggle-pop");
      }

      if (task.id === editingId) {
        li.classList.add("is-editing");
        var editEl = buildTaskEditElement(task);
        li.appendChild(editEl);
        focusEditInput = editEl.querySelector("[data-role='edit-input']");
      } else {
        li.appendChild(buildTaskViewElement(task));
      }

      fragment.appendChild(li);
    }

    taskList.appendChild(fragment);

    // Clear one-shot animation markers so unrelated renders stay still
    lastAddedId = null;
    lastToggledId = null;

    if (focusEditInput) {
      focusEditInput.focus();
      var len = focusEditInput.value.length;
      focusEditInput.setSelectionRange(len, len);
    }
  }

  /* ------------------------------------------------------------------------
     Task CRUD functions
     ------------------------------------------------------------------------ */

  function addTask(rawText) {
    var text = rawText.trim();
    if (!text) {
      showMessage(formMessage, "Please enter a task before adding.");
      taskInput.focus();
      return;
    }

    if (text.length > MAX_TASK_LENGTH) {
      text = text.slice(0, MAX_TASK_LENGTH);
    }

    showMessage(formMessage, "");

    var newTask = {
      id: generateId(),
      text: text,
      completed: false,
      createdAt: Date.now()
    };

    tasks.unshift(newTask);
    editingId = null;
    editError = "";
    lastAddedId = newTask.id;

    saveTasks();
    renderTasks();

    taskInput.value = "";
    taskInput.focus();
  }

  function startEdit(id) {
    if (findTaskIndex(id) === -1) {
      return;
    }
    showMessage(formMessage, "");
    editingId = id;
    editError = "";
    renderTasks();
  }

  function saveEdit(id, rawText) {
    var index = findTaskIndex(id);
    if (index === -1) {
      cancelEdit();
      return;
    }

    var text = rawText.trim();
    if (!text) {
      editError = "Task text cannot be empty.";
      renderTasks();
      return;
    }

    if (text.length > MAX_TASK_LENGTH) {
      text = text.slice(0, MAX_TASK_LENGTH);
    }

    tasks[index].text = text;
    editingId = null;
    editError = "";

    saveTasks();
    renderTasks();
  }

  function cancelEdit() {
    if (editingId === null) {
      return;
    }
    editingId = null;
    editError = "";
    renderTasks();
  }

  function toggleTask(id) {
    var index = findTaskIndex(id);
    if (index === -1) {
      return;
    }

    tasks[index].completed = !tasks[index].completed;
    lastToggledId = id;

    saveTasks();
    renderTasks();
  }

  function deleteTask(id) {
    if (deletingIds[id]) {
      return;
    }

    var index = findTaskIndex(id);
    if (index === -1) {
      return;
    }

    var finalizeDelete = function () {
      delete deletingIds[id];
      var currentIndex = findTaskIndex(id);
      if (currentIndex === -1) {
        return;
      }

      tasks.splice(currentIndex, 1);
      if (editingId === id) {
        editingId = null;
        editError = "";
      }

      saveTasks();
      renderTasks();
    };

    var itemEl = null;
    var items = taskList.querySelectorAll(".task-item");
    for (var i = 0; i < items.length; i += 1) {
      if (items[i].getAttribute("data-id") === id) {
        itemEl = items[i];
        break;
      }
    }

    if (!itemEl || prefersReducedMotion()) {
      finalizeDelete();
      return;
    }

    deletingIds[id] = true;
    var finished = false;
    var completeOnce = function () {
      if (finished) {
        return;
      }
      finished = true;
      finalizeDelete();
    };

    itemEl.addEventListener("animationend", completeOnce, { once: true });
    itemEl.classList.add("task-exit");
    window.setTimeout(completeOnce, DELETE_ANIMATION_MS);
  }

  /* ------------------------------------------------------------------------
     Event listeners (with delegation on the task list)
     ------------------------------------------------------------------------ */

  taskForm.addEventListener("submit", function (event) {
    event.preventDefault();
    addTask(taskInput.value);
  });

  taskInput.addEventListener("input", function () {
    if (!formMessage.hidden && taskInput.value.trim().length > 0) {
      showMessage(formMessage, "");
    }
  });

  taskList.addEventListener("click", function (event) {
    var button = event.target.closest("button[data-action]");
    if (!button || !taskList.contains(button)) {
      return;
    }

    var itemEl = button.closest(".task-item");
    if (!itemEl) {
      return;
    }

    var id = itemEl.getAttribute("data-id");
    var action = button.getAttribute("data-action");

    if (action === "toggle") {
      toggleTask(id);
    } else if (action === "edit") {
      startEdit(id);
    } else if (action === "delete") {
      deleteTask(id);
    } else if (action === "save") {
      var input = itemEl.querySelector("[data-role='edit-input']");
      if (input) {
        saveEdit(id, input.value);
      }
    } else if (action === "cancel") {
      cancelEdit();
    }
  });

  taskList.addEventListener("keydown", function (event) {
    var input = event.target.closest("[data-role='edit-input']");
    if (!input || !taskList.contains(input)) {
      return;
    }

    var itemEl = input.closest(".task-item");
    if (!itemEl) {
      return;
    }

    var id = itemEl.getAttribute("data-id");

    if (event.key === "Enter") {
      event.preventDefault();
      saveEdit(id, input.value);
    } else if (event.key === "Escape") {
      event.preventDefault();
      cancelEdit();
    }
  });

  /* ------------------------------------------------------------------------
     Initial load
     ------------------------------------------------------------------------ */

  tasks = loadTasks();
  renderTasks();
})();
