const connectionStatus = document.getElementById('connection-status');
const cacheStatus = document.getElementById('cache-status');
const displayStatus = document.getElementById('display-status');
const checkButton = document.getElementById('check-connection');
const standalone = matchMedia('(display-mode: standalone)');

function reportDisplay() {
  displayStatus.textContent = standalone.matches || navigator.standalone === true
    ? 'Opened as a Home Screen app.'
    : 'Opened in a browser.';
}

let networkCheck;
async function checkConnection() {
  networkCheck?.abort();
  networkCheck = undefined;
  checkButton.disabled = false;
  if (!navigator.onLine) {
    connectionStatus.textContent = 'Offline. You can read the setup guide on this page.';
    return;
  }

  const controller = new AbortController();
  networkCheck = controller;
  checkButton.disabled = true;
  connectionStatus.textContent = 'Checking the website…';
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch('/companion/availability.json', {
      cache: 'no-store', credentials: 'omit', redirect: 'error', signal: controller.signal,
    });
    if (!response.ok || (await response.json()).service !== 'VENKY Code web companion') {
      throw new Error('Unexpected response');
    }
    if (networkCheck === controller) connectionStatus.textContent = 'Website reachable.';
  } catch {
    if (networkCheck === controller) {
      connectionStatus.textContent = 'Website unreachable. Check your internet connection and try again.';
    }
  } finally {
    clearTimeout(timeout);
    if (networkCheck === controller) {
      networkCheck = undefined;
      checkButton.disabled = false;
    }
  }
}

async function prepareOfflineGuide() {
  if (!isSecureContext || !('serviceWorker' in navigator)) {
    cacheStatus.textContent = 'Offline storage requires HTTPS and a browser with service worker support.';
    return;
  }
  try {
    const registration = await navigator.serviceWorker.register('/companion/sw.js', {
      scope: '/companion/', updateViaCache: 'none',
    });
    if (registration.active) {
      cacheStatus.textContent = 'Guide saved on this device.';
      return;
    }
    const installing = registration.installing ?? registration.waiting;
    if (!installing) throw new Error('Worker was not installed');
    function reportWorkerState() {
      if (installing.state === 'activated') cacheStatus.textContent = 'Guide saved on this device.';
      if (installing.state === 'redundant') cacheStatus.textContent = 'Could not save the guide. Open this page online and try again.';
    }
    installing.addEventListener('statechange', reportWorkerState);
    reportWorkerState();
  } catch {
    cacheStatus.textContent = navigator.serviceWorker.controller
      ? 'Guide saved on this device.'
      : 'Could not save the guide. Open this page online and try again.';
  }
}

reportDisplay();
standalone.addEventListener('change', reportDisplay);
checkButton.hidden = false;
checkButton.addEventListener('click', checkConnection);
window.addEventListener('online', checkConnection);
window.addEventListener('offline', checkConnection);
window.addEventListener('pageshow', event => { if (event.persisted) checkConnection(); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') checkConnection();
});
checkConnection();
prepareOfflineGuide();
