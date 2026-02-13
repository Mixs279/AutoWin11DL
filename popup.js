document.addEventListener('DOMContentLoaded', () => {
  const sel = document.getElementById('languageSelect');
  const btn = document.getElementById('downloadBtn');

  sel.addEventListener('focus', () => sel.classList.add('focused'));
  sel.addEventListener('blur', () => {
    sel.classList.remove('focused');
    sel.classList.remove('open');
    if (openTimer) { clearTimeout(openTimer); openTimer = null; }
    openWait = false;
  });

  // click-wait implementation
  let openWait = false;
  let openTimer = null;
  const OPEN_WAIT_MS = 1000;

  sel.addEventListener('click', (e) => {
    // If not waiting, mark waiting and show simulated open state.
    if (!openWait) {
      openWait = true;
      sel.classList.add('open');
      if (openTimer) clearTimeout(openTimer);
      openTimer = setTimeout(() => {
        openWait = false;
        sel.classList.remove('open');
        openTimer = null;
      }, OPEN_WAIT_MS);
    } else {
      // Second click within the window: force-close.
      openWait = false;
      if (openTimer) { clearTimeout(openTimer); openTimer = null; }
      sel.classList.remove('open');
      // Blur to ensure native dropdown closes and focus styles removed.
      sel.blur();
    }
  });

  sel.addEventListener('change', () => {
    // Let the native selection complete, then blur to reset styles.
    if (openTimer) { clearTimeout(openTimer); openTimer = null; }
    openWait = false;
    sel.classList.remove('open');
    setTimeout(() => sel.blur(), 50);
  });

  sel.addEventListener('mousedown', () => sel.classList.add('focused'));
  sel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === 'Tab') {
      sel.classList.remove('focused');
      sel.classList.remove('open');
      if (openTimer) { clearTimeout(openTimer); openTimer = null; }
      openWait = false;
      sel.blur();
    }
  });

  btn.addEventListener('click', async () => {
    const lang = sel.value && sel.value.trim();
    if (!lang) {
      alert('Please select a language');
      return;
    }

    try {
      await chrome.storage.local.set({ awdl_selectedLanguage: lang });
      chrome.tabs.create({ url: 'https://www.microsoft.com/software-download/windows11' });
      window.close();
    } catch (err) {
      console.error('popup error', err);
      alert('Unable to open tab. Check extension permissions.');
    }
  });
});
