// SM Momsy PWA Service Worker
// Versione avanzata con strategie di caching intelligenti

const CACHE_NAME = 'sm-momsy-v1.0.0';
const API_CACHE_NAME = 'sm-api-cache-v1';
const STATIC_CACHE_NAME = 'sm-static-v1';
const RUNTIME_CACHE_NAME = 'sm-runtime-v1';

// File da cacheare immediatamente (App Shell)
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/login',
  '/dashboard',
  '/manifest.json',
  '/assets/icons/icon-192x192.png',
  '/assets/icons/icon-512x512.png',
  // CSS e JS chunks verranno aggiunti automaticamente da Angular
];

// API endpoints da cacheare
const API_ENDPOINTS = [
  '/api/auth',
  '/api/orders',
  '/api/clients',
  '/api/dashboard-stats'
];

// Installazione del Service Worker
self.addEventListener('install', (event) => {
  console.log('[SW] Installing Service Worker...');
  
  event.waitUntil(
    Promise.all([
      // Cache dei file statici
      caches.open(STATIC_CACHE_NAME).then((cache) => {
        console.log('[SW] Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      }),
      
      // Preload delle route principali
      caches.open(RUNTIME_CACHE_NAME).then((cache) => {
        console.log('[SW] Preloading main routes');
        return Promise.allSettled([
          cache.add('/login'),
          cache.add('/dashboard')
        ]);
      })
    ]).then(() => {
      console.log('[SW] Installation completed');
      // Forza l'attivazione immediata
      return self.skipWaiting();
    })
  );
});

// Attivazione del Service Worker
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating Service Worker...');
  
  event.waitUntil(
    Promise.all([
      // Pulizia cache obsolete
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((cacheName) => {
              return cacheName !== CACHE_NAME && 
                     cacheName !== API_CACHE_NAME && 
                     cacheName !== STATIC_CACHE_NAME &&
                     cacheName !== RUNTIME_CACHE_NAME;
            })
            .map((cacheName) => {
              console.log('[SW] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            })
        );
      }),
      
      // Prendi il controllo di tutti i client
      self.clients.claim()
    ]).then(() => {
      console.log('[SW] Service Worker activated and ready');
    })
  );
});

// Intercettazione delle richieste (Fetch Strategy)
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  
  // Strategia per le API calls
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(handleApiRequest(event.request));
    return;
  }
  
  // Strategia per gli asset statici
  if (isStaticAsset(event.request)) {
    event.respondWith(handleStaticAsset(event.request));
    return;
  }
  
  // Strategia per le route dell'app (SPA)
  if (event.request.mode === 'navigate') {
    event.respondWith(handleNavigation(event.request));
    return;
  }
  
  // Default: network first con fallback alla cache
  event.respondWith(handleDefault(event.request));
});

// Gestione richieste API - Network First con Cache Fallback
async function handleApiRequest(request) {
  const cache = await caches.open(API_CACHE_NAME);
  
  try {
    // Prova prima la network
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      // Salva in cache solo le risposte OK
      const responseClone = networkResponse.clone();
      await cache.put(request, responseClone);
      
      // Aggiungi timestamp per gestire la scadenza
      const timestampedResponse = new Response(networkResponse.body, {
        status: networkResponse.status,
        statusText: networkResponse.statusText,
        headers: {
          ...networkResponse.headers,
          'sw-cached-at': Date.now().toString()
        }
      });
      
      return timestampedResponse;
    }
    
    throw new Error(`Network response not ok: ${networkResponse.status}`);
  } catch (error) {
    console.log('[SW] Network failed for API, trying cache:', error);
    
    const cachedResponse = await cache.match(request);
    if (cachedResponse) {
      // Controlla se la cache è troppo vecchia (es. 5 minuti)
      const cachedAt = cachedResponse.headers.get('sw-cached-at');
      const isExpired = cachedAt && (Date.now() - parseInt(cachedAt) > 5 * 60 * 1000);
      
      if (!isExpired) {
        return cachedResponse;
      }
    }
    
    // Fallback per dati offline
    return createOfflineFallback(request);
  }
}

// Gestione asset statici - Cache First
async function handleStaticAsset(request) {
  const cache = await caches.open(STATIC_CACHE_NAME);
  const cachedResponse = await cache.match(request);
  
  if (cachedResponse) {
    return cachedResponse;
  }
  
  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      await cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    console.log('[SW] Failed to fetch static asset:', request.url);
    throw error;
  }
}

// Gestione navigazione - App Shell
async function handleNavigation(request) {
  const cache = await caches.open(RUNTIME_CACHE_NAME);
  
  try {
    // Prova prima la network per avere sempre la versione più aggiornata
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      await cache.put(request, networkResponse.clone());
      return networkResponse;
    }
  } catch (error) {
    console.log('[SW] Network failed for navigation, using cache');
  }
  
  // Fallback alla cache
  const cachedResponse = await cache.match(request);
  if (cachedResponse) {
    return cachedResponse;
  }
  
  // Ultimo fallback: app shell (index.html)
  const shellCache = await caches.open(STATIC_CACHE_NAME);
  return shellCache.match('/index.html') || shellCache.match('/');
}

