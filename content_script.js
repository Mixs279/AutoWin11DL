/**
 * Content script for Auto Win11 Download
 * - Reads selected language from chrome.storage.local (key: awdl_selectedLanguage)
 * - Selects edition, clicks confirm, waits for language select
 * - Selects language, clicks confirm, waits for final download link
 * - Stops when the final download link is available (does NOT click it)
 */

(async function(){
  const KEY = 'awdl_selectedLanguage';
  const POLL_INTERVAL = 300;

  function sleep(ms){ return new Promise(r => setTimeout(r, ms)); }

  async function waitForElement(selector, timeout = 60000){
    const start = Date.now();
    while (Date.now() - start < timeout){
      const el = document.querySelector(selector);
      if (el) return el;
      await sleep(POLL_INTERVAL);
    }
    throw new Error('Timeout waiting for element: ' + selector);
  }

  async function waitForCondition(fn, timeout = 60000){
    const start = Date.now();
    while (Date.now() - start < timeout){
      try { if (fn()) return true; } catch(e) {}
      await sleep(POLL_INTERVAL);
    }
    throw new Error('Timeout waiting for condition');
  }

  try {
    const data = await chrome.storage.local.get(KEY);
    const selectedLanguage = data[KEY];
    if (!selectedLanguage) return; // nothing to do

    // Step 1: Wait for main edition dropdown
    const editionSelect = await waitForElement('#product-edition', 20000);

    // Choose edition by text or known value (use both checks)
    (function chooseEdition(){
      for (const opt of Array.from(editionSelect.options)){
        const txt = (opt.textContent || '').trim();
        if (txt.includes('Windows 11 (multi-edition ISO for x64 devices)') || opt.value === '3262'){
          opt.selected = true;
          break;
        }
      }
      editionSelect.dispatchEvent(new Event('change', { bubbles: true }));
    })();

    // Click first confirm button
    const confirmBtn = document.getElementById('submit-product-edition');
    if (confirmBtn) confirmBtn.click();

    // Step 2: Wait for language select to be present and populated
    const languageSelect = await waitForElement('#product-languages', 60000);
    await waitForCondition(() => languageSelect.options && languageSelect.options.length > 1, 60000);

    // Step 3: Select the user-chosen language
    (function chooseLanguage(){
      let matched = false;
      for (const opt of Array.from(languageSelect.options)){
        const txt = (opt.textContent || '').trim();
        if (txt === selectedLanguage){
          opt.selected = true; matched = true; break;
        }
      }
      if (!matched){
        // Try a lenient match (ignoring parentheses differences)
        const target = selectedLanguage.replace(/[()]/g,'').toLowerCase();
        for (const opt of Array.from(languageSelect.options)){
          if ((opt.textContent || '').replace(/[()]/g,'').toLowerCase().includes(target)){
            opt.selected = true; matched = true; break;
          }
        }
      }
      languageSelect.dispatchEvent(new Event('change', { bubbles: true }));
    })();

    // Click second confirm button
    const confirmLangBtn = document.getElementById('submit-sku');
    if (confirmLangBtn) confirmLangBtn.click();

    // Step 4: Wait for final download link to appear, click it, wait 3s, then close the tab
    const downloadLink = await waitForElement('#download-links a', 90000);

    try {
      // Try a normal click first
      downloadLink.click();
    } catch (e) {
      // Fallback: dispatch a mouse event if .click() is blocked
      try {
        const evt = document.createEvent('MouseEvents');
        evt.initEvent('click', true, true);
        downloadLink.dispatchEvent(evt);
      } catch (err) {
        console.warn('Auto Win11 Download: failed to click download link', err);
      }
    }

    // Wait 3 seconds to allow download to start
    await sleep(3000);

    // Cleanup stored language so the script won't re-run unintentionally
    await chrome.storage.local.remove(KEY);

    // Ask background service worker to close this tab (background will use sender.tab.id)
    try {
      chrome.runtime.sendMessage({ action: 'close-tab' });
    } catch (err) {
      console.warn('Auto Win11 Download: failed to request tab close', err);
    }

    console.log('Auto Win11 Download: clicked download link, waited 3s, requested tab close.');

  } catch (err) {
    console.warn('Auto Win11 Download (content script) error:', err);
  }
})();
