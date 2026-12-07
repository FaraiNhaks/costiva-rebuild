
/* =========================================
   COSTIVA - MAIN APPLICATION CONTROLLER
   ========================================= */

import {
  getAllRecords,
  saveRecord,
  deleteRecord
} from "./db.js";

import {
  calculateIngredientCost
} from "./calculations.js";

/* =========================================
   APPLICATION CONFIGURATION
   ========================================= */

const APP_NAME = "Costiva";
const CURRENCY = "USD";

const VIEWS = {
  dashboard: "Dashboard",
  materials: "Materials",
  recipes: "Recipes",
  calculator: "Cost Calculator",
  overheads: "Overheads",
  reports: "Reports",
  settings: "Settings"
};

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

    elements.mainContent?.prepend(status);
  }

  status.textContent = message;

  status.classList.remove("status-success", "status-error");
  status.classList.add(
    type === "error" ? "status-error" : "status-success"
  );
}

/* =========================================
   GENERAL HELPERS
   ========================================= */

function generateId() {
  if (window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }

  return `material-${Date.now()}-${Math.random()
    .toString(36).slice(2)}`;
}

function formatCurrency(value, maximumDecimals = 2) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: CURRENCY,
    minimumFractionDigits: 2,
    maximumFractionDigits: maximumDecimals
  }).format(value);
}

/*
  Convert purchase quantities into a standard
  base unit for accurate ingredient costing.
*/

function calculateUnitCost(quantity, unit, price) {
  let baseQuantity = quantity;
  let baseUnit = unit;

  switch (unit) {
    case "kg":
      baseQuantity = quantity * 1000;
      baseUnit = "g";
      break;

    case "g":
      baseUnit = "g";
      break;

    case "L":
      baseQuantity = quantity * 1000;
      baseUnit = "ml";
      break;

    case "ml":
      baseUnit = "ml";
      break;

    case "piece":
      baseUnit = "piece";
      break;

    case "packet":
      baseUnit = "packet";
      break;

    default:
      throw new Error("Please select a valid purchase unit.");
  }

  return {
    baseQuantity,
    baseUnit,
    unitCost: price / baseQuantity
  };
}

/* =========================================
   VIEW NAVIGATION
   ========================================= */


function navigateTo(viewName, viewMode = "manage") {
  if (!Object.hasOwn(VIEWS, viewName)) {
    showStatus("The requested page could not be found.", "error");
    return;
  }

  const targetSection = document.getElementById(viewName);

  if (!targetSection) {
    showStatus(
      `The ${VIEWS[viewName]} section is missing.`,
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

  // Show the requested section.
  targetSection.hidden = false;

   // Mark Dashboard list views as read-only.
targetSection.classList.toggle(
  "read-only-list",
  viewMode === "list" &&
  (viewName === "materials" || viewName === "recipes")
);

  // Materials: show only the saved materials table in list mode.
  if (viewName === "materials") {
    const materialFormPanel = document.getElementById("materialForm")
      ?.closest(".panel");

    const materialsTablePanel = document.getElementById("materialsTableBody")
      ?.closest(".panel");

    if (materialFormPanel) {
      materialFormPanel.hidden = viewMode === "list";
    }

    if (materialsTablePanel) {
      materialsTablePanel.hidden = false;
    }
  }

  // Recipes: show only the saved recipes table in list mode.
  if (viewName === "recipes") {
    const recipeDetailsScreen = document.getElementById(
      "recipeDetailsScreen"
    );

    const recipeIngredientScreen = document.getElementById(
      "recipeIngredientScreen"
    );

    const savedRecipesPanel = document.getElementById("recipesTableBody")
      ?.closest(".panel");

    if (recipeDetailsScreen) {
      recipeDetailsScreen.hidden = viewMode === "list";
    }

    if (recipeIngredientScreen) {
      recipeIngredientScreen.hidden = true;
    }

    if (savedRecipesPanel) {
      savedRecipesPanel.hidden = false;
    }
  }

  // Update the page title.
  if (elements.pageTitle) {
    const pageName = VIEWS[viewName];

    elements.pageTitle.textContent =
      viewMode === "list" && viewName === "materials"
        ? "Saved Materials"
        : viewMode === "list" && viewName === "recipes"
          ? "Saved Recipes"
          : pageName;
  }

  // Update active navigation.
  document.querySelectorAll("[data-view]").forEach((button) => {
    const active = button.dataset.view === viewName;

    button.classList.toggle("active", active);
    button.setAttribute("aria-current", active ? "page" : "false");
  });

  closeMobileMenu();

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}


/* =========================================
   MOBILE NAVIGATION
   ========================================= */

function openMobileMenu() {
  if (!elements.sidebar) return;

  elements.sidebar.classList.add("open");
  elements.menuToggle?.setAttribute("aria-expanded", "true");
}

function closeMobileMenu() {
  if (!elements.sidebar) return;

  elements.sidebar.classList.remove("open");
  elements.menuToggle?.setAttribute("aria-expanded", "false");
}

function toggleMobileMenu() {
  if (!elements.sidebar) return;

  if (elements.sidebar.classList.contains("open")) {
    closeMobileMenu();
  } else {
    openMobileMenu();
  }
}


function setupNavigation() {
  document.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => {
      const viewName = button.dataset.view;
      const viewMode = button.dataset.viewMode || "manage";

      navigateTo(viewName, viewMode);
    });
  });

  if (elements.menuToggle) {
    elements.menuToggle.setAttribute("aria-controls", "sidebar");
    elements.menuToggle.setAttribute("aria-expanded", "false");
    elements.menuToggle.addEventListener("click", toggleMobileMenu);
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMobileMenu();
    }
  });

  document.addEventListener("click", (event) => {
    if (!elements.sidebar || !elements.menuToggle) return;

    const insideSidebar = elements.sidebar.contains(event.target);
    const menuButton = elements.menuToggle.contains(event.target);

    if (!insideSidebar && !menuButton) {
      closeMobileMenu();
    }
  });

  navigateTo("dashboard");
}


