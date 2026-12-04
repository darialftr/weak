(() => {
  const day = new Date();
  const dateLabel = new Intl.DateTimeFormat("en", { weekday: "short", day: "2-digit", month: "short" }).format(day).toUpperCase();
  document.getElementById("today-label").textContent = "TODAY / " + dateLabel;

  const dateKey = [day.getFullYear(), String(day.getMonth()+1).padStart(2,"0"), String(day.getDate()).padStart(2,"0")].join("-");
  const mealsKey = "weak-meals-" + dateKey;
  const noteKey = "weak-note";
  const mealButtons = [...document.querySelectorAll("[data-meal]")];
  const toast = document.getElementById("toast");
  let toastTimer;

  function readMeals() {
    try { return JSON.parse(localStorage.getItem(mealsKey) || "{}"); }
    catch { return {}; }
  }
  function saveMeals(state) {
    try { localStorage.setItem(mealsKey, JSON.stringify(state)); }
    catch { showToast("Nu am putut salva pe acest dispozitiv."); }
  }
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2100);
  }
  let meals = readMeals();
  function renderMeals() {
    mealButtons.forEach(button => {
      const active = Boolean(meals[button.dataset.meal]);
      button.setAttribute("aria-pressed", String(active));
      button.querySelector(".meal-status").textContent = active ? "COMPLETED" : "MARK AS DONE";
    });
  }
  mealButtons.forEach(button => button.addEventListener("click", () => {
    const key = button.dataset.meal;
    meals[key] = !meals[key];
    saveMeals(meals);
    renderMeals();\n\n  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {\n    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));\n  }
    showToast(meals[key] ? "Notat. Continuă să ai grijă de tine." : "Bifat eliminat.");
  }));
  renderMeals();

  const note = document.getElementById("note");
  const saveStatus = document.getElementById("save-status");
  try { note.value = localStorage.getItem(noteKey) || ""; } catch {}
  let noteTimer;
  note.addEventListener("input", () => {
    saveStatus.textContent = "Se salvează…";
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => {
      try {
        localStorage.setItem(noteKey, note.value);
        saveStatus.textContent = "Salvat doar pe acest dispozitiv.";
      } catch {
        saveStatus.textContent = "Salvarea locală nu este disponibilă.";
      }
    }, 250);
  });
  document.getElementById("clear-note").addEventListener("click", () => {
    note.value = "";
    try { localStorage.removeItem(noteKey); } catch {}
    saveStatus.textContent = "Notiță ștearsă.";
    showToast("Notița a fost ștearsă.");
  });

  const tipPanel = document.getElementById("tip-panel");
  document.querySelectorAll(".support-option").forEach(option => {
    option.addEventListener("click", () => {
      document.querySelectorAll(".support-option").forEach(item => item.classList.remove("active"));
      option.classList.add("active");
      tipPanel.textContent = option.dataset.tip;
    });
  });
})();