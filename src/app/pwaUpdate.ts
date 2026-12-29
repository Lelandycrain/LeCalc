import { Capacitor } from '@capacitor/core';

type Listener = () => void;

let started = false;
let registration: ServiceWorkerRegistration | null = null;
let waitingWorker: ServiceWorker | null = null;
let reloading = false;
const listeners = new Set<Listener>();

function emit() {
  for (const listener of [...listeners]) listener();
}

function markWaiting(reg: ServiceWorkerRegistration) {
  // A waiting worker on the very first install is not an update: the page is
  // not yet controlled. Only offer a reload when an existing worker is active.
  if (reg.waiting && navigator.serviceWorker.controller) {
    waitingWorker = reg.waiting;
    emit();
  }
}

export function subscribePwaUpdate(listener: Listener): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function getPwaUpdateReady(): boolean {
  return waitingWorker !== null;
}

/** Ask the waiting worker to activate, then reload once it takes control. */
export function applyPwaUpdate(): void {
  const worker = waitingWorker ?? registration?.waiting;
  if (!worker) return;
  if (!reloading) {
    reloading = true;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      window.location.reload();
    }, { once: true });
    window.setTimeout(() => {
      if (reloading) window.location.reload();
    }, 3000);
  }
  worker.postMessage({ type: 'SKIP_WAITING' });
}

export function registerPwaServiceWorker(): void {
  if (started) return;
  if (!import.meta.env.PROD || !('serviceWorker' in navigator) || Capacitor.isNativePlatform()) return;
  started = true;
  const register = async () => {
    try {
      const swUrl = new URL('sw.js', document.baseURI).toString();
      const scope = new URL('./', document.baseURI).toString();
      const reg = await navigator.serviceWorker.register(swUrl, { scope });
      registration = reg;
      markWaiting(reg);
      reg.addEventListener('updatefound', () => {
        const installing = reg.installing;
        if (!installing) return;
        const onState = () => {
          if (installing.state === 'installed') markWaiting(reg);
        };
        installing.addEventListener('statechange', onState);
        onState();
      });
      const check = () => {
        if (document.visibilityState === 'visible') void reg.update().catch(() => undefined);
      };
      window.setInterval(check, 30 * 60 * 1000);
      document.addEventListener('visibilitychange', check);
    } catch {
      started = false;
      // Service workers can be unavailable in private contexts or embedded
      // WebViews. The app continues to work online without the update banner.
    }
  };
  // The caller defers registration until the math engine is ready. That can
  // happen while the window's load event is being dispatched, where waiting
  // for another load event would leave the app without a service worker.
  void register();
}
