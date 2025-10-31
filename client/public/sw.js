// BottleBill.app Service Worker - Offline Mode Support with Request Queueing
const CACHE_NAME = 'bottlebill-v2.0.0';
const RUNTIME_CACHE = 'bottlebill-runtime';
const DB_NAME = 'bottlebill-offline';
const DB_VERSION = 1;
const OFFLINE_QUEUE_STORE = 'offline-queue';

// Assets to cache immediately on install
const PRECACHE_ASSETS = [
  '/',
  '/logo-buzz.png',
  '/manifest.json',
];

// Initialize IndexedDB for offline queue
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(OFFLINE_QUEUE_STORE)) {
        db.createObjectStore(OFFLINE_QUEUE_STORE, { keyPath: 'id', autoIncrement: true });
      }
    };
  });
}

// Add request to offline queue
async function queueRequest(url, method, body, headers) {
  try {
    const db = await openDB();
    const tx = db.transaction(OFFLINE_QUEUE_STORE, 'readwrite');
    const store = tx.objectStore(OFFLINE_QUEUE_STORE);
    
    // Wrap IDBRequest in Promise
    await new Promise((resolve, reject) => {
      const request = store.add({
        url,
        method,
        body,
        headers: headers || {},
        timestamp: Date.now()
      });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    
    console.log('📥 Queued offline request:', method, url);
    
    // Register background sync if supported
    if ('sync' in self.registration) {
      try {
        await self.registration.sync.register('sync-offline-queue');
        console.log('✅ Background sync registered for offline queue');
      } catch (syncError) {
        console.log('⚠️ Background sync not available, will sync manually when online');
      }
    }
  } catch (error) {
    console.error('Failed to queue request:', error);
  }
}

// Process offline queue when back online
async function processOfflineQueue() {
  try {
    const db = await openDB();
    
    // Wrap getAll() in Promise
    const tx = db.transaction(OFFLINE_QUEUE_STORE, 'readonly');
    const store = tx.objectStore(OFFLINE_QUEUE_STORE);
    const requests = await new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    
    if (!requests || requests.length === 0) {
      console.log('✅ No queued requests to process');
      return;
    }
    
    console.log(`🔄 Processing ${requests.length} queued requests...`);
    
    for (const req of requests) {
      try {
        const response = await fetch(req.url, {
          method: req.method,
          headers: { ...req.headers, 'Content-Type': 'application/json' },
          body: req.body ? JSON.stringify(req.body) : undefined
        });
        
        if (response.ok) {
          // Remove from queue on success - wrap delete() in Promise
          const deleteTx = db.transaction(OFFLINE_QUEUE_STORE, 'readwrite');
          const deleteStore = deleteTx.objectStore(OFFLINE_QUEUE_STORE);
          
          await new Promise((resolve, reject) => {
            const request = deleteStore.delete(req.id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
          
          console.log('✅ Synced offline request:', req.method, req.url);
          
          // Notify UI that sync completed
          const clients = await self.clients.matchAll();
          clients.forEach(client => {
            client.postMessage({ 
              type: 'SYNC_SUCCESS', 
              url: req.url,
              method: req.method
            });
          });
        }
      } catch (error) {
        console.log('⏳ Request still offline, will retry:', req.url);
      }
    }
    
    console.log('✅ Offline queue processing complete');
  } catch (error) {
    console.error('Failed to process offline queue:', error);
  }
}

// Install event - cache core assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME && name !== RUNTIME_CACHE)
          .map((name) => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch event - Network First for GET API, Queue POST requests when offline
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip cross-origin requests
  if (url.origin !== location.origin) {
    return;
  }

  // API requests
  if (url.pathname.startsWith('/api/')) {
    // GET requests: Network First with cache fallback
    if (request.method === 'GET') {
      event.respondWith(
        Promise.race([
          fetch(request).then((response) => {
            // Cache successful responses
            if (response.ok) {
              const clone = response.clone();
              caches.open(RUNTIME_CACHE).then((cache) => {
                cache.put(request, clone);
              });
            }
            return response;
          }),
          // Timeout after 3 seconds
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Network timeout')), 3000)
          )
        ]).catch(() => {
          // Fallback to cache if network fails
          return caches.match(request).then((cached) => {
            if (cached) {
              return cached;
            }
            // Return offline response
            return new Response(
              JSON.stringify({ 
                error: 'Offline - Please reconnect to sync data',
                offline: true 
              }),
              { 
                status: 503,
                headers: { 'Content-Type': 'application/json' }
              }
            );
          });
        })
      );
      return;
    }

    // POST/PUT/DELETE requests: Queue when offline, otherwise pass through
    if (request.method === 'POST' || request.method === 'PUT' || request.method === 'DELETE') {
      event.respondWith(
        (async () => {
          // Clone request BEFORE fetch to preserve body
          const requestClone = request.clone();
          
          try {
            // Try to fetch from network
            const response = await fetch(request);
            return response;
          } catch (error) {
            // Network failed - queue the request for later
            try {
              const body = await requestClone.json().catch(() => null);
              const headers = {};
              requestClone.headers.forEach((value, key) => {
                headers[key] = value;
              });
              
              await queueRequest(requestClone.url, requestClone.method, body, headers);
              
              // Return a response indicating the request was queued
              return new Response(
                JSON.stringify({ 
                  error: 'Offline - Request queued for automatic sync',
                  queued: true,
                  offline: true,
                  message: 'Your data will be saved when you reconnect to the internet'
                }),
                { 
                  status: 202, // 202 Accepted
                  headers: { 'Content-Type': 'application/json' }
                }
              );
            } catch (queueError) {
              // Fallback if queueing fails
              console.error('Failed to queue request:', queueError);
              return new Response(
                JSON.stringify({ 
                  error: 'Offline - Unable to queue request',
                  offline: true
                }),
                { 
                  status: 503,
                  headers: { 'Content-Type': 'application/json' }
                }
              );
            }
          }
        })()
      );
      return;
    }
  }

  // Static assets: Cache First
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) {
        return cached;
      }
      
      return fetch(request).then((response) => {
        // Only cache GET requests for static assets
        if (response.ok && request.method === 'GET') {
          const clone = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => {
            cache.put(request, clone);
          });
        }
        return response;
      }).catch(() => {
        // Return offline page for navigation requests
        if (request.mode === 'navigate') {
          return caches.match('/');
        }
        return new Response('Offline', { status: 503 });
      });
    })
  );
});

// Handle messages from clients
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'CLEAR_CACHE') {
    event.waitUntil(
      caches.keys().then((cacheNames) => {
        return Promise.all(cacheNames.map((name) => caches.delete(name)));
      })
    );
  }
  
  if (event.data && event.data.type === 'SYNC_QUEUE') {
    event.waitUntil(processOfflineQueue());
  }
});

// Periodic background sync (when browser supports it)
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-offline-queue') {
    event.waitUntil(processOfflineQueue());
  }
});

// Process queue when coming online
self.addEventListener('online', () => {
  processOfflineQueue();
});
