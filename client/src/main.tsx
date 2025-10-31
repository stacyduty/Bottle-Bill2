import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Register Service Worker for offline functionality
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' })
      .then((registration) => {
        console.log('✅ Service Worker registered for offline mode:', registration.scope);
        
        // Check for updates every hour
        setInterval(() => {
          registration.update();
        }, 60 * 60 * 1000);
        
        // Listen for new service worker installations
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                // New service worker available - auto-update
                newWorker.postMessage({ type: 'SKIP_WAITING' });
                window.location.reload();
              }
            });
          }
        });
      })
      .catch((error) => {
        console.warn('Service Worker registration failed (offline mode unavailable):', error);
      });
  });
}

// Handle online/offline status with queue processing
window.addEventListener('online', () => {
  console.log('🌐 Back online - syncing queued requests...');
  
  // Trigger offline queue processing
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({ type: 'SYNC_QUEUE' });
  }
});

window.addEventListener('offline', () => {
  console.log('📴 Offline mode active - requests will be queued for sync');
});

createRoot(document.getElementById("root")!).render(<App />);