// Gestione default
async function handleDefault(request) {
  try {
    return await fetch(request);
  } catch (error) {
    const cache = await caches.open(RUNTIME_CACHE_NAME);
    const cachedResponse = await cache.match(request);
    return cachedResponse || new Response('Offline', { status: 503 });
  }
}

// Utility: controlla se è un asset statico
function isStaticAsset(request) {
  const url = new URL(request.url);
  return url.pathname.startsWith('/assets/') || 
         url.pathname.endsWith('.css') ||
         url.pathname.endsWith('.js') ||
         url.pathname.endsWith('.png') ||
         url.pathname.endsWith('.jpg') ||
         url.pathname.endsWith('.svg') ||
         url.pathname.includes('feather');
}

// Crea fallback offline per API
function createOfflineFallback(request) {
  const url = new URL(request.url);
  
  // Fallback specifici per endpoint
  if (url.pathname.includes('/dashboard-stats')) {
    return new Response(JSON.stringify({
      ordersCount: 0,
      revenue: 0,
      pendingShipments: 0,
      avgMargin: 0,
      offline: true
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }
  
  if (url.pathname.includes('/orders')) {
    return new Response(JSON.stringify({
      orders: [],
      offline: true,
      message: 'Dati non disponibili offline'
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }
  
  return new Response(JSON.stringify({
    error: 'Offline',
    message: 'Connessione non disponibile'
  }), {
    status: 503,
    headers: { 'Content-Type': 'application/json' }
  });
}

// Background Sync per sincronizzare dati quando torna la connessione
self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync triggered:', event.tag);
  
  if (event.tag === 'sync-pending-data') {
    event.waitUntil(syncPendingData());
  }
});

async function syncPendingData() {
  console.log('[SW] Syncing pending data...');
  
  // Qui implementeresti la logica per sincronizzare
  // i dati memorizzati offline quando torna la connessione
  try {
    const pendingData = await getPendingDataFromIndexedDB();
    
    for (const item of pendingData) {
      try {
        await fetch(item.url, {
          method: item.method,
          body: item.data,
          headers: item.headers
        });
        
        // Rimuovi dall'IndexedDB dopo il sync
        await removePendingDataFromIndexedDB(item.id);
      } catch (error) {
        console.error('[SW] Failed to sync item:', item.id, error);
      }
    }
    
    // Notifica l'app del completamento del sync
    const clients = await self.clients.matchAll();
    clients.forEach(client => {
      client.postMessage({
        type: 'SYNC_COMPLETED',
        timestamp: Date.now()
      });
    });
    
  } catch (error) {
    console.error('[SW] Sync failed:', error);
  }
}

// Push Notifications
self.addEventListener('push', (event) => {
  console.log('[SW] Push received');
  
  const options = {
    body: 'Hai nuove notifiche da SM Momsy',
    icon: '/assets/icons/icon-192x192.png',
    badge: '/assets/icons/badge-72x72.png',
    tag: 'sm-notification',
    requireInteraction: false,
    actions: [
      {
        action: 'open',
        title: 'Apri App'
      },
      {
        action: 'dismiss',
        title: 'Ignora'
      }
    ]
  };
  
  if (event.data) {
    const data = event.data.json();
    options.body = data.body || options.body;
    options.title = data.title || 'SM Momsy';
  }
  
  event.waitUntil(
    self.registration.showNotification('SM Momsy', options)
  );
});

// Gestione click notifiche
self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notification clicked:', event.action);
  
  event.notification.close();
  
  if (event.action === 'open' || !event.action) {
    event.waitUntil(
      self.clients.matchAll().then((clients) => {
        // Cerca se l'app è già aperta
        const existingClient = clients.find(client => 
          client.url.includes(self.location.origin) && client.focus
        );
        
        if (existingClient) {
          return existingClient.focus();
        }
        
        // Apri nuova finestra
        return self.clients.openWindow('/dashboard');
      })
    );
  }
});

// Message handling per comunicazione con l'app
self.addEventListener('message', (event) => {
  console.log('[SW] Message received:', event.data);
  
  if (event.data && event.data.type) {
    switch (event.data.type) {
      case 'SKIP_WAITING':
        self.skipWaiting();
        break;
        
      case 'GET_VERSION':
        event.ports[0].postMessage({
          version: CACHE_NAME,
          timestamp: Date.now()
        });
        break;
        
      case 'CLEAR_CACHE':
        clearAllCaches().then(() => {
          event.ports[0].postMessage({ success: true });
        });
        break;
    }
  }
});

async function clearAllCaches() {
  const cacheNames = await caches.keys();
  await Promise.all(cacheNames.map(name => caches.delete(name)));
}

// Utility functions per IndexedDB (placeholder)
async function getPendingDataFromIndexedDB() {
  // Implementa la logica per recuperare dati pending da IndexedDB
  return [];
}

async function removePendingDataFromIndexedDB(id) {
  // Implementa la logica per rimuovere dati da IndexedDB
  console.log('Removing from IndexedDB:', id);
}