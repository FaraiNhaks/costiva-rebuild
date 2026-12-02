
/* =========================================
   COSTIVA - MAIN APPLICATION CONTROLLER
   ========================================= */

import {
  getAllRecords
} from "./db.js";

/* =========================================
   APPLICATION CONFIGURATION
   ========================================= */

const APP_NAME = "Costiva";

const VIEWS = {
  dashboard: "Dashboard",
  materials: "Materials",
  recipes: "Recipes",
  calculator: "Cost Calculator",
  overheads: "Overheads",
  reports: "Reports",
  settings: "Settings"
};

/* =========================================
   APPLICATION ELEMENTS
   ========================================= */

const elements = {
  sidebar: document.getElementById("sidebar"),
  menuToggle: document.getElementById("menuToggle"),
  pageTitle: document.getElementById("pageTitle"),
  mainContent: document.getElementById("mainContent")
};

/* =========================================
   STATUS MESSAGES
   ========================================= */

function showStatus(message, type = "success") {
  let status = document.getElementById("appStatus");

  if (!status) {
    status = document.createElement("div");
    status.id = "appStatus";
    status.className = "status-message";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");

    if (elements.mainContent) {
      elements.mainContent.prepend(status);
    }
  }

  status.textContent = message;

  status.classList.remove(
    "status-success",
    "status-error"
  );

  status.classList.add(
    type === "error" ? "status-error" : "status-success"
  );
}

/* =========================================
   VIEW NAVIGATION
   ========================================= */

function navigateTo(viewName) {
  if (!Object.hasOwn(VIEWS, viewName)) {
    showStatus("The requested page could not be found.", "error");
    return;
  }

  const targetSection = document.getElementById(viewName);

  if (!targetSection) {
    showStatus(
      `The ${VIEWS[viewName]} section is missing from the application.`,
      "error"
    );
    return;
  }

  // Hide all application sections.
  Object.keys(VIEWS).forEach((view) => {
    const section = document.getElementById(view);

    if (section) {
      section.hidden = true;
    }
  });

  // Display the selected section.
  targetSection.hidden = false;

  // Update the page heading.
  if (elements.pageTitle) {
    elements.pageTitle.textContent = VIEWS[viewName];
  }

  // Update active navigation buttons.
  document.querySelectorAll("[data-view]").forEach((button) => {
    const isActive = button.dataset.view === viewName;

    button.classList.toggle("active", isActive);
    button.setAttribute("aria-current", isActive ? "page" : "false");
  });

  // Close mobile navigation after selection.
  closeMobileMenu();

  // Start each page at the top.
  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

/* =========================================
   DESKTOP AND MOBILE NAVIGATION
   ========================================= */

function openMobileMenu() {
  if (!elements.sidebar) return;

  elements.sidebar.classList.add("open");

  if (elements.menuToggle) {
    elements.menuToggle.setAttribute("aria-expanded", "true");
  }
}

function closeMobileMenu() {
  if (!elements.sidebar) return;

  elements.sidebar.classList.remove("open");

  if (elements.menuToggle) {
    elements.menuToggle.setAttribute("aria-expanded", "false");
  }
}

function toggleMobileMenu() {
  if (!elements.sidebar) return;

  const isOpen = elements.sidebar.classList.contains("open");

  if (isOpen) {
    closeMobileMenu();
  } else {
    openMobileMenu();
  }
}

function setupNavigation() {
  // Handle navigation buttons and quick-action links.
  document.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => {
      navigateTo(button.dataset.view);
    });
  });

  // Handle the mobile menu button.
  if (elements.menuToggle) {
    elements.menuToggle.setAttribute("aria-controls", "sidebar");
    elements.menuToggle.setAttribute("aria-expanded", "false");

    elements.menuToggle.addEventListener("click", toggleMobileMenu);
  }

  // Close the mobile menu when the user presses Escape.
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMobileMenu();
    }
  });

  // Close the mobile menu when clicking outside it.
  document.addEventListener("click", (event) => {
    if (!elements.sidebar || !elements.menuToggle) return;

    const clickedInsideSidebar =
      elements.sidebar.contains(event.target);

    const clickedMenuButton =
      elements.menuToggle.contains(event.target);

    if (!clickedInsideSidebar && !clickedMenuButton) {
      closeMobileMenu();
    }
  });

  // Display the dashboard initially.
  navigateTo("dashboard");
}

/* =========================================
   DASHBOARD DATA
   ========================================= */

function updateDashboard(materials, recipes) {
  const materialCount =
    document.getElementById("dashboardMaterials");

  const recipeCount =
    document.getElementById("dashboardRecipes");

  const costDisplay =
    document.getElementById("dashboardCosts");

  const profitDisplay =
    document.getElementById("dashboardProfit");

  if (materialCount) {
    materialCount.textContent = materials.length;
  }

  if (recipeCount) {
    recipeCount.textContent = recipes.length;
  }

  // These figures will be calculated when
  // the costing and reporting modules are built.
  if (costDisplay) {
    costDisplay.textContent = "—";
  }

  if (profitDisplay) {
    profitDisplay.textContent = "—";
  }
}

/* =========================================
   DATABASE INITIALISATION
   ========================================= */

async function initialiseDatabase() {
  try {
    // Load existing records from IndexedDB.
    const [
      materials,
      recipes
    ] = await Promise.all([
      getAllRecords("materials"),
      getAllRecords("recipes")
    ]);

    // Update dashboard figures.
    updateDashboard(materials, recipes);

    showStatus(
      "Costiva is connected to its local database. " +
      "Your information is stored in this browser on this device."
    );

    return true;

  } catch (error) {
    console.error("Costiva database initialisation failed:", error);

    showStatus(
      "Costiva could not connect to its local database. " +
      "Please check your browser and try again.",
      "error"
    );

    return false;
  }
}


/* =========================================
   SERVICE WORKER REGISTRATION
   ========================================= */

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    console.warn(
      "Service workers are not supported by this browser."
    );
    return false;
  }

  try {
    const registration =
      await navigator.serviceWorker.register(
        "./service-worker.js"
      );

    console.info(
      "Costiva service worker registered successfully:",
      registration.scope
    );

    return true;

  } catch (error) {
    console.error(
      "Costiva service worker registration failed:",
      error
    );

    showStatus(
      "Offline support could not be enabled. Please check your connection.",
      "error"
    );

    return false;
  }
}

/* =========================================
   APPLICATION START-UP
   ========================================= */


async function startCostiva() {
  console.info(`${APP_NAME} is starting...`);

  setupNavigation();

  await initialiseDatabase();

  await registerServiceWorker();

  console.info(`${APP_NAME} initialisation completed.`);
}

// Start after the HTML document is available.
if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    startCostiva,
    { once: true }
  );
} else {
  startCostiva();
}
