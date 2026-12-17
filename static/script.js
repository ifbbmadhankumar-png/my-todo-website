const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskList = document.getElementById("taskList");
const taskCount = document.getElementById("taskCount");
const remainingCount = document.getElementById("remainingCount");

let tasks = [];
let currentFilter = "all";

document.getElementById("currentDate").textContent =
    new Date().toLocaleDateString("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric",
        year: "numeric"
    });

async function loadTasks() {
    try {
        const response = await fetch("/api/tasks");

        if (!response.ok) {
            throw new Error("Unable to load tasks");
        }

        tasks = await response.json();
        renderTasks();
    } catch (error) {
        taskList.innerHTML = '<p class="empty-state">Unable to connect to server.</p>';
        console.error(error);
    }
}

function renderTasks() {
    const pending = tasks.filter(task => !task.completed).length;

    taskCount.textContent = `${tasks.length} tasks`;
    remainingCount.textContent = `${pending} remaining`;

    const filteredTasks = tasks.filter(task => {
        if (currentFilter === "pending") return !task.completed;
        if (currentFilter === "completed") return task.completed;
        return true;
    });

    taskList.innerHTML = "";

    if (filteredTasks.length === 0) {
        taskList.innerHTML =
            '<p class="empty-state">No tasks here. Add a task to get started!</p>';
        return;
    }

    filteredTasks.forEach(task => {
        const item = document.createElement("div");
        item.className = "task-item";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = Boolean(task.completed);
        checkbox.setAttribute("aria-label", "Mark task completed");
        checkbox.addEventListener("change", () => {
            updateTask(task.id, checkbox.checked);
        });

        const title = document.createElement("span");
        title.className = "task-title";
        title.textContent = task.title;

        if (task.completed) {
            title.classList.add("completed");
        }

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-button";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => {
            deleteTask(task.id);
        });

        item.append(checkbox, title, deleteButton);
        taskList.appendChild(item);
    });
}

async function addTask(title) {
    const response = await fetch("/api/tasks", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ title })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Unable to add task");
    }

    tasks.unshift(data);
    renderTasks();
}

async function updateTask(id, completed) {
    try {
        const response = await fetch(`/api/tasks/${id}`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ completed })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Unable to update task");
        }

        tasks = tasks.map(task => task.id === id ? data : task);
        renderTasks();
    } catch (error) {
        alert(error.message);
        loadTasks();
    }
}

async function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    try {
        const response = await fetch(`/api/tasks/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.error || "Unable to delete task");
        }

        tasks = tasks.filter(task => task.id !== id);
        renderTasks();
    } catch (error) {
        alert(error.message);
    }
}

taskForm.addEventListener("submit", async event => {
    event.preventDefault();

    const title = taskInput.value.trim();

    if (!title) return;

    try {
        await addTask(title);
        taskInput.value = "";
        taskInput.focus();
    } catch (error) {
        alert(error.message);
    }
});

document.querySelectorAll(".filter").forEach(button => {
    button.addEventListener("click", () => {
        currentFilter = button.dataset.filter;

        document.querySelectorAll(".filter").forEach(filter => {
            filter.classList.remove("active");
        });

        button.classList.add("active");
        renderTasks();
    });
});

loadTasks();