/* =========================================
   DASHBOARD
   ========================================= */

/*
  Display the five most recently created or
  updated recipes on the dashboard.
*/


function renderDashboardRecentRecipes(recipes) {
  const table = document.getElementById(
    "dashboardRecentRecipes"
  );

  if (!table) return;

  table.replaceChildren();

  if (!recipes || recipes.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 4;
    cell.textContent = "Your recent recipes will appear here.";

    row.appendChild(cell);
    table.appendChild(row);
    return;
  }

  // Sort a copy so the original recipe list is not changed.
  const recentRecipes = [...recipes]
    .sort((a, b) => {
      const dateA = Date.parse(
        a.updatedAt || a.createdAt || ""
      ) || 0;

      const dateB = Date.parse(
        b.updatedAt || b.createdAt || ""
      ) || 0;

      return dateB - dateA;
    })
    .slice(0, 5);

  recentRecipes.forEach((recipe) => {
    const row = document.createElement("tr");

    const values = [
      recipe.name || "Unnamed recipe",
      recipe.yieldQuantity ?? "—",
      formatCurrency(
        Number(recipe.totalIngredientCost ?? recipe.batchCost) || 0
      ),
      formatCurrency(Number(recipe.costPerUnit) || 0)
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    table.appendChild(row);
  });
}


/*
  Update the dashboard summary using saved
  materials and recipe records.
*/

function updateDashboard(materials, recipes) {
  const materialCount =
    document.getElementById("dashboardMaterials");

  const recipeCount =
    document.getElementById("dashboardRecipes");

  const costDisplay =
    document.getElementById("dashboardCosts");

  const profitDisplay =
    document.getElementById("dashboardProfit");

  // Total number of saved materials.
  if (materialCount) {
    materialCount.textContent = materials.length;
  }

  // Total number of saved recipes.
  if (recipeCount) {
    recipeCount.textContent = recipes.length;
  }

  // Calculate total production costs.
  // Each saved recipe's batch cost is counted once.
  const totalProductionCost = recipes.reduce(
    (total, recipe) => {
      const batchCost = Number(
        recipe.batchCost ?? recipe.totalIngredientCost
      );

      return Number.isFinite(batchCost) && batchCost >= 0
        ? total + batchCost
        : total;
    },
    0
  );

  if (costDisplay) {
    costDisplay.textContent =
      formatCurrency(totalProductionCost);
  }

  // Profit calculation will be implemented
  // after selling prices and profit margins.
  if (profitDisplay) {
    profitDisplay.textContent = "—";
  }

  // Display the five most recent recipes.
  renderDashboardRecentRecipes(recipes);
}


/* =========================================
   MATERIALS - ELEMENTS
   ========================================= */

const materialElements = {
  form: document.getElementById("materialForm"),
  id: document.getElementById("materialId"),
  name: document.getElementById("materialName"),
  category: document.getElementById("materialCategory"),
  quantity: document.getElementById("purchaseQuantity"),
  unit: document.getElementById("purchaseUnit"),
  price: document.getElementById("purchasePrice"),
  table: document.getElementById("materialsTableBody"),
  title: document.getElementById("materialFormTitle"),
  saveButton: document.getElementById("saveMaterialButton"),
  cancelButton: document.getElementById("cancelMaterialEdit")
};

/* =========================================
   RECIPES - ELEMENTS
   ========================================= */

const recipeElements = {
  form: document.getElementById("recipeForm"),
  id: document.getElementById("recipeId"),
  name: document.getElementById("recipeName"),
  yieldQuantity: document.getElementById("recipeYieldQuantity"),
  description: document.getElementById("recipeDescription"),

  // Recipe screens
  detailsScreen: document.getElementById("recipeDetailsScreen"),
  ingredientScreen: document.getElementById("recipeIngredientScreen"),

  // Ingredient entry fields
  ingredientMaterial: document.getElementById("ingredientMaterial"),
  ingredientQuantity: document.getElementById("ingredientQuantity"),
  ingredientUnit: document.getElementById("ingredientUnit"),

  // Ingredient buttons
  addIngredientButton: document.getElementById("addIngredientButton"),
  confirmAddIngredientButton: document.getElementById("confirmAddIngredientButton"),
  cancelIngredientEntryButton: document.getElementById("cancelIngredientEntryButton"),

  ingredientsTable: document.getElementById("recipeIngredientsTableBody"),

  // Cost summary
  ingredientTotal: document.getElementById("recipeIngredientTotal"),
  batchTotal: document.getElementById("recipeBatchTotal"),
  unitCost: document.getElementById("recipeUnitCost"),

  // Saved recipes
  recipesTable: document.getElementById("recipesTableBody"),
  title: document.getElementById("recipeFormTitle"),
  saveButton: document.getElementById("saveRecipeButton"),
  cancelButton: document.getElementById("cancelRecipeEdit")
};

/*
  Temporary ingredient list for the recipe
  currently being created or edited.
*/

let currentRecipeIngredients = [];

/* =========================================
   RECIPES - LOAD MATERIALS
   ========================================= */

async function refreshRecipeMaterialOptions() {
  const select = recipeElements.ingredientMaterial;

  if (!select) return;

  const materials = await getAllRecords("materials");

  select.replaceChildren();

  const defaultOption = document.createElement("option");
  defaultOption.value = "";
  defaultOption.textContent = "Select saved material";

  select.appendChild(defaultOption);

  materials.sort((a, b) => a.name.localeCompare(b.name));

  materials.forEach((material) => {
    const option = document.createElement("option");

    option.value = material.id;
    option.textContent =
      `${material.name} (${formatCurrency(material.unitCost, 6)} / ${material.baseUnit})`;

    select.appendChild(option);
  });
}

/* =========================================
   RECIPES - CALCULATE INGREDIENT COSTS
   ========================================= */

function calculateCurrentRecipeCosts(materials) {
  let total = 0;

  const ingredientSnapshots = currentRecipeIngredients.map(
    (ingredient) => {

      const material = materials.find(
        (item) => item.id === ingredient.materialId
      );

      if (!material) {
        throw new Error(
          `${ingredient.materialName} could not be found in Materials.`
        );
      }

      const ingredientCost = calculateIngredientCost({
        purchasePrice: material.purchasePrice,
        purchaseQuantity: material.purchaseQuantity,
        purchaseUnit: material.purchaseUnit,
        recipeQuantity: ingredient.quantity,
        recipeUnit: ingredient.unit
      });

      total += ingredientCost;

      return {
        materialId: material.id,
        materialName: material.name,
        quantity: ingredient.quantity,
        unit: ingredient.unit,

        purchasePrice: material.purchasePrice,
        purchaseQuantity: material.purchaseQuantity,
        purchaseUnit: material.purchaseUnit,

        unitCost: material.unitCost,
        baseUnit: material.baseUnit,

        ingredientCost
      };
    }
  );

  const yieldQuantity = Number(
    recipeElements.yieldQuantity.value
  );

  const unitCost =
    Number.isFinite(yieldQuantity) && yieldQuantity > 0
      ? total / yieldQuantity
      : 0;

  return {
    total,
    unitCost,
    ingredientCosts: ingredientSnapshots.map(
      (ingredient) => ingredient.ingredientCost
    ),
    ingredientSnapshots
  };
}

/* =========================================
   RECIPES - UPDATE COST SUMMARY
   ========================================= */

async function updateRecipeCostSummary() {
  try {
    const materials = await getAllRecords("materials");

    const costs = calculateCurrentRecipeCosts(materials);

    if (recipeElements.ingredientTotal) {
      recipeElements.ingredientTotal.textContent =
        formatCurrency(costs.total);
    }

    if (recipeElements.batchTotal) {
      recipeElements.batchTotal.textContent =
        formatCurrency(costs.total);
    }

    if (recipeElements.unitCost) {
      recipeElements.unitCost.textContent =
        formatCurrency(costs.unitCost);
    }

    return costs;

  } catch (error) {
    console.error("Costiva recipe costing error:", error);

    showStatus(
      error.message || "Recipe costs could not be calculated.",
      "error"
    );

    throw error;
  }
}

/* =========================================
   RECIPES - DISPLAY INGREDIENTS
   ========================================= */

async function renderRecipeIngredients() {
  const table = recipeElements.ingredientsTable;

  if (!table) return;

  table.replaceChildren();

  if (currentRecipeIngredients.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 5;
    cell.textContent = "No ingredients added yet.";

    row.appendChild(cell);
    table.appendChild(row);

    await updateRecipeCostSummary();
    return;
  }

  const materials = await getAllRecords("materials");

  const costs = calculateCurrentRecipeCosts(materials);

  currentRecipeIngredients.forEach((ingredient, index) => {
    const row = document.createElement("tr");

    const values = [
      ingredient.materialName,
      ingredient.quantity,
      ingredient.unit,
      formatCurrency(costs.ingredientCosts[index])
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    const actionCell = document.createElement("td");
    const removeButton = document.createElement("button");

    removeButton.type = "button";
    removeButton.textContent = "Remove";
    removeButton.dataset.action = "remove-ingredient";
    removeButton.dataset.index = index;
    removeButton.className = "delete-material-button";

    actionCell.appendChild(removeButton);
    row.appendChild(actionCell);

    table.appendChild(row);
  });

  await updateRecipeCostSummary();
}

/* =========================================
   RECIPES - ADD INGREDIENT
   ========================================= */
async function addRecipeIngredient() {
  try {
    const materialId = recipeElements.ingredientMaterial.value;
    const quantity = Number(recipeElements.ingredientQuantity.value);
    const unit = recipeElements.ingredientUnit.value;

    if (!materialId) {
      throw new Error("Please select a material.");
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new Error("Ingredient quantity must be greater than zero.");
    }

    if (!unit) {
      throw new Error("Please select a measurement unit.");
    }

    const materials = await getAllRecords("materials");

    const material = materials.find(
      (item) => item.id === materialId
    );

    if (!material) {
      throw new Error("The selected material could not be found.");
    }

    // Validate measurement compatibility before adding.
    calculateIngredientCost({
      purchasePrice: material.purchasePrice,
      purchaseQuantity: material.purchaseQuantity,
      purchaseUnit: material.purchaseUnit,
      recipeQuantity: quantity,
      recipeUnit: unit
    });

    currentRecipeIngredients.push({
      materialId: material.id,
      materialName: material.name,
      quantity,
      unit
    });

    // Clear the ingredient entry fields.
    recipeElements.ingredientQuantity.value = "";
    recipeElements.ingredientMaterial.value = "";
    recipeElements.ingredientUnit.value = "";

    // Refresh the ingredients table.
    await renderRecipeIngredients();

    // Return to the recipe details screen.
    recipeElements.ingredientScreen.hidden = true;
    recipeElements.detailsScreen.hidden = false;

    showStatus(`${material.name} added to the recipe.`);

  } catch (error) {
    console.error("Costiva add ingredient error:", error);

    showStatus(
      error.message || "The ingredient could not be added.",
      "error"
    );
  }
}

/* =========================================
   RECIPES - REMOVE INGREDIENT
   ========================================= */

async function removeRecipeIngredient(index) {
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= currentRecipeIngredients.length
  ) {
    showStatus("The selected ingredient could not be found.", "error");
    return;
  }

  const removed = currentRecipeIngredients.splice(index, 1);

  await renderRecipeIngredients();

  showStatus(`${removed[0].materialName} removed from the recipe.`);
}


/* =========================================
   RECIPES - EVENT HANDLERS
   ========================================= */

async function setupRecipeIngredientEvents() {

  // Open the separate ingredient entry screen.
  recipeElements.addIngredientButton?.addEventListener(
    "click",
    async () => {
      try {
        // Check that the recipe details are valid first.
        if (!recipeElements.form.reportValidity()) {
          return;
        }

        // Refresh the saved materials dropdown.
        await refreshRecipeMaterialOptions();

        // Clear previous entry values.
        recipeElements.ingredientMaterial.value = "";
        recipeElements.ingredientQuantity.value = "";
        recipeElements.ingredientUnit.value = "";

        // Display the ingredient entry screen.
        recipeElements.detailsScreen.hidden = true;
        recipeElements.ingredientScreen.hidden = false;

      } catch (error) {
        console.error("Costiva ingredient screen error:", error);

        showStatus(
          error.message || "The ingredient screen could not be opened.",
          "error"
        );
      }
    }
  );

  // Confirm and add the selected ingredient.
  recipeElements.confirmAddIngredientButton?.addEventListener(
    "click",
    addRecipeIngredient
  );

  // Cancel ingredient entry and return to recipe details.
  recipeElements.cancelIngredientEntryButton?.addEventListener(
    "click",
    () => {
      recipeElements.ingredientMaterial.value = "";
      recipeElements.ingredientQuantity.value = "";
      recipeElements.ingredientUnit.value = "";

      recipeElements.ingredientScreen.hidden = true;
      recipeElements.detailsScreen.hidden = false;
    }
  );

  // Connect the Remove buttons in the ingredients table.
  recipeElements.ingredientsTable?.addEventListener(
    "click",
    async (event) => {
      const button = event.target.closest(
        'button[data-action="remove-ingredient"]'
      );

      if (!button) return;

      const index = Number(button.dataset.index);

      try {
        await removeRecipeIngredient(index);
      } catch (error) {
        console.error("Costiva ingredient removal error:", error);

        showStatus(
          error.message || "The ingredient could not be removed.",
          "error"
        );
      }
    }
  );

  // Connect the Select buttons in the saved recipes table.
  recipeElements.recipesTable?.addEventListener(
    "click",
    async (event) => {
      const button = event.target.closest(
        'button[data-action="select-recipe"]'
      );

      if (!button) return;

      const recipeId = button.dataset.id;

      await loadRecipeForEditing(recipeId);
    }
  );

   // Connect the Delete buttons in the saved recipes table.
recipeElements.recipesTable?.addEventListener(
  "click",
  async (event) => {
    const button = event.target.closest(
      'button[data-action="delete-recipe"]'
    );

    if (!button) return;

    const recipeId = button.dataset.id;

    await deleteRecipe(recipeId);
  }
);

   
  // Connect the Save Recipe form.
  recipeElements.form?.addEventListener(
    "submit",
    handleRecipeSubmit
  );

  // Connect the Cancel Recipe button.
  recipeElements.cancelButton?.addEventListener(
    "click",
    resetRecipeForm
  );


  // Load saved materials into the ingredient dropdown.
  try {
    await refreshRecipeMaterialOptions();
  } catch (error) {
    console.error("Costiva material dropdown error:", error);

    showStatus(
      "Saved materials could not be loaded into Recipes.",
      "error"
    );
  }
}


/* =========================================
   RECIPES - SAVE AND DISPLAY
   ========================================= */


function renderRecipes(recipes) {
  const table = recipeElements.recipesTable;

  if (!table) return;

  table.replaceChildren();

  if (recipes.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 5;
    cell.textContent = "No recipes have been added yet.";

    row.appendChild(cell);
    table.appendChild(row);
    return;
  }

  recipes.sort((a, b) => a.name.localeCompare(b.name));

  recipes.forEach((recipe) => {
    const row = document.createElement("tr");

    // Create a clickable recipe name.
    const nameCell = document.createElement("td");
    const selectButton = document.createElement("button");

    selectButton.type = "button";
    selectButton.textContent = recipe.name;
    selectButton.dataset.action = "select-recipe";
    selectButton.dataset.id = recipe.id;
    selectButton.className = "material-select-button";

    nameCell.appendChild(selectButton);
    row.appendChild(nameCell);

    const values = [
      recipe.yieldQuantity,
      formatCurrency(recipe.totalIngredientCost),
      formatCurrency(recipe.costPerUnit)
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    // Create the Delete button.
    const actionCell = document.createElement("td");
    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.dataset.action = "delete-recipe";
    deleteButton.dataset.id = recipe.id;
    deleteButton.className = "delete-material-button";

    actionCell.appendChild(deleteButton);
    row.appendChild(actionCell);

    table.appendChild(row);
  });
}

/* =========================================
   RECIPES - REFRESH SAVED RECIPES
   ========================================= */

async function refreshRecipes() {
  const [recipes, materials] = await Promise.all([
    getAllRecords("recipes"),
    getAllRecords("materials")
  ]);

  renderRecipes(recipes);
  updateDashboard(materials, recipes);
}


/* =========================================
   RECIPES - DELETE RECIPE
   ========================================= */

async function deleteRecipe(recipeId) {
  try {
    const recipes = await getAllRecords("recipes");

    const recipe = recipes.find(
      (item) => item.id === recipeId
    );

    if (!recipe) {
      throw new Error("The selected recipe could not be found.");
    }

    // Ask for confirmation before deleting.
    const confirmed = window.confirm(
      `Are you sure you want to delete "${recipe.name}"?`
    );

    if (!confirmed) {
      return;
    }

    // Delete only the selected recipe.
    await deleteRecord("recipes", recipeId);

    // Reset the form if this recipe is currently being edited.
    if (recipeElements.id.value === recipeId) {
      await resetRecipeForm();
    }

    // Refresh the saved recipes and dashboard.
    await refreshRecipes();

    showStatus(`${recipe.name} deleted successfully.`);

  } catch (error) {
    console.error("Costiva recipe deletion error:", error);

    showStatus(
      error.message || "The recipe could not be deleted.",
      "error"
    );
  }
}


/* =========================================
   RECIPES - LOAD RECIPE FOR EDITING
   ========================================= */

async function loadRecipeForEditing(recipeId) {
  try {
    const recipes = await getAllRecords("recipes");

    const recipe = recipes.find(
      (item) => item.id === recipeId
    );

    if (!recipe) {
      throw new Error(
        "The selected recipe could not be found."
      );
    }

    // Load the recipe details.
    recipeElements.id.value = recipe.id;
    recipeElements.name.value = recipe.name;
    recipeElements.yieldQuantity.value = recipe.yieldQuantity;
    recipeElements.description.value = recipe.description || "";

    // Load the saved ingredients.
    currentRecipeIngredients = recipe.ingredients.map(
      (ingredient) => ({
        materialId: ingredient.materialId,
        materialName: ingredient.materialName,
        quantity: ingredient.quantity,
        unit: ingredient.unit
      })
    );

    // Change the form into editing mode.
    recipeElements.title.textContent = "Update Recipe";
    recipeElements.saveButton.textContent = "Save Changes";
    recipeElements.cancelButton.hidden = false;

    // Display the recipe details screen.
    recipeElements.ingredientScreen.hidden = true;
    recipeElements.detailsScreen.hidden = false;

    // Refresh the ingredient table and costs.
    await renderRecipeIngredients();

    showStatus(
      `${recipe.name} loaded successfully.`
    );

  } catch (error) {
    console.error("Costiva recipe loading error:", error);

    showStatus(
      error.message || "The recipe could not be loaded.",
      "error"
    );
  }
}

/* =========================================
   RECIPES - RESET FORM
   ========================================= */

async function resetRecipeForm() {
  recipeElements.form?.reset();

  recipeElements.id.value = "";
  currentRecipeIngredients = [];

  recipeElements.title.textContent = "Create New Recipe";
  recipeElements.saveButton.textContent = "Save Recipe";
  recipeElements.cancelButton.hidden = true;

  recipeElements.ingredientScreen.hidden = true;
  recipeElements.detailsScreen.hidden = false;

  await renderRecipeIngredients();
}


/* =========================================
   RECIPES - SAVE RECIPE
   ========================================= */

async function handleRecipeSubmit(event) {
  event.preventDefault();

  if (!recipeElements.form || !recipeElements.saveButton) {
    return;
  }

  recipeElements.saveButton.disabled = true;

  try {
    const name = recipeElements.name.value.trim();
    const yieldQuantity = Number(
      recipeElements.yieldQuantity.value
    );
    const description =
      recipeElements.description.value.trim();

    const existingId = recipeElements.id.value;

    if (!name) {
      throw new Error("Please enter a recipe name.");
    }

    if (
      !Number.isFinite(yieldQuantity) ||
      yieldQuantity <= 0
    ) {
      throw new Error(
        "Batch yield must be greater than zero."
      );
    }

    if (currentRecipeIngredients.length === 0) {
      throw new Error(
        "Please add at least one ingredient before saving."
      );
    }

    const recipes = await getAllRecords("recipes");

    const duplicate = recipes.find((recipe) =>
      recipe.name.toLowerCase() === name.toLowerCase() &&
      recipe.id !== existingId
    );

    if (duplicate) {
      throw new Error(
        "A recipe with this name already exists."
      );
    }

    const existingRecipe = existingId
      ? recipes.find((recipe) => recipe.id === existingId)
      : null;

    if (existingId && !existingRecipe) {
      throw new Error(
        "The selected recipe could not be found. Please refresh the page."
      );
    }

    const materials = await getAllRecords("materials");
    const costs = calculateCurrentRecipeCosts(materials);

    const now = new Date().toISOString();

    const record = {
      id: existingId || generateId(),
      name,
      yieldQuantity,
      description,

      ingredients: costs.ingredientSnapshots,

      totalIngredientCost: costs.total,
      batchCost: costs.total,
      costPerUnit: costs.unitCost,

      createdAt: existingRecipe?.createdAt || now,
      updatedAt: now
    };

    await saveRecord("recipes", record);

    await refreshRecipes();
    await resetRecipeForm();

    showStatus(
      existingId
        ? "Recipe changes saved successfully."
        : "Recipe saved successfully."
    );

  } catch (error) {
    console.error("Costiva recipe save error:", error);

    showStatus(
      error.message || "The recipe could not be saved.",
      "error"
    );

  } finally {
    recipeElements.saveButton.disabled = false;
  }
}


/* =========================================
   MATERIALS - DISPLAY
   ========================================= */

async function refreshMaterials() {
  const materials = await getAllRecords("materials");
  const recipes = await getAllRecords("recipes");

renderMaterials(materials);
renderRecipes(recipes);
updateDashboard(materials, recipes);
}

function renderMaterials(materials) {
  const table = materialElements.table;

  if (!table) return;

  table.replaceChildren();

  if (materials.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 7;
    cell.textContent = "No materials have been added yet.";

    row.appendChild(cell);
    table.appendChild(row);
    return;
  }

  materials.sort((a, b) => a.name.localeCompare(b.name));

  materials.forEach((material) => {
    const row = document.createElement("tr");

    // Material name is now the selection control.
    const nameCell = document.createElement("td");
    const selectButton = document.createElement("button");

    selectButton.type = "button";
    selectButton.textContent = material.name;
    selectButton.className = "material-select-button";
    selectButton.dataset.action = "select";
    selectButton.dataset.id = material.id;
    selectButton.setAttribute(
      "aria-label",
      `Select ${material.name} to view or change its details`
    );

    nameCell.appendChild(selectButton);
    row.appendChild(nameCell);

    const values = [
      material.category,
      material.purchaseQuantity,
      material.purchaseUnit,
      formatCurrency(material.purchasePrice),
      `${formatCurrency(material.unitCost, 6)} / ${material.baseUnit}`
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    // Only the Delete action remains in the table.
    const actions = document.createElement("td");
    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.className = "delete-material-button";
    deleteButton.dataset.action = "delete";
    deleteButton.dataset.id = material.id;
    deleteButton.setAttribute(
      "aria-label",
      `Delete ${material.name}`
    );

    actions.appendChild(deleteButton);
    row.appendChild(actions);

    table.appendChild(row);
  });
}

/* =========================================
   MATERIALS - FORM VALIDATION
   ========================================= */

function readMaterialForm() {
  const name = materialElements.name.value.trim();
  const category = materialElements.category.value;
  const quantity = Number(materialElements.quantity.value);
  const unit = materialElements.unit.value;
  const price = Number(materialElements.price.value);

  if (!name) {
    throw new Error("Please enter a material name.");
  }

  if (!category) {
    throw new Error("Please select a material category.");
  }

  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error(
      "Total content of package must be greater than zero."
    );
  }

  if (!unit) {
    throw new Error("Please select a purchase unit.");
  }

  if (!Number.isFinite(price) || price < 0) {
    throw new Error("Purchase price cannot be negative.");
  }

  const costing = calculateUnitCost(quantity, unit, price);

  return {
    name,
    category,
    purchaseQuantity: quantity,
    purchaseUnit: unit,
    purchasePrice: price,
    ...costing
  };
}

/* =========================================
   MATERIALS - ADD AND UPDATE
   ========================================= */

async function handleMaterialSubmit(event) {
  event.preventDefault();

  if (!materialElements.form || !materialElements.saveButton) return;

  materialElements.saveButton.disabled = true;

  try {
    const formData = readMaterialForm();
    const materials = await getAllRecords("materials");
    const existingId = materialElements.id.value;

    const duplicate = materials.find((material) =>
      material.name.toLowerCase() === formData.name.toLowerCase() &&
      material.id !== existingId
    );

    if (duplicate) {
      throw new Error("A material with this name already exists.");
    }

    const existingMaterial = existingId
      ? materials.find((material) => material.id === existingId)
      : null;

    if (existingId && !existingMaterial) {
      throw new Error(
        "The selected material could not be found. Please refresh the page."
      );
    }

    const record = {
      id: existingId || generateId(),
      ...formData,
      createdAt: existingMaterial?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await saveRecord("materials", record);

    resetMaterialForm();
    await refreshMaterials();

    showStatus(
      existingId
        ? "Material changes saved successfully."
        : "Material added and saved successfully."
    );

  } catch (error) {
    console.error("Costiva material save error:", error);

    showStatus(
      error.message || "The material could not be saved.",
      "error"
    );

  } finally {
    materialElements.saveButton.disabled = false;
  }
}

/* =========================================
   MATERIALS - SELECT AND POPULATE FORM
   ========================================= */

function selectMaterial(material) {
  materialElements.id.value = material.id;
  materialElements.name.value = material.name;
  materialElements.category.value = material.category;
  materialElements.quantity.value = material.purchaseQuantity;
  materialElements.unit.value = material.purchaseUnit;
  materialElements.price.value = material.purchasePrice;

  materialElements.title.textContent = "Update Material";
  materialElements.saveButton.textContent = "Save Changes";
  materialElements.cancelButton.hidden = false;

  materialElements.name.focus();

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });

  showStatus(
    `${material.name} selected. You can now make changes.`
  );
}

/* =========================================
   MATERIALS - RESET FORM
   ========================================= */

function resetMaterialForm() {
  materialElements.form?.reset();

  if (materialElements.id) {
    materialElements.id.value = "";
  }

  if (materialElements.title) {
    materialElements.title.textContent = "Add New Material";
  }

  if (materialElements.saveButton) {
    materialElements.saveButton.textContent = "Save Material";
  }

  if (materialElements.cancelButton) {
    materialElements.cancelButton.hidden = true;
  }
}

/* =========================================
   MATERIALS - DELETE
   ========================================= */


async function removeMaterial(id) {
  try {
    // Retrieve all saved recipes.
    const recipes = await getAllRecords("recipes");

    // Find recipes that use this material.
    const dependentRecipes = recipes.filter((recipe) =>
      recipe.ingredients?.some(
        (ingredient) => ingredient.materialId === id
      )
    );

    // Prevent deletion if the material is being used.
    if (dependentRecipes.length > 0) {
      const recipeNames = dependentRecipes
        .map((recipe) => recipe.name)
        .join(", ");

      throw new Error(
        `This material cannot be deleted because it is used in: ${recipeNames}.`
      );
    }

    // Confirm deletion if the material is not in use.
    const confirmed = window.confirm(
      "Are you sure you want to delete this material?"
    );

    if (!confirmed) return;

    await deleteRecord("materials", id);

    if (materialElements.id.value === id) {
      resetMaterialForm();
    }

    await refreshMaterials();

    showStatus("Material deleted successfully.");

  } catch (error) {
    console.error("Costiva material deletion error:", error);

    showStatus(
      error.message || "The material could not be deleted.",
      "error"
    );
  }
}

/* =========================================
   MATERIALS - EVENT HANDLERS
   ========================================= */

function setupMaterials() {
  if (!materialElements.form) {
    console.warn("Costiva Materials form was not found.");
    return;
  }

  materialElements.form.addEventListener(
    "submit",
    handleMaterialSubmit
  );

  materialElements.cancelButton?.addEventListener(
    "click",
    resetMaterialForm
  );

  materialElements.table?.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const { action, id } = button.dataset;

    if (!id) return;

    try {
      if (action === "delete") {
        await removeMaterial(id);
        return;
      }

      if (action === "select") {
        const materials = await getAllRecords("materials");
        const material = materials.find((item) => item.id === id);

        if (!material) {
          throw new Error(
            "The selected material could not be found. Please refresh the page."
          );
        }

        selectMaterial(material);
      }

    } catch (error) {
      console.error("Costiva material action error:", error);

      showStatus(
        error.message || "The requested action could not be completed.",
        "error"
      );
    }
  });
}

/* =========================================
   DATABASE INITIALISATION
   ========================================= */

async function initialiseDatabase() {
  try {
    const [materials, recipes] = await Promise.all([
      getAllRecords("materials"),
      getAllRecords("recipes")
    ]);

   renderMaterials(materials);
   renderRecipes(recipes);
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
    console.warn("Service workers are not supported.");
    return false;
  }

  try {
    const registration =
      await navigator.serviceWorker.register("./service-worker.js");

    console.info(
      "Costiva service worker registered successfully:",
      registration.scope
    );

    return true;

  } catch (error) {
    console.error("Costiva service worker registration failed:", error);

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
  setupMaterials();

  await initialiseDatabase();

  await setupRecipeIngredientEvents();

  await registerServiceWorker();

  console.info(`${APP_NAME} initialisation completed.`);
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    startCostiva,
    { once: true }
  );
} else {
  startCostiva();
}
