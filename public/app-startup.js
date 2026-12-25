(() => {
  const startup = document.getElementById('app-startup');
  const message = document.getElementById('app-startup-message');
  const reload = document.getElementById('app-startup-reload');
  reload?.addEventListener('click', () => window.location.reload());

  // Missing files (404) under /assets are kept as long as real ones. After a rollback such a kept answer
  // would hide a file that exists again, so only the files that failed are fetched past the browser cache.
  const refreshMissingAssets = (failure) => {
    const urls = [...document.querySelectorAll('link[href*="/assets/"], script[src*="/assets/"]')]
      .map((element) => element.href || element.src);
    const failed = /\S*\/assets\/\S+/.exec(failure?.message ?? '')?.[0];
    if (failed) urls.push(new URL(failed, window.location.origin).href);
    return Promise.allSettled([...new Set(urls)]
      .filter((url) => url.startsWith(`${window.location.origin}/`))
      .map(async (url) => {
        const kept = await fetch(url);
        if (!kept.ok) await (await fetch(url, { cache: 'reload' })).arrayBuffer();
      }));
  };

  let interacted = false;
  let reloading = false;
  const stop = () => { interacted = true; };
  for (const name of ['pointerdown', 'keydown', 'input', 'submit']) {
    window.addEventListener(name, stop, { capture: true, once: true });
  }
  window.schoolChunkRecovery = {
    stop,
    canReload: () => Boolean(startup?.isConnected),
    tryReload: (failure) => {
      if (reloading) return true;
      if (interacted || navigator.onLine === false || !window.schoolChunkRecovery.canReload()) return false;
      try {
        const key = 'school-timer-chunk-reload-v1';
        if (sessionStorage.getItem(key)) return false;
        sessionStorage.setItem(key, '1');
        reloading = true;
        const giveUpWaiting = new Promise((resolve) => { window.setTimeout(resolve, 3_000); });
        void Promise.race([refreshMissingAssets(failure), giveUpWaiting]).then(() => window.location.reload());
        return true;
      } catch {
        reloading = false;
        return false;
      }
    },
  };

  const showRecovery = (text) => {
    if (!startup?.isConnected) return;
    if (message) message.textContent = text;
    if (reload) reload.hidden = false;
    const diagnostics = document.getElementById('app-startup-diagnostics');
    if (diagnostics) diagnostics.hidden = false;
  };
  const timeout = window.setTimeout(() => {
    window.schoolStartupDiagnostics?.record('startup-timeout');
    void refreshMissingAssets();
    showRecovery('화면을 불러오는 데 시간이 걸리고 있어요. 연결을 확인하고 새로고침해 주세요.');
  }, 15_000);

  const handleFailure = () => showRecovery('화면을 불러오지 못했어요. 연결을 확인하고 새로고침해 주세요.');
  window.addEventListener('error', handleFailure);
  window.addEventListener('unhandledrejection', handleFailure);
  window.addEventListener('vite:preloadError', (event) => {
    if (window.schoolChunkRecovery.tryReload(event.payload)) {
      event.preventDefault();
      return;
    }
    document.documentElement.dataset.appChunkFailed = 'true';
    void refreshMissingAssets(event.payload);
    showRecovery('새 버전의 화면 파일을 불러오지 못했어요. 새로고침해 주세요.');
  });

  const observer = new MutationObserver(() => {
    if (startup?.isConnected) return;
    window.clearTimeout(timeout);
    window.removeEventListener('error', handleFailure);
    window.removeEventListener('unhandledrejection', handleFailure);
    observer.disconnect();
  });
  observer.observe(document.getElementById('root'), { childList: true });
})();
