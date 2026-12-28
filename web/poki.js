// Included only by the Poki build. The game remains playable if the SDK is blocked.
document.documentElement.classList.add('poki');
const platform = (() => {
  let sdk;
  let playing = false;
  let busy = false;
  let events = Promise.resolve();

  function deadline(promise, ms) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(reject, ms);
      Promise.resolve(promise).then(resolve, reject).finally(() => clearTimeout(timer));
    });
  }

  const loaded = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.onload = resolve;
    script.onerror = reject;
    script.src = 'https://game-cdn.poki.com/scripts/v2/poki-sdk.js';
    document.head.append(script);
  });
  const ready = deadline(loaded.then(async () => {
    await window.PokiSDK.init();
    return window.PokiSDK;
  }), 6000).catch(() => null);

  function send(event, ...args) {
    if (!sdk) return;
    try { sdk[event](...args); } catch (_) { /* optional SDK features */ }
  }

  function active(value) {
    if (busy || playing === value) return;
    playing = value;
    // The SDK posts start asynchronously and stop synchronously. Give start
    // its turn before a fast menu transition or game end can overtake it.
    events = events.then(() => {
      send(value ? 'gameplayStart' : 'gameplayStop');
      if (value) return new Promise(resolve => setTimeout(resolve, 0));
    });
  }

  async function resume() {
    if (busy || !sdk) return;
    active(false);
    busy = true;
    try {
      // A hung SDK must not leave the board locked. Retire it for this session
      // on timeout so no further events can reach an unresolved break.
      await events;
      const ad = sdk.commercialBreak();
      await deadline(Promise.resolve(ad).catch(() => {}), 120000);
    } catch (_) {
      sdk = null;
    } finally {
      busy = false;
    }
  }

  return { ready, active, resume, finish(api) {
    sdk = api;
    send('gameLoadingFinished');
    send('movePill', 0, 0);
  } };
})();
