/* PWA 安裝：Chrome beforeinstallprompt + iPad/iPhone Safari 分享引導 */
(function () {
  const btn = document.getElementById('btn-install');
  if (!btn) return;

  const standalone =
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true;
  if (standalone) { btn.hidden = true; return; }

  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/.test(ua);

  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    btn.hidden = false;
  });
  window.addEventListener('appinstalled', () => { btn.hidden = true; deferredPrompt = null; });

  /* 非 standalone 一律顯示按鈕：有 prompt 直接裝，沒有就跳平台引導 */
  btn.hidden = false;

  function showGuide() {
    if (document.getElementById('pwa-guide')) return;
    const steps = isIOS
      ? ['點 Safari 上方的「分享」按鈕（方框加向上箭頭）',
         '往下滑，點「加入主畫面」',
         '點右上角「新增」，桌面就會出現方塊冒險島圖示']
      : isAndroid
        ? ['點 Chrome 右上角的「⋮」選單',
           '點「安裝應用程式」或「加到主畫面」',
           '確認安裝，桌面就會出現方塊冒險島圖示']
        : ['點瀏覽器網址列右邊的「安裝」圖示',
           '或開瀏覽器選單，點「安裝方塊冒險島」',
           '確認安裝，桌面就會出現方塊冒險島圖示'];
    const overlay = document.createElement('div');
    overlay.id = 'pwa-guide';
    overlay.className = 'pwa-guide-overlay';
    overlay.innerHTML =
      '<div class="pwa-guide-card" role="dialog" aria-modal="true" aria-label="安裝到桌面">' +
        '<div class="pwa-guide-title">📲 安裝到桌面</div>' +
        '<ol class="pwa-guide-steps">' +
          steps.map((s) => '<li>' + s + '</li>').join('') +
        '</ol>' +
        '<p class="pwa-guide-note">裝好後點桌面圖示就能全螢幕玩，不用再開瀏覽器找網址。</p>' +
        '<button type="button" class="pwa-guide-close">知道了</button>' +
      '</div>';
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    overlay.querySelector('.pwa-guide-close').addEventListener('click', close);
  }

  btn.addEventListener('click', async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      try { await deferredPrompt.userChoice; } catch (_) {}
      deferredPrompt = null;
    } else {
      showGuide();
    }
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }
})();
