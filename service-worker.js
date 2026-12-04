
/* =========================================
   COSTIVA - SERVICE WORKER
   Offline support and application caching
   ========================================= */

const CACHE_NAME = "costiva-cache-v10";

const APP_FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./db.js",
  "./calculations.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

/* =========================================
   INSTALL
   Cache the essential application files.
   ========================================= */

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
      .catch((error) => {
        console.error("Costiva cache installation failed:", error);
        throw error;
      })
  );
});

/* =========================================
   ACTIVATE
   Remove outdated Costiva caches.
   ========================================= */

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        const oldCaches = cacheNames.filter(
          (name) =>
            name.startsWith("costiva-cache-") &&
            name !== CACHE_NAME
        );

        return Promise.all(
          oldCaches.map((name) => caches.delete(name))
        );
      })
      .then(() => self.clients.claim())
  );
});

/* =========================================
   FETCH
   Serve cached files when offline.
   ========================================= */

self.addEventListener("fetch", (event) => {
  const request = event.request;

  // Only handle normal GET requests.
  if (request.method !== "GET") {
    return;
  }

  const requestURL = new URL(request.url);

  // Only handle requests from this application.
  if (requestURL.origin !== self.location.origin) {
    return;
  }

  // Handle application navigation.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const responseCopy = response.clone();

            caches.open(CACHE_NAME)
              .then((cache) =>
                cache.put("./index.html", responseCopy)
              )
              .catch((error) => {
                console.warn("Navigation cache update failed:", error);
              });
          }

          return response;
        })
        .catch(async () => {
          const cachedPage = await caches.match("./index.html");

          if (cachedPage) {
            return cachedPage;
          }

          return new Response(
            "Costiva is currently offline. Please reconnect and try again.",
            {
              status: 503,
              headers: {
                "Content-Type": "text/plain; charset=utf-8"
              }
            }
          );
        })
    );

    return;
  }

  // Handle other same-origin GET requests.
  event.respondWith(
    caches.match(request)
      .then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }

        return fetch(request)
          .then((response) => {
            if (!response.ok) {
              return response;
            }

            const responseCopy = response.clone();

            caches.open(CACHE_NAME)
              .then((cache) => cache.put(request, responseCopy))
              .catch((error) => {
                console.warn("Asset cache update failed:", error);
              });

            return response;
          });
      })
      .catch(() => {
        return new Response(
          "This Costiva resource is unavailable offline.",
          {
            status: 503,
            headers: {
              "Content-Type": "text/plain; charset=utf-8"
            }
          }
        );
      })
  );
});
