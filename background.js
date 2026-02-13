// Background service worker: listens for a close-tab message and closes the sender tab.
chrome.runtime.onMessage.addListener((message, sender) => {
  try {
    if (message && message.action === 'close-tab'){
      if (sender && sender.tab && sender.tab.id !== undefined){
        chrome.tabs.remove(sender.tab.id).catch(()=>{});
      }
    }
  } catch (e) {
    // ignore errors
  }
});
