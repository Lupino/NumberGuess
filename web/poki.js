// Included only by the Poki build. The game remains playable if the SDK is blocked.
document.documentElement.classList.add('poki');
const platform = (() => {
  let sdk;
  let playing = false;
  let busy = false;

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
    if (!sdk || busy) return;
    try { sdk[event](...args); } catch (_) { /* optional SDK features */ }
  }

  function active(value) {
    if (busy || playing === value) return;
    playing = value;
    send(value ? 'gameplayStart' : 'gameplayStop');
  }

  async function resume() {
    if (busy || !sdk) return;
    active(false);
    busy = true;
    try {
      // A hung SDK must not leave the board locked. Retire it for this session
      // on timeout so no further events can reach an unresolved break.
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
