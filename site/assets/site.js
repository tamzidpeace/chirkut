(() => {
  const root = document.documentElement;
  const themeBtn = document.getElementById('theme-btn');

  const isDarkNow = () => {
    if (root.dataset.theme === 'dark') return true;
    if (root.dataset.theme === 'light') return false;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  };

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = isDarkNow() ? 'light' : 'dark';
      root.dataset.theme = next;
      try {
        localStorage.setItem('kagoz-theme', next);
      } catch {
        // Ignore storage errors in private browsing.
      }
    });
  }

  const dlBtn = document.getElementById('dl-btn');
  if (!dlBtn) return;

  const template = dlBtn.dataset.template;
  const rawMap = dlBtn.dataset.os;
  if (!template || !rawMap) return;

  let osMap;
  try {
    osMap = JSON.parse(rawMap);
  } catch {
    return;
  }

  const ua = `${navigator.userAgent || ''} ${navigator.platform || ''}`.toLowerCase();
  let detected = null;
  if (ua.includes('android')) {
    detected = 'android';
  } else if (ua.includes('win')) {
    detected = 'win';
  } else if (ua.includes('mac')) {
    detected = 'mac';
  } else if (ua.includes('linux')) {
    detected = 'linux';
  }

  const labelEl = dlBtn.querySelector('span');
  if (detected && osMap[detected] && labelEl) {
    labelEl.textContent = template.replace('{os}', osMap[detected]);
  }
})();
