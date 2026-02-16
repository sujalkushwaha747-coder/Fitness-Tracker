(() => {
  const STORAGE_KEY = "antigravity.workouts.v1";

  const state = {
    workouts: [],
    currentPage: "dashboard",
    editingWorkoutId: null,
    toastTimer: null,
  };

  const els = {
    pages: {
      dashboard: document.getElementById("page-dashboard"),
      add: document.getElementById("page-add"),
      plan: document.getElementById("page-plan"),
      progress: document.getElementById("page-progress"),
    },
    navButtons: document.querySelectorAll("[data-nav]"),
    todayWorkout: document.getElementById("todayWorkout"),
    dashboardSummary: document.getElementById("dashboardSummary"),
    workoutForm: document.getElementById("workoutForm"),
    workoutName: document.getElementById("workoutName"),
    workoutCategory: document.getElementById("workoutCategory"),
    workoutDuration: document.getElementById("workoutDuration"),
    workoutDifficulty: document.getElementById("workoutDifficulty"),
    workoutNotes: document.getElementById("workoutNotes"),
    formError: document.getElementById("formError"),
    formModeLabel: document.getElementById("formModeLabel"),
    saveWorkoutBtn: document.getElementById("saveWorkoutBtn"),
    cancelEditBtn: document.getElementById("cancelEditBtn"),
    workoutList: document.getElementById("workoutList"),
    progressMetrics: document.getElementById("progressMetrics"),
    progressFill: document.getElementById("progressFill"),
    progressPercent: document.getElementById("progressPercent"),
    startWorkoutBtn: document.getElementById("startWorkoutBtn"),
    dashStartBtn: document.getElementById("dashStartBtn"),
    dashViewBtn: document.getElementById("dashViewBtn"),
    dashAddBtn: document.getElementById("dashAddBtn"),
    toast: document.getElementById("toast"),
  };

  function loadWorkouts() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.map((item) => ({
        id: item.id,
        name: item.name || "Untitled Workout",
        category: item.category || "Strength",
        duration: Number(item.duration) > 0 ? Number(item.duration) : 0,
        difficulty: item.difficulty || "Beginner",
        notes: item.notes || "",
        completed: Boolean(item.completed),
        createdAt: item.createdAt || new Date().toISOString(),
        completedAt: item.completedAt || null,
      }));
    } catch {
      return [];
    }
  }

  function persistWorkouts() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.workouts));
  }

  function formatPercent(value) {
    return `${Math.round(value)}%`;
  }

  function getStats() {
    const total = state.workouts.length;
    const completed = state.workouts.filter((w) => w.completed).length;
    const totalMinutes = state.workouts
      .filter((w) => w.completed)
      .reduce((sum, workout) => sum + (Number(workout.duration) || 0), 0);
    const completion = total === 0 ? 0 : (completed / total) * 100;

    return { total, completed, totalMinutes, completion };
  }

  function getTodaysWorkout() {
    const nextPending = state.workouts.find((w) => !w.completed);
    if (nextPending) return nextPending;
    return state.workouts[0] || null;
  }

  function showToast(message) {
    if (!els.toast) return;
    clearTimeout(state.toastTimer);
    els.toast.textContent = message;
    els.toast.classList.add("show");
    state.toastTimer = setTimeout(() => {
      els.toast.classList.remove("show");
    }, 1800);
  }

  function setActivePage(page) {
    if (!els.pages[page]) return;
    state.currentPage = page;

    Object.entries(els.pages).forEach(([key, section]) => {
      section.classList.toggle("active", key === page);
    });

    els.navButtons.forEach((button) => {
      button.classList.toggle("active", button.dataset.nav === page);
    });
  }

  function updateDashboardSummary() {
    const stats = getStats();

    els.dashboardSummary.innerHTML = `
      <div class="metric-card">
        <div class="label">Total Workouts</div>
        <div class="value">${stats.total}</div>
      </div>
      <div class="metric-card">
        <div class="label">Completed</div>
        <div class="value">${stats.completed}</div>
      </div>
      <div class="metric-card">
        <div class="label">Total Minutes Trained</div>
        <div class="value">${stats.totalMinutes}</div>
      </div>
    `;
  }

  function renderTodayWorkout() {
    const workout = getTodaysWorkout();

    if (!workout) {
      els.todayWorkout.innerHTML = `
        <div class="empty-state">
          No workouts planned yet. Add a workout to begin your mission.
        </div>
      `;
      return;
    }

    const statusLabel = workout.completed ? "Completed" : "Pending";

    els.todayWorkout.innerHTML = `
      <div>
        <h3>${escapeHTML(workout.name)}</h3>
        <div class="tag-row">
          <span class="stat-pill">${escapeHTML(workout.category)}</span>
          <span class="stat-pill">${workout.duration} min</span>
          <span class="stat-pill">${escapeHTML(workout.difficulty)}</span>
          <span class="stat-pill">${statusLabel}</span>
        </div>
      </div>
      ${
        workout.notes
          ? `<p class="muted">${escapeHTML(workout.notes)}</p>`
          : "<p class='muted'>No notes for this mission.</p>"
      }
    `;
  }

  function renderWorkoutPlan() {
    if (state.workouts.length === 0) {
      els.workoutList.innerHTML = `
        <div class="empty-state">No workouts saved. Use "Add Workout" to create your first plan.</div>
      `;
      return;
    }

    const sortedWorkouts = [...state.workouts].sort((a, b) => Number(a.completed) - Number(b.completed));

    els.workoutList.innerHTML = sortedWorkouts
      .map(
        (workout) => `
          <article class="workout-card ${workout.completed ? "is-completed" : ""}" data-id="${workout.id}">
            <div class="workout-main">
              <div>
                <h3>${escapeHTML(workout.name)}</h3>
                <div class="tag-row">
                  <span class="stat-pill">${escapeHTML(workout.category)}</span>
                  <span class="stat-pill">${workout.duration} min</span>
                  <span class="stat-pill">${escapeHTML(workout.difficulty)}</span>
                  <span class="stat-pill">${workout.completed ? "Completed" : "Pending"}</span>
                </div>
              </div>
            </div>
            ${
              workout.notes
                ? `<p class="muted">${escapeHTML(workout.notes)}</p>`
                : ""
            }
            <div class="card-actions">
              <button class="btn btn-secondary" data-action="edit" data-id="${workout.id}">Edit</button>
              <button class="btn btn-danger" data-action="delete" data-id="${workout.id}">Delete</button>
              <button class="btn btn-primary" data-action="toggle-complete" data-id="${workout.id}">
                ${workout.completed ? "Mark as Incomplete" : "Mark as Completed"}
              </button>
            </div>
          </article>
        `
      )
      .join("");
  }

  function renderProgress() {
    const stats = getStats();
    const percentText = formatPercent(stats.completion);

    els.progressMetrics.innerHTML = `
      <div class="metric-card">
        <div class="label">Total Workouts Completed</div>
        <div class="value">${stats.completed}</div>
      </div>
      <div class="metric-card">
        <div class="label">Total Minutes Trained</div>
        <div class="value">${stats.totalMinutes}</div>
      </div>
      <div class="metric-card">
        <div class="label">Workout Completion</div>
        <div class="value">${percentText}</div>
      </div>
      <div class="metric-card">
        <div class="label">Planned Workouts</div>
        <div class="value">${stats.total}</div>
      </div>
    `;

    els.progressPercent.textContent = percentText;
    els.progressFill.style.width = `${stats.completion}%`;
  }

  function renderAll() {
    updateDashboardSummary();
    renderTodayWorkout();
    renderWorkoutPlan();
    renderProgress();
  }

  function resetForm() {
    state.editingWorkoutId = null;
    els.workoutForm.reset();
    els.workoutCategory.value = "Strength";
    els.workoutDifficulty.value = "Beginner";
    els.workoutDuration.value = "30";
    els.formError.textContent = "";
    els.saveWorkoutBtn.textContent = "Save Workout";
    els.formModeLabel.textContent = "Create a new training mission";
    els.cancelEditBtn.style.display = "none";
  }

  function populateFormForEdit(workout) {
    state.editingWorkoutId = workout.id;
    els.workoutName.value = workout.name;
    els.workoutCategory.value = workout.category;
    els.workoutDuration.value = workout.duration;
    els.workoutDifficulty.value = workout.difficulty;
    els.workoutNotes.value = workout.notes;
    els.formError.textContent = "";
    els.saveWorkoutBtn.textContent = "Update Workout";
    els.formModeLabel.textContent = "Edit your existing mission";
    els.cancelEditBtn.style.display = "inline-flex";
    setActivePage("add");
  }

  function saveWorkout(event) {
    event.preventDefault();

    const name = els.workoutName.value.trim();
    const category = els.workoutCategory.value;
    const duration = Number(els.workoutDuration.value);
    const difficulty = els.workoutDifficulty.value;
    const notes = els.workoutNotes.value.trim();

    if (!name) {
      els.formError.textContent = "Workout name is required.";
      return;
    }

    if (!Number.isFinite(duration) || duration <= 0) {
      els.formError.textContent = "Duration must be greater than 0.";
      return;
    }

    els.formError.textContent = "";

    if (state.editingWorkoutId) {
      state.workouts = state.workouts.map((workout) =>
        workout.id === state.editingWorkoutId
          ? { ...workout, name, category, duration, difficulty, notes }
          : workout
      );
      showToast("Workout updated");
    } else {
      state.workouts.push({
        id: String(Date.now() + Math.floor(Math.random() * 1000)),
        name,
        category,
        duration,
        difficulty,
        notes,
        completed: false,
        createdAt: new Date().toISOString(),
        completedAt: null,
      });
      showToast("Workout saved");
    }

    persistWorkouts();
    resetForm();
    renderAll();
    setActivePage("plan");
  }

  function deleteWorkout(id) {
    const workout = state.workouts.find((item) => item.id === id);
    if (!workout) return;

    const confirmed = window.confirm(`Delete "${workout.name}"? This action cannot be undone.`);
    if (!confirmed) return;

    state.workouts = state.workouts.filter((item) => item.id !== id);

    if (state.editingWorkoutId === id) {
      resetForm();
    }

    persistWorkouts();
    renderAll();
    showToast("Workout deleted");
  }

  function toggleCompletion(id) {
    state.workouts = state.workouts.map((workout) => {
      if (workout.id !== id) return workout;
      const nextCompleted = !workout.completed;
      return {
        ...workout,
        completed: nextCompleted,
        completedAt: nextCompleted ? new Date().toISOString() : null,
      };
    });

    persistWorkouts();
    renderAll();
    showToast("Workout status updated");
  }

  function handlePlanAction(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const { action, id } = button.dataset;
    if (!id) return;

    if (action === "edit") {
      const workout = state.workouts.find((item) => item.id === id);
      if (workout) populateFormForEdit(workout);
      return;
    }

    if (action === "delete") {
      deleteWorkout(id);
      return;
    }

    if (action === "toggle-complete") {
      toggleCompletion(id);
    }
  }

  function startWorkoutFromDashboard() {
    const workout = getTodaysWorkout();
    if (!workout) {
      setActivePage("add");
      showToast("Add a workout to get started");
      return;
    }

    if (workout.completed) {
      setActivePage("plan");
      showToast("All current workouts are completed");
      return;
    }

    toggleCompletion(workout.id);
    showToast(`Completed: ${workout.name}`);
  }

  function escapeHTML(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function attachEvents() {
    els.navButtons.forEach((button) => {
      button.addEventListener("click", () => {
        setActivePage(button.dataset.nav);
      });
    });

    els.workoutForm.addEventListener("submit", saveWorkout);
    els.cancelEditBtn.addEventListener("click", resetForm);

    els.workoutList.addEventListener("click", handlePlanAction);

    els.startWorkoutBtn.addEventListener("click", startWorkoutFromDashboard);
    els.dashStartBtn.addEventListener("click", startWorkoutFromDashboard);
    els.dashViewBtn.addEventListener("click", () => setActivePage("plan"));
    els.dashAddBtn.addEventListener("click", () => {
      resetForm();
      setActivePage("add");
    });
  }

  function init() {
    state.workouts = loadWorkouts();
    attachEvents();
    renderAll();
    setActivePage("dashboard");
  }

  init();
})();
