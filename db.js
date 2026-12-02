
/* =========================================
   COSTIVA - DATABASE MANAGEMENT
   Database: costiva-rebuild-db
   ========================================= */

const DB_NAME = "costiva-rebuild-db";
const DB_VERSION = 1;

/*
  Database stores:
  1. materials
  2. recipes
  3. overheads
  4. costingHistory
  5. settings
  6. metadata
*/

// Open or create the Costiva database.
export function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(
        new Error("IndexedDB is not supported by this browser.")
      );
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      const stores = [
        "materials",
        "recipes",
        "overheads",
        "costingHistory",
        "settings",
        "metadata"
      ];

      stores.forEach((storeName) => {
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName, {
            keyPath: "id"
          });
        }
      });
    };

    request.onsuccess = () => {
      const db = request.result;

      db.onversionchange = () => {
        db.close();
      };

      resolve(db);
    };

    request.onerror = () => {
      reject(
        request.error ||
        new Error("Unable to open the Costiva database.")
      );
    };

    request.onblocked = () => {
      console.warn(
        "Database upgrade is blocked by another open Costiva tab."
      );
    };
  });
}

/*
  Save or update a record.

  The Promise resolves only after the transaction
  has completed successfully.
*/

export async function saveRecord(storeName, record) {
  validateRecord(storeName, record);

  const db = await openDatabase();

  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(
        storeName,
        "readwrite"
      );

      const store = transaction.objectStore(storeName);

      store.put(record);

      transaction.oncomplete = () => {
        resolve({
          success: true,
          id: record.id
        });
      };

      transaction.onerror = () => {
        reject(
          transaction.error ||
          new Error("Unable to save the record.")
        );
      };

      transaction.onabort = () => {
        reject(
          transaction.error ||
          new Error("The save operation was cancelled.")
        );
      };
    });
  } finally {
    db.close();
  }
}

/*
  Retrieve one record by its ID.
*/

export async function getRecord(storeName, id) {
  validateStoreName(storeName);

  if (id === undefined || id === null || id === "") {
    throw new Error("A valid record ID is required.");
  }

  const db = await openDatabase();

  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(
        storeName,
        "readonly"
      );

      const request = transaction
        .objectStore(storeName)
        .get(id);

      request.onsuccess = () => {
        resolve(request.result ?? null);
      };

      request.onerror = () => {
        reject(
          request.error ||
          new Error("Unable to retrieve the record.")
        );
      };

      transaction.onabort = () => {
        reject(
          transaction.error ||
          new Error("The retrieval operation was cancelled.")
        );
      };
    });
  } finally {
    db.close();
  }
}

/*
  Retrieve all records from a store.
*/

export async function getAllRecords(storeName) {
  validateStoreName(storeName);

  const db = await openDatabase();

  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(
        storeName,
        "readonly"
      );

      const request = transaction
        .objectStore(storeName)
        .getAll();

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(
          request.error ||
          new Error("Unable to retrieve records.")
        );
      };

      transaction.onabort = () => {
        reject(
          transaction.error ||
          new Error("The retrieval operation was cancelled.")
        );
      };
    });
  } finally {
    db.close();
  }
}

/*
  Delete a record by its ID.
*/

export async function deleteRecord(storeName, id) {
  validateStoreName(storeName);

  if (id === undefined || id === null || id === "") {
    throw new Error("A valid record ID is required.");
  }

  const db = await openDatabase();

  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(
        storeName,
        "readwrite"
      );

      transaction.objectStore(storeName).delete(id);

      transaction.oncomplete = () => {
        resolve({
          success: true,
          id
        });
      };

      transaction.onerror = () => {
        reject(
          transaction.error ||
          new Error("Unable to delete the record.")
        );
      };

      transaction.onabort = () => {
        reject(
          transaction.error ||
          new Error("The delete operation was cancelled.")
        );
      };
    });
  } finally {
    db.close();
  }
}

/*
  Check that a store name is valid.
*/

function validateStoreName(storeName) {
  const allowedStores = [
    "materials",
    "recipes",
    "overheads",
    "costingHistory",
    "settings",
    "metadata"
  ];

  if (!allowedStores.includes(storeName)) {
    throw new Error(
      `Invalid Costiva database store: ${storeName}`
    );
  }
}

/*
  Validate records before saving.
*/

function validateRecord(storeName, record) {
  validateStoreName(storeName);

  if (!record || typeof record !== "object") {
    throw new Error("A valid record is required.");
  }

  if (
    record.id === undefined ||
    record.id === null ||
    record.id === ""
  ) {
    throw new Error("Every record must have a unique ID.");
  }
}
