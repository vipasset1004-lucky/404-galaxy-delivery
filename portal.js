/* Portal adapter: does nothing on a plain website, talks to the host SDK on Yandex Games / CrazyGames. */
(() => {
  let sdk = null, kind = window.PORTAL || '', due = false, lastAd = Date.now(), inAd = false, playing = null;
  const quiet = on => { inAd = on; paused = on; if (on) ac?.suspend(); else { ac?.resume(); prev = performance.now(); } };
  const call = f => { try { f(); } catch {} };
  function play(on){ if (!sdk || playing === on) return; playing = on;
    call(() => kind === 'yandex' ? sdk.features.GameplayAPI?.[on ? 'start' : 'stop']() : sdk.game[on ? 'gameplayStart' : 'gameplayStop']()); }
  function ad(){
    if (!sdk || Date.now() - lastAd < 180000) return; lastAd = Date.now(); play(false); quiet(true); let done = false;
    const end = () => { if (done) return; done = true; quiet(false); };
    try {
      if (kind === 'yandex') sdk.adv.showFullscreenAdv({callbacks: {onOpen(){}, onClose: end, onError: end}});
      else sdk.ad.requestAd('midgame', {adStarted(){}, adFinished: end, adError: end});
    } catch { end(); }
  }
  // one natural break: after the "welcome to the new planet" card is closed
  const arrive0 = arrive, close0 = closeModal;
  arrive = g => { due = true; arrive0(g); };
  closeModal = () => { const was = $('card').textContent.includes('Welcome to'); close0(); if (due && was && !paused){ due = false; ad(); } };
  const resume = AudioContext.prototype.resume; AudioContext.prototype.resume = function(){ return inAd || document.hidden ? Promise.resolve() : resume.call(this); };
  document.addEventListener('contextmenu', e => e.preventDefault());
  setInterval(() => play(!paused && !HOME.on && !document.hidden), 500);
  (async () => { try {
    if (kind === 'yandex'){ sdk = await YaGames.init(); document.documentElement.lang = 'en'; void sdk.environment.i18n.lang; await Promise.race([new Promise(r => document.readyState === 'complete' ? r() : addEventListener('load', r)), new Promise(r => setTimeout(r, 8000))]); sdk.features.LoadingAPI?.ready(); }
    else if (kind === 'crazygames' && window.CrazyGames){ await window.CrazyGames.SDK.init(); sdk = window.CrazyGames.SDK; }
  } catch { sdk = null; } })();
})();
